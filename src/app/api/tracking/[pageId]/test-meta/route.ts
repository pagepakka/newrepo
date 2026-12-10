import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { sendMetaTestEvent } from "@/lib/meta-capi";
import { serializeConversionLog } from "@/lib/tracking-serializers";

interface RouteContext {
  params: Promise<{ pageId: string }>;
}

function getClientIp(req: NextRequest): string | null {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip") || null;
}

export async function POST(req: NextRequest, context: RouteContext) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { pageId } = await context.params;

  try {
    const result = await sendMetaTestEvent({
      pageId,
      userId: session.user.id,
      clientIp: getClientIp(req),
      clientUserAgent: req.headers.get("user-agent"),
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: result.errorMessage || "Meta CAPI returned an error.",
          log: serializeConversionLog(result.log),
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      eventId: result.eventId,
      eventName: result.eventName,
      usedTestCode: result.usedTestCode,
      log: serializeConversionLog(result.log),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to send Meta test event.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
