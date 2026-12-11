import crypto from "crypto";
import { NextResponse } from "next/server";
import { MetaEventName } from "@prisma/client";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { encryptSecret } from "@/lib/crypto";
import { isValidMetaPixelId, normalizeUrl } from "@/lib/validators";
import {
  serializeConversionLog,
  serializeJoinEvent,
  serializeTelegramConnection,
  serializeTrackingConfig,
} from "@/lib/tracking-serializers";

interface RouteContext {
  params: Promise<{ pageId: string }>;
}

const VALID_META_EVENTS = new Set<MetaEventName>([
  "Subscribe",
  "Lead",
  "CompleteRegistration",
]);

function cleanChannelUsername(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().replace(/^@+/, "");
  return trimmed || null;
}

export async function GET(_req: Request, context: RouteContext) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { pageId } = await context.params;

  const page = await prisma.page.findFirst({
    where: { id: pageId, userId: session.user.id },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      viewsCount: true,
      clicksCount: true,
      joinsCount: true,
    },
  });

  if (!page) {
    return NextResponse.json({ error: "Page not found." }, { status: 404 });
  }

  const trackingConfig = await prisma.trackingConfig.findUnique({
    where: { pageId: page.id },
    include: { telegramConnection: true },
  });

  const connectionId = trackingConfig?.telegramConnectionId ?? null;
  const joinWhere = connectionId
    ? { OR: [{ pageId: page.id }, { telegramConnectionId: connectionId }] }
    : { pageId: page.id };

  const [
    recentJoinEvents,
    recentConversionLogs,
    joinRequestsCount,
    confirmedJoinsCount,
    metaEventsSentCount,
  ] = await Promise.all([
    prisma.joinEvent.findMany({
      where: joinWhere,
      include: { clickEvent: { select: { clickToken: true } } },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.conversionLog.findMany({
      where: { pageId: page.id },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.joinEvent.count({ where: joinWhere }),
    prisma.joinEvent.count({
      where: { ...joinWhere, status: { in: ["MATCHED", "APPROVED"] } },
    }),
    prisma.conversionLog.count({
      where: { pageId: page.id, status: "SENT", joinEventId: { not: null } },
    }),
  ]);

  return NextResponse.json({
    page,
    funnel: {
      views: page.viewsCount,
      clicks: page.clicksCount,
      joinRequests: joinRequestsCount,
      confirmedJoins: confirmedJoinsCount,
      metaEventsSent: metaEventsSentCount,
    },
    trackingConfig: serializeTrackingConfig(trackingConfig),
    telegramConnection: serializeTelegramConnection(
      trackingConfig?.telegramConnection ?? null
    ),
    recentJoinEvents: recentJoinEvents.map(serializeJoinEvent),
    recentConversionLogs: recentConversionLogs.map(serializeConversionLog),
  });
}

export async function POST(req: Request, context: RouteContext) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { pageId } = await context.params;

  const page = await prisma.page.findFirst({
    where: { id: pageId, userId: session.user.id },
    select: { id: true },
  });

  if (!page) {
    return NextResponse.json({ error: "Page not found." }, { status: 404 });
  }

  try {
    const body = await req.json();

    const isTrackingEnabled = Boolean(body?.isTrackingEnabled);
    const label =
      typeof body?.label === "string" ? body.label.trim() || null : null;
    const rawBotToken =
      typeof body?.botToken === "string" ? body.botToken.trim() : "";
    const channelId =
      typeof body?.channelId === "string"
        ? body.channelId.trim() || null
        : null;
    const channelUsername = cleanChannelUsername(body?.channelUsername);
    const defaultInviteLink = normalizeUrl(body?.defaultInviteLink);
    const autoApproveJoin =
      typeof body?.autoApproveJoin === "boolean" ? body.autoApproveJoin : true;
    const countRepeatJoins =
      typeof body?.countRepeatJoins === "boolean"
        ? body.countRepeatJoins
        : false;

    const metaPixelId =
      typeof body?.metaPixelId === "string"
        ? body.metaPixelId.trim() || null
        : undefined;
    if (metaPixelId && !isValidMetaPixelId(metaPixelId)) {
      return NextResponse.json(
        { error: "Meta Pixel ID must contain only digits and be at most 32 characters." },
        { status: 400 }
      );
    }
    const rawMetaToken =
      typeof body?.metaAccessToken === "string"
        ? body.metaAccessToken.trim()
        : "";
    const metaTestEventCode =
      typeof body?.metaTestEventCode === "string"
        ? body.metaTestEventCode.trim() || null
        : undefined;
    const metaEventName: MetaEventName | undefined =
      typeof body?.metaEventName === "string" &&
      VALID_META_EVENTS.has(body.metaEventName as MetaEventName)
        ? (body.metaEventName as MetaEventName)
        : undefined;

    const existingConfig = await prisma.trackingConfig.findUnique({
      where: { pageId: page.id },
      include: { telegramConnection: true },
    });
    const trackingOnly = existingConfig?.mode === "TRACKING_ONLY";

    let telegramConnectionId = existingConfig?.telegramConnectionId ?? null;
    const hasConnectionInputs = Boolean(
      rawBotToken ||
        label ||
        channelId ||
        channelUsername ||
        (!trackingOnly && defaultInviteLink)
    );

    if (existingConfig?.telegramConnection) {
      const tokenChanged = Boolean(rawBotToken);
      const encryptedToken = tokenChanged
        ? encryptSecret(rawBotToken)
        : existingConfig.telegramConnection.botTokenEncrypted;

      const updatedConn = await prisma.telegramConnection.update({
        where: { id: existingConfig.telegramConnection.id },
        data: {
          label,
          botTokenEncrypted: encryptedToken,
          channelId,
          channelUsername,
          ...(!trackingOnly ? { defaultInviteLink } : {}),
          ...(tokenChanged
            ? {
                botUsername: null,
                botId: null,
                webhookSet: false,
                status: "PENDING",
                lastError: null,
              }
            : {}),
        },
      });

      telegramConnectionId = updatedConn.id;
    } else if (rawBotToken) {
      const encryptedToken = encryptSecret(rawBotToken);
      const webhookSecret = crypto.randomBytes(24).toString("hex");

      const createdConn = await prisma.telegramConnection.create({
        data: {
          userId: session.user.id,
          label,
          botTokenEncrypted: encryptedToken,
          channelId,
          channelUsername,
          defaultInviteLink: trackingOnly ? null : defaultInviteLink,
          webhookSecret,
          status: "PENDING",
        },
      });

      telegramConnectionId = createdConn.id;
    } else if (hasConnectionInputs) {
      return NextResponse.json(
        { error: "Bot token is required to set up a Telegram connection." },
        { status: 400 }
      );
    }

    const encryptedMetaToken = rawMetaToken
      ? encryptSecret(rawMetaToken)
      : existingConfig?.metaAccessTokenEncrypted ?? null;

    const updatedConfig = await prisma.trackingConfig.upsert({
      where: { pageId: page.id },
      update: {
        telegramConnectionId,
        isTrackingEnabled,
        autoApproveJoin,
        countRepeatJoins,
        ...(trackingOnly ? { defaultInviteLink } : {}),
        ...(metaPixelId !== undefined ? { metaPixelId } : {}),
        ...(rawMetaToken ? { metaAccessTokenEncrypted: encryptedMetaToken } : {}),
        ...(metaTestEventCode !== undefined ? { metaTestEventCode } : {}),
        ...(metaEventName !== undefined ? { metaEventName } : {}),
      },
      create: {
        userId: session.user.id,
        pageId: page.id,
        telegramConnectionId,
        isTrackingEnabled,
        autoApproveJoin,
        countRepeatJoins,
        metaPixelId: metaPixelId ?? null,
        metaAccessTokenEncrypted: encryptedMetaToken,
        metaTestEventCode: metaTestEventCode ?? null,
        metaEventName: metaEventName ?? "Subscribe",
      },
      include: { telegramConnection: true },
    });

    return NextResponse.json({
      trackingConfig: serializeTrackingConfig(updatedConfig),
      telegramConnection: serializeTelegramConnection(
        updatedConfig.telegramConnection
      ),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save tracking settings.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
