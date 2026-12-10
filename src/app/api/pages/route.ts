import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { generateUniqueSlug, sanitizeSlug } from "@/lib/slug";
import {
  isValidSlug,
  MAX_PAGE_HTML_BYTES,
  normalizeUrl,
} from "@/lib/validators";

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
    const html = typeof body?.html === "string" ? body.html : "";
    if (Buffer.byteLength(html, "utf8") > MAX_PAGE_HTML_BYTES) {
      return NextResponse.json(
        { error: "Page HTML must be 1 MB or smaller." },
        { status: 413 }
      );
    }
    const seoTitle =
      typeof body?.seoTitle === "string" ? body.seoTitle.trim() || null : null;
    const seoDescription =
      typeof body?.seoDescription === "string"
        ? body.seoDescription.trim() || null
        : null;
    const ogImageUrl = normalizeUrl(body?.ogImageUrl);
    const status = body?.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT";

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

    const page = await prisma.page.create({
      data: {
        userId: session.user.id,
        name,
        slug,
        status,
        mode: "HTML",
        content: {
          mode: "html",
          html,
        },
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
