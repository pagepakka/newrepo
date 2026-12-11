import crypto from "crypto";
import { MetaEventName, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { generateUniqueSlug } from "@/lib/slug";
import { isValidMetaPixelId } from "@/lib/validators";

const VALID_META_EVENTS = new Set<MetaEventName>([
  "Subscribe",
  "Lead",
  "CompleteRegistration",
]);

function parseHttpUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value.trim());
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password
    ) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

function parseTelegramInvite(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (
      url.protocol !== "https:" ||
      !["t.me", "telegram.me"].includes(url.hostname.toLowerCase()) ||
      url.username ||
      url.password
    ) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const externalUrl = parseHttpUrl(body?.externalUrl);
    const telegramConnectionId =
      typeof body?.telegramConnectionId === "string"
        ? body.telegramConnectionId
        : "";
    const botToken =
      typeof body?.botToken === "string" ? body.botToken.trim() : "";
    const channelId =
      typeof body?.channelId === "string" ? body.channelId.trim() : "";
    const defaultInviteLink =
      body?.defaultInviteLink === ""
        ? null
        : parseTelegramInvite(body?.defaultInviteLink);
    const metaPixelId =
      typeof body?.metaPixelId === "string"
        ? body.metaPixelId.trim() || null
        : null;
    const metaAccessToken =
      typeof body?.metaAccessToken === "string"
        ? body.metaAccessToken.trim()
        : "";
    const metaEventName =
      typeof body?.metaEventName === "string" &&
      VALID_META_EVENTS.has(body.metaEventName as MetaEventName)
        ? (body.metaEventName as MetaEventName)
        : "Subscribe";

    if (!name || name.length > 120) {
      return NextResponse.json(
        { error: "Name is required and must be 120 characters or fewer." },
        { status: 400 }
      );
    }
    if (!externalUrl) {
      return NextResponse.json(
        { error: "Enter a valid external page URL using http or https." },
        { status: 400 }
      );
    }
    if (body?.defaultInviteLink && !defaultInviteLink) {
      return NextResponse.json(
        { error: "Enter a valid Telegram invite URL (https://t.me/...)." },
        { status: 400 }
      );
    }
    if (metaPixelId && !isValidMetaPixelId(metaPixelId)) {
      return NextResponse.json(
        { error: "Meta Pixel ID must contain only digits and be at most 32 characters." },
        { status: 400 }
      );
    }
    if (metaAccessToken && metaAccessToken.length > 4096) {
      return NextResponse.json(
        { error: "Meta Access Token is too long." },
        { status: 400 }
      );
    }

    let connection:
      | { id: string; channelId: string | null }
      | null = null;
    let newConnectionData:
      | Prisma.TelegramConnectionCreateWithoutUserInput
      | null = null;

    if (telegramConnectionId) {
      connection = await prisma.telegramConnection.findFirst({
        where: {
          id: telegramConnectionId,
          userId: session.user.id,
          status: "ACTIVE",
          channelId: { not: null },
        },
        select: { id: true, channelId: true },
      });
      if (!connection) {
        return NextResponse.json(
          { error: "Choose an active Telegram connection with a configured channel." },
          { status: 400 }
        );
      }
    } else {
      if (!botToken || botToken.length > 512 || !channelId || channelId.length > 128) {
        return NextResponse.json(
          { error: "A bot token and channel/group ID are required for a new connection." },
          { status: 400 }
        );
      }
      newConnectionData = {
        label: name,
        botTokenEncrypted: encryptSecret(botToken),
        channelId,
        defaultInviteLink,
        webhookSecret: crypto.randomBytes(24).toString("hex"),
        status: "PENDING",
      };
    }

    if (!connection && !newConnectionData) {
      return NextResponse.json(
        { error: "Choose an existing Telegram connection or configure a new bot." },
        { status: 400 }
      );
    }

    const slug = await generateUniqueSlug(name);
    const encryptedMetaToken = metaAccessToken
      ? encryptSecret(metaAccessToken)
      : null;

    const page = await prisma.$transaction(async (tx) => {
      const createdConnection = newConnectionData
        ? await tx.telegramConnection.create({
            data: {
              userId: session.user.id,
              ...newConnectionData,
            },
            select: { id: true },
          })
        : null;
      const pageRecord = await tx.page.create({
        data: {
          userId: session.user.id,
          name,
          slug,
          status: "PUBLISHED",
          mode: "HTML",
          content: { mode: "html", html: "" },
          externalUrl,
          trackingConfig: {
            create: {
              userId: session.user.id,
              telegramConnectionId: connection?.id ?? createdConnection?.id ?? null,
              isTrackingEnabled: true,
              mode: "TRACKING_ONLY",
              defaultInviteLink,
              metaPixelId,
              metaAccessTokenEncrypted: encryptedMetaToken,
              metaEventName,
            },
          },
        },
        select: { id: true, name: true, slug: true, externalUrl: true },
      });
      return pageRecord;
    });

    return NextResponse.json({ page }, { status: 201 });
  } catch (error) {
    console.error("Create tracking-only page error:", error);
    return NextResponse.json(
      { error: "Failed to create tracking-only setup." },
      { status: 500 }
    );
  }
}
