import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto";
import { getUtcDateOnly } from "@/lib/analytics";

interface MetaUserData {
  client_ip_address?: string;
  client_user_agent?: string;
  fbp?: string;
  fbc?: string;
}

interface MetaEventPayload {
  event_name: string;
  event_time: number;
  event_id: string;
  action_source: "website";
  event_source_url?: string;
  user_data: MetaUserData;
  custom_data: {
    page_slug?: string;
    channel: "telegram";
    is_test?: boolean;
  };
}

interface MetaCapiRequestBody {
  data: MetaEventPayload[];
  test_event_code?: string;
}

function getBaseAppUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXTAUTH_URL ||
    "http://localhost:3000";
  return raw.trim().replace(/\/+$/, "");
}

async function postToMetaCapi(
  pixelId: string,
  accessToken: string,
  payload: MetaCapiRequestBody
): Promise<{
  ok: boolean;
  responseJson: unknown;
  errorMessage: string | null;
}> {
  const endpoint = `https://graph.facebook.com/v20.0/${encodeURIComponent(
    pixelId
  )}/events?access_token=${encodeURIComponent(accessToken)}`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    const responseJson = await res.json().catch(() => null);

    if (!res.ok) {
      const apiError =
        (responseJson as { error?: { message?: string } } | null)?.error
          ?.message || `Meta CAPI HTTP ${res.status}`;
      return { ok: false, responseJson, errorMessage: apiError };
    }

    return { ok: true, responseJson, errorMessage: null };
  } catch (err) {
    return {
      ok: false,
      responseJson: null,
      errorMessage:
        err instanceof Error ? err.message : "Failed to connect to Meta Graph API.",
    };
  }
}

export async function sendMetaConversionForJoinEvent(joinEventId: string): Promise<{
  status: "SENT" | "FAILED" | "SKIPPED";
  errorMessage?: string | null;
}> {
  try {
    const joinEvent = await prisma.joinEvent.findUnique({
      where: { id: joinEventId },
      include: {
        page: { select: { id: true, slug: true } },
        trackingConfig: true,
        clickEvent: true,
      },
    });

    if (!joinEvent || !joinEvent.trackingConfig) {
      return { status: "SKIPPED", errorMessage: "No tracking config attached." };
    }

    const config = joinEvent.trackingConfig;
    if (!config.metaPixelId || !config.metaAccessTokenEncrypted) {
      return { status: "SKIPPED", errorMessage: "Meta CAPI is not configured." };
    }

    if (joinEvent.status !== "MATCHED" && joinEvent.status !== "APPROVED") {
      return {
        status: "SKIPPED",
        errorMessage: "Join event is not confirmed/matched.",
      };
    }

    const eventId = `join_${joinEvent.id}`;
    const eventName = config.metaEventName || "Subscribe";

    const alreadySentForJoin = await prisma.conversionLog.findFirst({
      where: { joinEventId: joinEvent.id, status: "SENT" },
      select: { id: true },
    });
    if (alreadySentForJoin) {
      return { status: "SKIPPED", errorMessage: "Conversion already sent." };
    }

    if (!config.countRepeatJoins) {
      const duplicateByUser =
        joinEvent.isRepeat ||
        (joinEvent.telegramUserId
          ? Boolean(
              await prisma.conversionLog.findFirst({
                where: {
                  trackingConfigId: config.id,
                  status: "SENT",
                  joinEvent: {
                    telegramUserId: joinEvent.telegramUserId,
                    id: { not: joinEvent.id },
                  },
                },
                select: { id: true },
              })
            )
          : false);

      if (duplicateByUser) {
        await prisma.conversionLog.create({
          data: {
            pageId: joinEvent.pageId,
            trackingConfigId: config.id,
            joinEventId: joinEvent.id,
            platform: "META_CAPI",
            eventName,
            eventId,
            status: "SKIPPED",
            errorMessage:
              "Skipped duplicate conversion because countRepeatJoins is disabled.",
          },
        });
        return {
          status: "SKIPPED",
          errorMessage: "Repeat join skipped.",
        };
      }
    }

    let accessToken: string;
    try {
      accessToken = decryptSecret(config.metaAccessTokenEncrypted);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to decrypt Meta access token.";
      await prisma.conversionLog.create({
        data: {
          pageId: joinEvent.pageId,
          trackingConfigId: config.id,
          joinEventId: joinEvent.id,
          platform: "META_CAPI",
          eventName,
          eventId,
          status: "FAILED",
          errorMessage: msg,
        },
      });
      return { status: "FAILED", errorMessage: msg };
    }

    const click = joinEvent.clickEvent;
    const userData: MetaUserData = {};

    if (click?.ipAddress) userData.client_ip_address = click.ipAddress;
    if (click?.userAgent) userData.client_user_agent = click.userAgent;
    if (click?.fbp) userData.fbp = click.fbp;

    if (click?.fbc) {
      userData.fbc = click.fbc;
    } else if (click?.fbclid) {
      userData.fbc = `fb.1.${click.createdAt.getTime()}.${click.fbclid}`;
    }

    const eventSourceUrl = joinEvent.page?.slug
      ? `${getBaseAppUrl()}/p/${joinEvent.page.slug}`
      : undefined;

    const payload: MetaCapiRequestBody = {
      data: [
        {
          event_name: eventName,
          event_time: Math.floor(joinEvent.createdAt.getTime() / 1000),
          event_id: eventId,
          action_source: "website",
          ...(eventSourceUrl ? { event_source_url: eventSourceUrl } : {}),
          user_data: userData,
          custom_data: {
            ...(joinEvent.page?.slug ? { page_slug: joinEvent.page.slug } : {}),
            channel: "telegram",
          },
        },
      ],
      ...(config.metaTestEventCode?.trim()
        ? { test_event_code: config.metaTestEventCode.trim() }
        : {}),
    };

    const result = await postToMetaCapi(config.metaPixelId, accessToken, payload);

    await prisma.conversionLog.create({
      data: {
        pageId: joinEvent.pageId,
        trackingConfigId: config.id,
        joinEventId: joinEvent.id,
        platform: "META_CAPI",
        eventName,
        eventId,
        status: result.ok ? "SENT" : "FAILED",
        requestPayload: payload as unknown as Prisma.InputJsonValue,
        responsePayload: (result.responseJson ??
          Prisma.JsonNull) as Prisma.InputJsonValue,
        errorMessage: result.errorMessage,
      },
    });

    if (result.ok && joinEvent.pageId) {
      const today = getUtcDateOnly();
      await prisma.dailyStat.upsert({
        where: { pageId_date: { pageId: joinEvent.pageId, date: today } },
        update: { metaEventsSent: { increment: 1 } },
        create: { pageId: joinEvent.pageId, date: today, metaEventsSent: 1 },
      });
    }

    return {
      status: result.ok ? "SENT" : "FAILED",
      errorMessage: result.errorMessage,
    };
  } catch (err) {
    console.error("Meta CAPI send error:", err);
    return {
      status: "FAILED",
      errorMessage:
        err instanceof Error ? err.message : "Unexpected Meta CAPI error.",
    };
  }
}

