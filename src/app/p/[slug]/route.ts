import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { renderPublicHtmlPage } from "@/lib/html-renderer";
import { renderTemplatePageHtml } from "@/lib/render-template-page";
import type { BlocksContent } from "@/types/blocks";
import { getHtmlFromContent } from "@/types/page";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

function serviceUnavailableHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Temporarily Unavailable — PagePakka</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f8fafc; color: #0f172a; padding: 24px; }
      .card { max-width: 420px; text-align: center; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 32px 24px; box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05); }
      h1 { font-size: 20px; margin: 0 0 8px; }
      p { font-size: 14px; color: #475569; margin: 0; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Temporarily unavailable</h1>
      <p>This page could not be loaded right now. Please try again in a moment.</p>
    </div>
  </body>
</html>`;
}

const findPublicPage = (slug: string) =>
  prisma.page.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      status: true,
      mode: true,
      templateKey: true,
      content: true,
      seoTitle: true,
      seoDescription: true,
      externalUrl: true,
      trackingConfig: { select: { mode: true } },
    },
  });

export async function GET(_req: Request, context: RouteContext) {
  const { slug } = await context.params;

  let page: Awaited<ReturnType<typeof findPublicPage>>;
  try {
    page = await findPublicPage(slug);
  } catch (error) {
    // A database outage or missing DATABASE_URL must not surface as an
    // unhandled digest error on a public page.
    console.error("Public page lookup failed", {
      slug,
      error: error instanceof Error ? error.message : String(error),
    });
    return new NextResponse(serviceUnavailableHtml(), {
      status: 503,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  if (!page || page.status !== "PUBLISHED") {
    const notFoundHtml = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Page Not Found — PagePakka</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f8fafc; color: #0f172a; padding: 24px; }
      .card { max-width: 420px; text-align: center; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 32px 24px; box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05); }
      h1 { font-size: 20px; margin: 0 0 8px; }
      p { font-size: 14px; color: #475569; margin: 0; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Page not found</h1>
      <p>This landing page either does not exist or has not been published yet.</p>
    </div>
  </body>
</html>`;

    return new NextResponse(notFoundHtml, {
      status: 404,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  if (
    page.trackingConfig?.mode === "TRACKING_ONLY" &&
    page.externalUrl
  ) {
    return NextResponse.redirect(page.externalUrl);
  }

  let renderedHtml: string;
  if (page.mode === "BLOCKS") {
    const templateHtml = renderTemplatePageHtml(page.content as unknown as BlocksContent);
    renderedHtml = renderPublicHtmlPage({
      pageId: page.id,
      slug: page.slug,
      html: templateHtml,
      seoTitle: page.seoTitle,
      seoDescription: page.seoDescription,
    });
  } else {
    const rawHtml = getHtmlFromContent(page.content);
    renderedHtml = renderPublicHtmlPage({
      pageId: page.id,
      slug: page.slug,
      html: rawHtml,
      seoTitle: page.seoTitle,
      seoDescription: page.seoDescription,
    });
  }

  return new NextResponse(renderedHtml, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
