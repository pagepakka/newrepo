import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto";
import { getTelegramChat, getTelegramMe } from "@/lib/telegram";
import { serializeTelegramConnection } from "@/lib/tracking-serializers";

export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const rawToken =
      typeof body?.botToken === "string" ? body.botToken.trim() : "";
    const pageId = typeof body?.pageId === "string" ? body.pageId : "";
    const connectionId =
      typeof body?.connectionId === "string" ? body.connectionId : "";
    const requestedChannelId =
      typeof body?.channelId === "string" ? body.channelId.trim() : "";

    let connection = null;

    if (connectionId) {
      connection = await prisma.telegramConnection.findFirst({
        where: { id: connectionId, userId: session.user.id },
      });
    } else if (pageId) {
      const config = await prisma.trackingConfig.findFirst({
        where: { pageId, userId: session.user.id },
        include: { telegramConnection: true },
      });
      connection = config?.telegramConnection ?? null;
    }

    const tokenToTest =
      rawToken ||
      (connection?.botTokenEncrypted
        ? decryptSecret(connection.botTokenEncrypted)
        : "");

    if (!tokenToTest) {
      return NextResponse.json(
        { error: "Please provide a Telegram bot token or save settings first." },
        { status: 400 }
      );
    }

    try {
      const bot = await getTelegramMe(tokenToTest);
      const targetChannelId =
        requestedChannelId || connection?.channelId || "";

      let chatInfo = null;
      let channelWarning: string | null = null;

      if (targetChannelId) {
        try {
          chatInfo = await getTelegramChat(tokenToTest, targetChannelId);
        } catch (chatErr) {
          channelWarning =
            chatErr instanceof Error
              ? `Bot verified, but could not access channel (${chatErr.message}). Make sure the bot is an admin in that channel.`
              : "Bot verified, but could not access channel.";
        }
      }

      let updatedConnection = connection;
      if (connection) {
        updatedConnection = await prisma.telegramConnection.update({
          where: { id: connection.id },
          data: {
            botId: bot.id,
            botUsername: bot.username,
            channelTitle: chatInfo?.title ?? connection.channelTitle,
            channelUsername: chatInfo?.username ?? connection.channelUsername,
            status: "ACTIVE",
            lastError: channelWarning,
            lastCheckedAt: new Date(),
          },
        });
      }

      return NextResponse.json({
        ok: true,
        bot,
        chat: chatInfo,
        channelWarning,
        telegramConnection: serializeTelegramConnection(updatedConnection),
      });
    } catch (tgErr) {
      const errorMessage =
        tgErr instanceof Error ? tgErr.message : "Telegram bot test failed.";

      if (connection) {
        await prisma.telegramConnection.update({
          where: { id: connection.id },
          data: {
            status: "ERROR",
            lastError: errorMessage,
            lastCheckedAt: new Date(),
          },
        });
      }

      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to test bot.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
