import { NextRequest } from "next/server";

interface PublicTrackingPage {
  externalUrl: string | null;
  trackingConfig: { mode: string } | null;
}

export function getPublicTrackingCorsHeaders(
  req: NextRequest,
  page: PublicTrackingPage
): Headers | null {
  const headers = new Headers();
  if (page.trackingConfig?.mode !== "TRACKING_ONLY") return headers;

  const origin = req.headers.get("origin");
  if (!origin) return headers;

  try {
    if (!page.externalUrl || new URL(origin).origin !== new URL(page.externalUrl).origin) {
      return null;
    }
  } catch {
    return null;
  }

  headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Vary", "Origin");
  return headers;
}
