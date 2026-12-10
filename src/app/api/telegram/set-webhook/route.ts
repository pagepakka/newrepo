import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto";
import { setTelegramWebhook } from "@/lib/telegram";
import {
  maskWebhookUrl,
  serializeTelegramConnection,
} from "@/lib/tracking-serializers";

export async function POST(req: NextRequest) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const pageId = typeof body?.pageId === "string" ? body.pageId : "";

    if (!pageId) {
      return NextResponse.json(
        { error: "pageId is required." },
        { status: 400 }
      );
    }

    const config = await prisma.trackingConfig.findFirst({
      where: { pageId, userId: session.user.id },
      include: { telegramConnection: true },
    });

    const connection = config?.telegramConnection;
    if (!connection) {
      return NextResponse.json(
        { error: "Save your Telegram bot settings before setting the webhook." },
        { status: 400 }
      );
    }

    const configuredBase = (
      process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin
    )
      .trim()
      .replace(/\/+$/, "");

    if (!configuredBase.startsWith("https://")) {
      return NextResponse.json(
        {
          error:
            "Telegram webhooks require a public HTTPS URL. Set NEXT_PUBLIC_APP_URL to your deployed HTTPS domain (or HTTPS tunnel URL).",
        },
        { status: 400 }
      );
    }

    const botToken = decryptSecret(connection.botTokenEncrypted);
    const fullWebhookUrl = `${configuredBase}/api/telegram/webhook/${connection.id}?secret=${connection.webhookSecret}`;
    const storedWebhookUrl = `${configuredBase}/api/telegram/webhook/${connection.id}`;

    try {
      await setTelegramWebhook(botToken, fullWebhookUrl);

      const updated = await prisma.telegramConnection.update({
        where: { id: connection.id },
        data: {
          webhookSet: true,
          webhookUrl: storedWebhookUrl,
          status: "ACTIVE",
          lastError: null,
          lastCheckedAt: new Date(),
        },
      });

      return NextResponse.json({
        ok: true,
        webhookUrl: maskWebhookUrl(fullWebhookUrl, connection.id),
        telegramConnection: serializeTelegramConnection(updated),
      });
    } catch (tgErr) {
      const errorMessage =
        tgErr instanceof Error ? tgErr.message : "Failed to set Telegram webhook.";

      await prisma.telegramConnection.update({
        where: { id: connection.id },
        data: {
          webhookSet: false,
          status: "ERROR",
          lastError: errorMessage,
          lastCheckedAt: new Date(),
        },
      });

      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to set webhook.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
