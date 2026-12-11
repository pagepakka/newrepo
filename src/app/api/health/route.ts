import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

function isSet(name: string): boolean {
  return Boolean(process.env[name]?.trim());
}

/**
 * Lightweight diagnostics for deployed environments.
 * Only reports whether config is present (never values) plus a DB ping.
 * GET /api/health
 */
export async function GET() {
  const env = {
    databaseUrl: isSet("DATABASE_URL"),
    directUrl: isSet("DIRECT_URL"),
    nextAuthSecret: isSet("NEXTAUTH_SECRET"),
    appEncryptionKey: isSet("APP_ENCRYPTION_KEY"),
    nextPublicAppUrl: isSet("NEXT_PUBLIC_APP_URL"),
    nextAuthUrl: isSet("NEXTAUTH_URL"),
  };

  let database: "ok" | "error" = "error";
  let databaseError: string | null = null;
  try {
    await prisma.$queryRaw`SELECT 1`;
    database = "ok";
  } catch (error) {
    databaseError =
      error instanceof Error ? error.message.slice(0, 300) : "Unknown database error";
    console.error("Health check database ping failed", { databaseError });
  }

  return NextResponse.json(
    {
      ok: database === "ok",
      env,
      database,
      databaseError,
      node: process.version,
      time: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
