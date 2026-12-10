import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sanitizeSlug } from "@/lib/slug";
import {
  isValidSlug,
  MAX_PAGE_HTML_BYTES,
  normalizeUrl,
} from "@/lib/validators";
import { decryptSecret } from "@/lib/crypto";
import { deleteTelegramWebhook } from "@/lib/telegram";
import { getHtmlFromContent } from "@/types/page";
import { Prisma } from "@prisma/client";
import type { BlocksContent, TemplateKey } from "@/types/blocks";

const TEMPLATE_KEYS: TemplateKey[] = [
  "telegram-community",
  "trading-channel",
  "course-coaching",
  "webinar-event",
  "lead-magnet",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeTemplateKey(value: unknown): TemplateKey | null {
  const key = value === "free-guide" ? "lead-magnet" : value;
  return typeof key === "string" && TEMPLATE_KEYS.includes(key as TemplateKey)
    ? (key as TemplateKey)
    : null;
}

function hasText(value: unknown, maxLength = 10_000): value is string {
  return typeof value === "string" && value.length <= maxLength;
}

function normalizeBlocksContent(
  value: unknown,
  requestedKey: unknown
): { templateKey: TemplateKey; content: BlocksContent } | null {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.theme) || !isRecord(value.sections)) {
    return null;
  }
  const templateKey = normalizeTemplateKey(requestedKey ?? value.templateKey);
  if (!templateKey || normalizeTemplateKey(value.templateKey) !== templateKey) return null;

  const theme = value.theme;
  const sections = value.sections;
  const hero = sections.hero;
  const benefits = sections.benefits;
  const about = sections.about;
  const cta = sections.cta;
  const faq = sections.faq;
  const footer = sections.footer;
  const colorPattern = /^#[0-9a-fA-F]{6}$/;
  if (
    !isRecord(hero) || !isRecord(benefits) || !isRecord(about) ||
    !isRecord(cta) || !isRecord(faq) || !isRecord(footer) ||
    !hasText(theme.primaryColor, 7) || !colorPattern.test(theme.primaryColor) ||
    !hasText(theme.backgroundColor, 7) || !colorPattern.test(theme.backgroundColor) ||
    !hasText(theme.textColor, 7) || !colorPattern.test(theme.textColor) ||
    !hasText(theme.fontFamily, 100) || !/^[\w\s,'-]+$/.test(theme.fontFamily) ||
    !Array.isArray(benefits.items) || benefits.items.length < 1 || benefits.items.length > 30 ||
    !Array.isArray(faq.items) || faq.items.length > 50
  ) return null;

  const heroFields = ["badge", "headline", "subheadline", "imageUrl", "buttonText", "buttonUrl", "note"] as const;
  if (!heroFields.every((field) => hasText(hero[field]))) return null;
  if (!hasText(benefits.title) || !benefits.items.every((item) =>
    isRecord(item) && hasText(item.title) && hasText(item.text)
  )) return null;
  if (!hasText(about.title) || !hasText(about.text)) return null;
  if (!hasText(cta.title) || !hasText(cta.buttonText) || !hasText(cta.buttonUrl)) return null;
  if (!faq.items.every((item) => isRecord(item) && hasText(item.q) && hasText(item.a))) return null;
  if (!hasText(faq.title) || !hasText(footer.text)) return null;

  const content = {
    ...value,
    version: 1 as const,
    templateKey,
    theme: { ...theme },
    sections: { ...sections, cta: { ...cta, text: hasText(cta.text) ? cta.text : "" } },
  } as unknown as BlocksContent;
  return { templateKey, content };
}

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const page = await prisma.page.findFirst({
    where: { id, userId: session.user.id },
  });

  if (!page) {
    return NextResponse.json({ error: "Page not found." }, { status: 404 });
  }

  return NextResponse.json({ page });
}

