import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { recordPageClick } from "@/lib/analytics";
import { checkRateLimit } from "@/lib/rate-limit";
import { decryptSecret } from "@/lib/crypto";
import { createTelegramChatInviteLink } from "@/lib/telegram";
import { getPublicTrackingCorsHeaders } from "@/lib/public-tracking-cors";

function getClientIp(req: NextRequest): string | null {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip") || null;
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req) || "unknown";
  const rate = checkRateLimit(`click:${ip}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const body = await req.json();
    const pageId = typeof body?.pageId === "string" ? body.pageId : "";
    const slug = typeof body?.slug === "string" ? body.slug : "";

    if (!pageId && !slug) {
      return NextResponse.json(
        { error: "pageId or slug is required" },
        { status: 400 }
      );
    }

    const page = await prisma.page.findFirst({
      where: {
        ...(pageId ? { id: pageId } : { slug }),
        status: "PUBLISHED",
      },
      select: {
        id: true,
        slug: true,
        externalUrl: true,
        trackingConfig: {
          include: {
            telegramConnection: true,
          },
        },
      },
    });

    if (!page) {
      return NextResponse.json({ error: "Page not found" }, { status: 404 });
    }
    const corsHeaders = getPublicTrackingCorsHeaders(req, page);
    if (!corsHeaders) {
      return NextResponse.json({ error: "Origin is not allowed" }, { status: 403 });
    }

    const rawOriginal =
      typeof body?.originalUrl === "string" && body.originalUrl.trim()
        ? body.originalUrl.trim()
        : typeof body?.targetUrl === "string" && body.targetUrl.trim()
          ? body.targetUrl.trim()
          : null;

    const trackingConfig = page.trackingConfig;
    const connection = trackingConfig?.telegramConnection ?? null;
    const fallbackUrl =
      trackingConfig?.defaultInviteLink ||
      connection?.defaultInviteLink ||
      rawOriginal ||
      null;

    const clickToken = `pb_${crypto.randomBytes(10).toString("hex")}`;

    const clickEvent = await recordPageClick({
      pageId: page.id,
      trackingConfigId: trackingConfig?.id ?? null,
      clickToken,
      visitorId:
        typeof body?.visitorId === "string" ? body.visitorId.slice(0, 100) : null,
      targetUrl: rawOriginal,
      fbclid:
        typeof body?.fbclid === "string" ? body.fbclid.slice(0, 200) || null : null,
      fbp: typeof body?.fbp === "string" ? body.fbp.slice(0, 200) || null : null,
      fbc: typeof body?.fbc === "string" ? body.fbc.slice(0, 200) || null : null,
      ipAddress: ip === "unknown" ? null : ip,
      userAgent: req.headers.get("user-agent"),
      referrer:
        typeof body?.referrer === "string"
          ? body.referrer.slice(0, 500) || null
          : null,
      utmSource:
        typeof body?.utmSource === "string"
          ? body.utmSource.slice(0, 120) || null
          : null,
      utmMedium:
        typeof body?.utmMedium === "string"
          ? body.utmMedium.slice(0, 120) || null
          : null,
      utmCampaign:
        typeof body?.utmCampaign === "string"
          ? body.utmCampaign.slice(0, 120) || null
          : null,
    });

    if (
      trackingConfig?.isTrackingEnabled &&
      connection?.botTokenEncrypted &&
      connection?.channelId
    ) {
      try {
        const botToken = decryptSecret(connection.botTokenEncrypted);
        const inviteName = `pb_${clickToken.replace(/^pb_/, "").slice(0, 12)}`;
        const created = await createTelegramChatInviteLink(
          botToken,
          connection.channelId,
          inviteName
        );

        await prisma.clickEvent.update({
          where: { id: clickEvent.id },
          data: {
            inviteLink: created.inviteLink,
            inviteLinkName: created.name,
            status: "INVITE_CREATED",
          },
        });

        return NextResponse.json(
          {
            ok: true,
            clickToken,
            inviteLink: created.inviteLink,
            fallback: false,
          },
          { headers: corsHeaders }
        );
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Failed to create Telegram invite link.";
        console.warn("Telegram invite creation failed; using the fallback link.", {
          pageId: page.id,
          clickEventId: clickEvent.id,
          error: errorMessage,
        });

        await prisma.clickEvent.update({
          where: { id: clickEvent.id },
          data: {
            status: "FAILED",
            errorMessage,
          },
        });

        return NextResponse.json(
          {
            ok: true,
            clickToken,
            inviteLink: fallbackUrl,
            fallback: true,
          },
          { headers: corsHeaders }
        );
      }
    }

    return NextResponse.json(
      {
        ok: true,
        clickToken,
        inviteLink: fallbackUrl,
        fallback: true,
      },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error("Track click error:", error);
    return NextResponse.json(
      { error: "Failed to track click" },
      { status: 500 }
    );
  }
}
