import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { generateUniqueSlug, sanitizeSlug } from "@/lib/slug";
import {
  isValidSlug,
  MAX_PAGE_HTML_BYTES,
  normalizeUrl,
} from "@/lib/validators";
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
  ) {
    return null;
  }

  const heroFields = ["badge", "headline", "subheadline", "imageUrl", "buttonText", "buttonUrl", "note"] as const;
  if (!heroFields.every((field) => hasText(hero[field]))) return null;
  if (!hasText(benefits.title) || !benefits.items.every((item) =>
    isRecord(item) && hasText(item.title) && hasText(item.text)
  )) return null;
  if (!hasText(about.title) || !hasText(about.text)) return null;
  if (!hasText(cta.title) || !hasText(cta.buttonText) || !hasText(cta.buttonUrl)) return null;
  if (!faq.items.every((item) => isRecord(item) && hasText(item.q) && hasText(item.a))) return null;
  if (!hasText(faq.title) || !hasText(footer.text)) return null;

  const normalizedSections = {
    ...sections,
    cta: { ...cta, text: hasText(cta.text) ? cta.text : "" },
  };
  const content = {
    ...value,
    version: 1 as const,
    templateKey,
    theme: { ...theme },
    sections: normalizedSections,
  } as unknown as BlocksContent;

  return { templateKey, content };
}

export async function GET() {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pages = await prisma.page.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      mode: true,
      seoTitle: true,
      viewsCount: true,
      clicksCount: true,
      joinsCount: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({ pages });
}

export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const rawSlug = typeof body?.slug === "string" ? body.slug.trim() : "";
    const html =
      typeof body?.html === "string"
        ? body.html
        : typeof body?.content?.html === "string"
          ? body.content.html
          : "";
    const seoTitle =
      typeof body?.seoTitle === "string" ? body.seoTitle.trim() || null : null;
    const seoDescription =
      typeof body?.seoDescription === "string"
        ? body.seoDescription.trim() || null
        : null;
    const ogImageUrl = normalizeUrl(body?.ogImageUrl);
    const status = body?.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
    const mode = body?.mode === "BLOCKS" ? "BLOCKS" : "HTML";

    if (mode === "HTML" && Buffer.byteLength(html, "utf8") > MAX_PAGE_HTML_BYTES) {
      return NextResponse.json(
        { error: "Page HTML must be 1 MB or smaller." },
        { status: 413 }
      );
    }

    if (!name) {
      return NextResponse.json(
        { error: "Page name is required." },
        { status: 400 }
      );
    }

    let slug: string;
    if (rawSlug) {
      const cleaned = sanitizeSlug(rawSlug);
      if (!isValidSlug(cleaned)) {
        return NextResponse.json(
          {
            error:
              "Slug must be 2-80 characters using lowercase letters, numbers, and hyphens.",
          },
          { status: 400 }
        );
      }

      const existing = await prisma.page.findUnique({
        where: { slug: cleaned },
        select: { id: true },
      });
      if (existing) {
        return NextResponse.json(
          { error: "This URL slug is already taken. Please choose another." },
          { status: 409 }
        );
      }
      slug = cleaned;
    } else {
      slug = await generateUniqueSlug(name);
    }

    let content: Prisma.InputJsonValue;
    let templateKey: string | null = null;
    if (mode === "BLOCKS") {
      const blocks = normalizeBlocksContent(body?.content, body?.templateKey);
      if (!blocks) {
        return NextResponse.json({ error: "Template page content is invalid." }, { status: 400 });
      }
      content = blocks.content as unknown as Prisma.InputJsonValue;
      templateKey = blocks.templateKey;
    } else {
      content = {
        mode: "html",
        html,
      };
    }

    const page = await prisma.page.create({
      data: {
        userId: session.user.id,
        name,
        slug,
        status,
        mode,
        templateKey,
        content,
        seoTitle,
        seoDescription,
        ogImageUrl,
      },
    });

    return NextResponse.json({ page }, { status: 201 });
  } catch (error) {
    console.error("Create page error:", error);
    return NextResponse.json(
      { error: "Failed to create page." },
      { status: 500 }
    );
  }
}
