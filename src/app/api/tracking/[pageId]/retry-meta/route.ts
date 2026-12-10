import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sendMetaConversionForJoinEvent } from "@/lib/meta-capi";
import { serializeConversionLog } from "@/lib/tracking-serializers";

interface RouteContext {
  params: Promise<{ pageId: string }>;
}

export async function POST(req: Request, context: RouteContext) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { pageId } = await context.params;

  try {
    const body = await req.json();
    const conversionLogId =
      typeof body?.conversionLogId === "string" ? body.conversionLogId : "";

    if (!conversionLogId) {
      return NextResponse.json(
        { error: "conversionLogId is required." },
        { status: 400 }
      );
    }

    const page = await prisma.page.findFirst({
      where: { id: pageId, userId: session.user.id },
      select: { id: true },
    });
    if (!page) {
      return NextResponse.json({ error: "Page not found." }, { status: 404 });
    }

    const failedLog = await prisma.conversionLog.findFirst({
      where: {
        id: conversionLogId,
        pageId: page.id,
        platform: "META_CAPI",
        status: "FAILED",
        joinEventId: { not: null },
      },
      select: { joinEventId: true },
    });

    if (!failedLog?.joinEventId) {
      return NextResponse.json(
        { error: "Failed Meta conversion log not found." },
        { status: 404 }
      );
    }

    const result = await sendMetaConversionForJoinEvent(failedLog.joinEventId);
    const latestLog = await prisma.conversionLog.findFirst({
      where: {
        pageId: page.id,
        joinEventId: failedLog.joinEventId,
      },
      orderBy: { createdAt: "desc" },
    });

    if (
      result.status === "FAILED" ||
      (result.status === "SKIPPED" && latestLog?.status !== "SENT")
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: result.errorMessage || "Meta CAPI retry failed.",
          log: latestLog ? serializeConversionLog(latestLog) : null,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      status: result.status,
      log: latestLog ? serializeConversionLog(latestLog) : null,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to retry Meta event.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
