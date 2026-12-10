import { NextRequest, NextResponse } from "next/server";
import {
  JoinEventStatus,
  Prisma,
  TelegramConnection,
  TelegramWebhookUpdate,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import { decryptSecret, timingSafeMatch } from "@/lib/crypto";
import {
  approveTelegramChatJoinRequest,
  isTelegramChatMember,
} from "@/lib/telegram";
import { getUtcDateOnly } from "@/lib/analytics";
import { sendMetaConversionForJoinEvent } from "@/lib/meta-capi";

interface RouteContext {
  params: Promise<{ connectionId: string }>;
}

interface TelegramUpdatePayload {
  update_id?: number | string;
  chat_join_request?: {
    chat?: {
      id?: number | string;
      title?: string;
      username?: string;
    };
    from?: {
      id?: number | string;
      username?: string;
      first_name?: string;
      last_name?: string;
    };
    invite_link?: {
      invite_link?: string;
      name?: string;
    };
    date?: number;
  };
}

const PROCESSING_LEASE_MS = 90_000;

function getErrorMessage(error: unknown): string {
  return (error instanceof Error ? error.message : "Webhook processing failed.").slice(
    0,
    1000
  );
}

function ignoredUpdate() {
  return NextResponse.json({ ok: true, ignored: true });
}

export async function POST(req: NextRequest, context: RouteContext) {
  const { connectionId } = await context.params;
  const secret = req.nextUrl.searchParams.get("secret") || "";
  let connection: Pick<
    TelegramConnection,
    "id" | "userId" | "channelId" | "webhookSecret" | "botTokenEncrypted"
  > | null;
  try {
    connection = await prisma.telegramConnection.findUnique({
      where: { id: connectionId },
      select: {
        id: true,
        userId: true,
        channelId: true,
        webhookSecret: true,
        botTokenEncrypted: true,
      },
    });
  } catch (error) {
    console.error("Telegram webhook connection lookup failed", {
      connectionId,
      error: getErrorMessage(error),
    });
    return NextResponse.json({ error: "Temporary webhook error" }, { status: 503 });
  }

  if (
    !connection ||
    !secret ||
    !timingSafeMatch(secret, connection.webhookSecret)
  ) {
    console.warn("Ignored Telegram webhook with an invalid connection secret", {
      connectionId,
    });
    return ignoredUpdate();
  }

  let body: TelegramUpdatePayload;
  try {
    body = (await req.json()) as TelegramUpdatePayload;
  } catch {
    console.warn("Ignored malformed Telegram webhook payload", { connectionId });
    return ignoredUpdate();
  }

  const joinReq = body?.chat_join_request;
  const updateId =
    body?.update_id !== undefined && body?.update_id !== null
      ? String(body.update_id)
      : "";

  if (!updateId) {
    console.warn("Ignored Telegram join request without an update id", {
      connectionId,
    });
    return ignoredUpdate();
  }

  let webhookUpdate: TelegramWebhookUpdate;
  try {
    webhookUpdate = await prisma.telegramWebhookUpdate.upsert({
      where: {
        telegramConnectionId_telegramUpdateId: {
          telegramConnectionId: connection.id,
          telegramUpdateId: updateId,
        },
      },
      create: {
        telegramConnectionId: connection.id,
        telegramUpdateId: updateId,
        rawPayload: body as unknown as Prisma.InputJsonValue,
      },
      update: {},
    });
  } catch (error) {
    console.error("Telegram webhook update could not be persisted", {
      connectionId,
      telegramUpdateId: updateId,
      error: getErrorMessage(error),
    });
    return NextResponse.json({ error: "Temporary webhook error" }, { status: 503 });
  }

  if (
    webhookUpdate.status === "PROCESSED" ||
    webhookUpdate.status === "IGNORED"
  ) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  if (!joinReq) {
    try {
      await prisma.telegramWebhookUpdate.update({
        where: { id: webhookUpdate.id },
        data: {
          status: "IGNORED",
          processedAt: new Date(),
          processingStartedAt: null,
          lastError: null,
        },
      });
    } catch (error) {
      console.error("Telegram webhook update could not be marked ignored", {
        connectionId,
        telegramUpdateId: updateId,
        error: getErrorMessage(error),
      });
      return NextResponse.json({ error: "Temporary webhook error" }, { status: 503 });
    }

    return ignoredUpdate();
  }

  const expectedChatId = connection.channelId?.trim() || "";
  const receivedChatId =
    joinReq.chat?.id !== undefined && joinReq.chat?.id !== null
      ? String(joinReq.chat.id).trim()
      : "";

  if (!expectedChatId || !receivedChatId || receivedChatId !== expectedChatId) {
    console.warn("Ignored Telegram join request for an unexpected channel", {
      connectionId,
    });

    try {
      await prisma.telegramWebhookUpdate.update({
        where: { id: webhookUpdate.id },
        data: {
          status: "IGNORED",
          processedAt: new Date(),
          processingStartedAt: null,
          lastError: "Join request chat id did not match the configured channel.",
        },
      });
    } catch (error) {
      console.error("Telegram mismatched-channel update could not be marked ignored", {
        connectionId,
        telegramUpdateId: updateId,
        error: getErrorMessage(error),
      });
      return NextResponse.json({ error: "Temporary webhook error" }, { status: 503 });
    }

    return ignoredUpdate();
  }

  const staleBefore = new Date(Date.now() - PROCESSING_LEASE_MS);
  let claim: Prisma.BatchPayload;
  try {
    claim = await prisma.telegramWebhookUpdate.updateMany({
      where: {
        id: webhookUpdate.id,
        OR: [
          { status: "RECEIVED" },
          { status: "FAILED" },
          {
            status: "PROCESSING",
            processingStartedAt: { lt: staleBefore },
          },
        ],
      },
      data: {
        status: "PROCESSING",
        processingStartedAt: new Date(),
        attempts: { increment: 1 },
        lastError: null,
      },
    });
  } catch (error) {
    console.error("Telegram webhook update could not be claimed", {
      connectionId,
      telegramUpdateId: updateId,
      error: getErrorMessage(error),
    });
    return NextResponse.json({ error: "Temporary webhook error" }, { status: 503 });
  }

  if (claim.count === 0) {
    const current = await prisma.telegramWebhookUpdate.findUnique({
      where: { id: webhookUpdate.id },
      select: { status: true },
    });
    if (current?.status === "PROCESSED" || current?.status === "IGNORED") {
      return NextResponse.json({ ok: true, duplicate: true });
    }
    return NextResponse.json({ error: "Update is already being processed." }, { status: 503 });
  }

  let approvalWarning: string | null = null;

  try {
    const inviteLinkUrl = joinReq.invite_link?.invite_link ?? null;
    const inviteLinkName = joinReq.invite_link?.name ?? null;
    const telegramUserId =
      joinReq.from?.id !== undefined ? String(joinReq.from.id) : null;
    const chatId = receivedChatId;

    let matchedClick = inviteLinkUrl
      ? await prisma.clickEvent.findFirst({
          where: {
            inviteLink: inviteLinkUrl,
            trackingConfig: { telegramConnectionId: connection.id },
          },
          include: { trackingConfig: true },
        })
      : null;

    if (!matchedClick && inviteLinkName?.startsWith("pb_")) {
      matchedClick = await prisma.clickEvent.findFirst({
        where: {
          inviteLinkName,
          trackingConfig: { telegramConnectionId: connection.id },
        },
        orderBy: { createdAt: "desc" },
        include: { trackingConfig: true },
      });
    }

    let trackingConfig = matchedClick?.trackingConfig ?? null;
    if (!trackingConfig) {
      trackingConfig = await prisma.trackingConfig.findFirst({
        where: { telegramConnectionId: connection.id },
        orderBy: [{ isTrackingEnabled: "desc" }, { updatedAt: "desc" }],
      });
    }

    const resolvedPageId = matchedClick?.pageId ?? trackingConfig?.pageId ?? null;

    let joinEvent = await prisma.$transaction(async (tx) => {
      const existingJoin = await tx.joinEvent.findFirst({
        where: {
          telegramConnectionId: connection.id,
          telegramUpdateId: updateId,
        },
      });

      if (existingJoin) {
        await tx.telegramWebhookUpdate.update({
          where: { id: webhookUpdate.id },
          data: {
            joinEventId: existingJoin.id,
            // A row that predates the durable webhook record has already had
            // its counters applied by the previous handler.
            statsRecordedAt: new Date(),
          },
        });
        return existingJoin;
      }

      let joinStatus: JoinEventStatus = matchedClick ? "MATCHED" : "UNMATCHED";
      let isRepeat = false;

      if (matchedClick?.matchedJoinEventId) {
        isRepeat = true;
        joinStatus = "DUPLICATE";
      } else if (
        matchedClick &&
        trackingConfig &&
        !trackingConfig.countRepeatJoins &&
        telegramUserId
      ) {
        const priorJoin = await tx.joinEvent.findFirst({
          where: {
            trackingConfigId: trackingConfig.id,
            telegramUserId,
            status: { in: ["MATCHED", "APPROVED"] },
          },
          select: { id: true },
        });

        if (priorJoin) {
          isRepeat = true;
          joinStatus = "DUPLICATE";
        }
      }

      let claimedClick = false;
      if (matchedClick && joinStatus === "MATCHED") {
        const clickClaim = await tx.clickEvent.updateMany({
          where: { id: matchedClick.id, matchedJoinEventId: null },
          data: { status: "MATCHED" },
        });
        claimedClick = clickClaim.count === 1;
        if (!claimedClick) {
          isRepeat = true;
          joinStatus = "DUPLICATE";
        }
      }

      const createdJoin = await tx.joinEvent.create({
        data: {
          userId: connection.userId,
          pageId: resolvedPageId,
          trackingConfigId: trackingConfig?.id ?? null,
          telegramConnectionId: connection.id,
          clickEventId: claimedClick ? matchedClick?.id : null,
          telegramUpdateId: updateId,
          telegramUserId,
          telegramUsername: joinReq.from?.username ?? null,
          telegramFirstName: joinReq.from?.first_name ?? null,
          telegramLastName: joinReq.from?.last_name ?? null,
          chatId,
          chatTitle: joinReq.chat?.title ?? null,
          chatUsername: joinReq.chat?.username ?? null,
          inviteLink: inviteLinkUrl,
          inviteLinkName,
          status: joinStatus,
          isRepeat,
          rawPayload: body as unknown as Prisma.InputJsonValue,
        },
      });

      if (claimedClick && matchedClick) {
        await tx.clickEvent.update({
          where: { id: matchedClick.id },
          data: { matchedJoinEventId: createdJoin.id },
        });
      }

      const eventRecord = await tx.telegramWebhookUpdate.findUnique({
        where: { id: webhookUpdate.id },
        select: { statsRecordedAt: true },
      });

      if (!eventRecord?.statsRecordedAt) {
        if (resolvedPageId) {
          const today = getUtcDateOnly();
          if (joinStatus === "MATCHED") {
            await tx.page.update({
              where: { id: resolvedPageId },
              data: { joinsCount: { increment: 1 } },
            });
            await tx.dailyStat.upsert({
              where: { pageId_date: { pageId: resolvedPageId, date: today } },
              update: {
                joinRequests: { increment: 1 },
                confirmedJoins: { increment: 1 },
              },
              create: {
                pageId: resolvedPageId,
                date: today,
                joinRequests: 1,
                confirmedJoins: 1,
              },
            });
          } else {
            await tx.dailyStat.upsert({
              where: { pageId_date: { pageId: resolvedPageId, date: today } },
              update: { joinRequests: { increment: 1 } },
              create: {
                pageId: resolvedPageId,
                date: today,
                joinRequests: 1,
              },
            });
          }
        }

        await tx.telegramWebhookUpdate.update({
          where: { id: webhookUpdate.id },
          data: {
            joinEventId: createdJoin.id,
            statsRecordedAt: new Date(),
          },
        });
      } else {
        await tx.telegramWebhookUpdate.update({
          where: { id: webhookUpdate.id },
          data: { joinEventId: createdJoin.id },
        });
      }

      return createdJoin;
    });

    if (
      joinEvent.status === "MATCHED" &&
      trackingConfig?.autoApproveJoin &&
      chatId &&
      telegramUserId &&
      connection.botTokenEncrypted
    ) {
      const botToken = decryptSecret(connection.botTokenEncrypted);
      const alreadyMember = await isTelegramChatMember(
        botToken,
        chatId,
        telegramUserId
      );
      if (!alreadyMember) {
        try {
          const approved = await approveTelegramChatJoinRequest(
            botToken,
            chatId,
            telegramUserId
          );
          if (!approved) {
            approvalWarning = "Telegram did not approve the join request.";
            console.warn("Telegram join request approval returned false", {
              connectionId,
              telegramUpdateId: updateId,
              joinEventId: joinEvent.id,
            });
          } else {
            joinEvent = await prisma.joinEvent.update({
              where: { id: joinEvent.id },
              data: { status: "APPROVED" },
            });
          }
        } catch (error) {
          approvalWarning = `Telegram approval failed: ${getErrorMessage(error)}`;
          console.error("Telegram join request approval failed", {
            connectionId,
            telegramUpdateId: updateId,
            joinEventId: joinEvent.id,
            error: getErrorMessage(error),
          });
        }
      } else {
        joinEvent = await prisma.joinEvent.update({
          where: { id: joinEvent.id },
          data: { status: "APPROVED" },
        });
      }
    }

    if (joinEvent.status === "MATCHED" || joinEvent.status === "APPROVED") {
      // CAPI errors are persisted for an owner-triggered retry. A Telegram
      // retry is not needed once the join itself has been saved and handled.
      await sendMetaConversionForJoinEvent(joinEvent.id);
    }

    await prisma.telegramWebhookUpdate.update({
      where: { id: webhookUpdate.id },
      data: {
        status: "PROCESSED",
        processedAt: new Date(),
        processingStartedAt: null,
        lastError: approvalWarning,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = getErrorMessage(error);
    console.error("Telegram webhook processing failed", {
      connectionId,
      telegramUpdateId: updateId,
      error: message,
    });

    try {
      await prisma.telegramWebhookUpdate.update({
        where: { id: webhookUpdate.id },
        data: {
          status: "FAILED",
          processingStartedAt: null,
          lastError: message,
        },
      });
    } catch (persistError) {
      console.error("Telegram webhook failure state could not be saved", {
        connectionId,
        telegramUpdateId: updateId,
        error: getErrorMessage(persistError),
      });
    }

    return NextResponse.json(
      { error: "Temporary webhook processing error. Telegram may retry this update." },
      { status: 503 }
    );
  }
}