export async function PUT(req: Request, context: RouteContext) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const existingPage = await prisma.page.findFirst({
    where: { id, userId: session.user.id },
  });

  if (!existingPage) {
    return NextResponse.json({ error: "Page not found." }, { status: 404 });
  }

  try {
    const body = await req.json();
    const name =
      typeof body?.name === "string" ? body.name.trim() : existingPage.name;

    if (!name) {
      return NextResponse.json(
        { error: "Page name is required." },
        { status: 400 }
      );
    }

    let nextSlug = existingPage.slug;
    if (typeof body?.slug === "string") {
      const cleaned = sanitizeSlug(body.slug);
      if (!isValidSlug(cleaned)) {
        return NextResponse.json(
          {
            error:
              "Slug must be 2-80 characters using lowercase letters, numbers, and hyphens.",
          },
          { status: 400 }
        );
      }

      if (cleaned !== existingPage.slug) {
        const conflict = await prisma.page.findUnique({
          where: { slug: cleaned },
          select: { id: true },
        });
        if (conflict && conflict.id !== existingPage.id) {
          return NextResponse.json(
            { error: "This URL slug is already taken." },
            { status: 409 }
          );
        }
      }
      nextSlug = cleaned;
    }

    const html =
      typeof body?.html === "string"
        ? body.html
        : typeof body?.content?.html === "string"
          ? body.content.html
          : getHtmlFromContent(existingPage.content);
    if (
      existingPage.mode === "HTML" &&
      Buffer.byteLength(html, "utf8") > MAX_PAGE_HTML_BYTES
    ) {
      return NextResponse.json(
        { error: "Page HTML must be 1 MB or smaller." },
        { status: 413 }
      );
    }
    const status =
      body?.status === "PUBLISHED" || body?.status === "DRAFT"
        ? body.status
        : existingPage.status;

    const seoTitle =
      body?.seoTitle !== undefined
        ? typeof body.seoTitle === "string"
          ? body.seoTitle.trim() || null
          : null
        : existingPage.seoTitle;

    const seoDescription =
      body?.seoDescription !== undefined
        ? typeof body.seoDescription === "string"
          ? body.seoDescription.trim() || null
          : null
        : existingPage.seoDescription;

    const ogImageUrl =
      body?.ogImageUrl !== undefined
        ? normalizeUrl(body.ogImageUrl)
        : existingPage.ogImageUrl;

    let content: Prisma.InputJsonValue;
    let templateKey = existingPage.templateKey;
    if (existingPage.mode === "BLOCKS") {
      const blocks = normalizeBlocksContent(body?.content, body?.templateKey);
      const requestedTemplateKey = blocks?.templateKey;
      const existingTemplateKey = normalizeTemplateKey(existingPage.templateKey);
      if (
        !blocks ||
        !requestedTemplateKey ||
        (existingTemplateKey && requestedTemplateKey !== existingTemplateKey)
      ) {
        return NextResponse.json(
          { error: "Template page content is invalid." },
          { status: 400 }
        );
      }
      content = blocks.content as unknown as Prisma.InputJsonValue;
      templateKey = requestedTemplateKey;
    } else {
      content = { mode: "html", html };
    }

    const updated = await prisma.page.update({
      where: { id: existingPage.id },
      data: {
        name,
        slug: nextSlug,
        status,
        mode: existingPage.mode,
        templateKey,
        content,
        seoTitle,
        seoDescription,
        ogImageUrl,
      },
    });

    return NextResponse.json({ page: updated });
  } catch (error) {
    console.error("Update page error:", error);
    return NextResponse.json(
      { error: "Failed to update page." },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const existingPage = await prisma.page.findFirst({
    where: { id, userId: session.user.id },
    select: {
      id: true,
      trackingConfig: {
        select: { id: true, telegramConnectionId: true },
      },
    },
  });

  if (!existingPage) {
    return NextResponse.json({ error: "Page not found." }, { status: 404 });
  }

  const configId = existingPage.trackingConfig?.id;
  const telegramConnectionId =
    existingPage.trackingConfig?.telegramConnectionId;

  await prisma.$transaction(async (tx) => {
    await tx.conversionLog.deleteMany({
      where: {
        OR: [
          { pageId: existingPage.id },
          ...(configId ? [{ trackingConfigId: configId }] : []),
        ],
      },
    });
    await tx.joinEvent.deleteMany({
      where: {
        OR: [
          { pageId: existingPage.id },
          ...(configId ? [{ trackingConfigId: configId }] : []),
        ],
      },
    });
    await tx.page.delete({ where: { id: existingPage.id } });
  });

  let warning: string | undefined;
  if (telegramConnectionId) {
    const remainingConfigs = await prisma.trackingConfig.count({
      where: { telegramConnectionId },
    });

    if (remainingConfigs === 0) {
      const connection = await prisma.telegramConnection.findUnique({
        where: { id: telegramConnectionId },
        select: { botTokenEncrypted: true },
      });

      if (connection) {
        try {
          const deleted = await deleteTelegramWebhook(
            decryptSecret(connection.botTokenEncrypted)
          );
          if (!deleted) {
            throw new Error("Telegram did not confirm webhook removal.");
          }

          await prisma.$transaction(async (tx) => {
            await tx.conversionLog.deleteMany({
              where: {
                joinEvent: { telegramConnectionId },
              },
            });
            await tx.joinEvent.deleteMany({
              where: { telegramConnectionId },
            });
            await tx.telegramConnection.delete({
              where: { id: telegramConnectionId },
            });
          });
        } catch (error) {
          warning =
            "The page and its analytics were deleted, but the unused Telegram connection could not be retired. Remove its webhook manually.";
          console.error("Unable to retire unused Telegram connection", {
            telegramConnectionId,
            error:
              error instanceof Error ? error.message : "Unknown cleanup error.",
          });
        }
      }
    }
  }

  return NextResponse.json({ ok: true, ...(warning ? { warning } : {}) });
}