export async function sendMetaTestEvent(input: {
  pageId: string;
  userId: string;
  clientIp?: string | null;
  clientUserAgent?: string | null;
}) {
  const page = await prisma.page.findFirst({
    where: { id: input.pageId, userId: input.userId },
    include: { trackingConfig: true },
  });

  if (!page) {
    throw new Error("Page not found.");
  }

  const config = page.trackingConfig;
  if (!config?.metaPixelId || !config?.metaAccessTokenEncrypted) {
    throw new Error(
      "Please enter and save your Meta Pixel ID and Access Token first."
    );
  }

  const accessToken = decryptSecret(config.metaAccessTokenEncrypted);
  const eventName = config.metaEventName || "Subscribe";
  const eventId = `test_${crypto.randomUUID()}`;
  const eventSourceUrl = `${getBaseAppUrl()}/p/${page.slug}`;

  const userData: MetaUserData = {};
  if (input.clientIp && input.clientIp !== "unknown") {
    userData.client_ip_address = input.clientIp;
  }
  if (input.clientUserAgent) {
    userData.client_user_agent = input.clientUserAgent;
  }

  const testCode = config.metaTestEventCode?.trim() || "";

  const payload: MetaCapiRequestBody = {
    data: [
      {
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: eventId,
        action_source: "website",
        event_source_url: eventSourceUrl,
        user_data: userData,
        custom_data: {
          page_slug: page.slug,
          channel: "telegram",
          is_test: true,
        },
      },
    ],
    ...(testCode ? { test_event_code: testCode } : {}),
  };

  const result = await postToMetaCapi(config.metaPixelId, accessToken, payload);

  const log = await prisma.conversionLog.create({
    data: {
      pageId: page.id,
      trackingConfigId: config.id,
      joinEventId: null,
      platform: "META_CAPI",
      eventName,
      eventId,
      status: result.ok ? "SENT" : "FAILED",
      requestPayload: payload as unknown as Prisma.InputJsonValue,
      responsePayload: (result.responseJson ??
        Prisma.JsonNull) as Prisma.InputJsonValue,
      errorMessage: result.errorMessage,
    },
  });

  return {
    ok: result.ok,
    eventId,
    eventName,
    usedTestCode: Boolean(testCode),
    response: result.responseJson,
    errorMessage: result.errorMessage,
    log,
  };
}
