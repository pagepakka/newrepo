import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sanitizeSlug } from "@/lib/slug";
import { isValidSlug, normalizeUrl } from "@/lib/validators";
import { getHtmlFromContent } from "@/types/page";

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
        : getHtmlFromContent(existingPage.content);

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

    const updated = await prisma.page.update({
      where: { id: existingPage.id },
      data: {
        name,
        slug: nextSlug,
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
    select: { id: true },
  });

  if (!existingPage) {
    return NextResponse.json({ error: "Page not found." }, { status: 404 });
  }

  await prisma.page.delete({
    where: { id: existingPage.id },
  });

  return NextResponse.json({ ok: true });
}
