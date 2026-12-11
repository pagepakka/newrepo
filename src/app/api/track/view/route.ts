import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { recordPageView } from "@/lib/analytics";
import { checkRateLimit } from "@/lib/rate-limit";
import { getPublicTrackingCorsHeaders } from "@/lib/public-tracking-cors";

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip") || "unknown";
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`view:${ip}`, 120, 60_000);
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
        externalUrl: true,
        trackingConfig: { select: { mode: true } },
      },
    });

    if (!page) {
      return NextResponse.json({ error: "Page not found" }, { status: 404 });
    }
    const corsHeaders = getPublicTrackingCorsHeaders(req, page);
    if (!corsHeaders) {
      return NextResponse.json({ error: "Origin is not allowed" }, { status: 403 });
    }

    const cookieName = `pb_v_${page.id.slice(0, 8)}`;
    const alreadyViewed = req.cookies.get(cookieName)?.value === "1";

    if (!alreadyViewed) {
      await recordPageView(page.id);
    }

    const res = NextResponse.json(
      { ok: true, counted: !alreadyViewed },
      { headers: corsHeaders }
    );
    if (!alreadyViewed) {
      res.cookies.set(cookieName, "1", {
        maxAge: 30 * 60,
        path: "/",
        sameSite: "lax",
        httpOnly: true,
      });
    }
    return res;
  } catch (error) {
    console.error("Track view error:", error);
    return NextResponse.json({ error: "Failed to track view" }, { status: 500 });
  }
}
