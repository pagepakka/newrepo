import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { generateUniqueSlug } from "@/lib/slug";
import { Prisma } from "@prisma/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_req: Request, context: RouteContext) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const source = await prisma.page.findFirst({
    where: { id, userId: session.user.id },
  });

  if (!source) {
    return NextResponse.json({ error: "Page not found." }, { status: 404 });
  }

  const newSlug = await generateUniqueSlug(`${source.slug}-copy`);

  const duplicate = await prisma.page.create({
    data: {
      userId: session.user.id,
      name: `${source.name} (Copy)`,
      slug: newSlug,
      status: "DRAFT",
      mode: source.mode,
      content: source.content as Prisma.InputJsonValue,
      seoTitle: source.seoTitle,
      seoDescription: source.seoDescription,
      ogImageUrl: source.ogImageUrl,
    },
  });

  return NextResponse.json({ page: duplicate }, { status: 201 });
}
