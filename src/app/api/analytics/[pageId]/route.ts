import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getUtcDateOnly } from "@/lib/analytics";
import {
  serializeConversionLog,
  serializeJoinEvent,
} from "@/lib/tracking-serializers";

interface RouteContext {
  params: Promise<{ pageId: string }>;
}

export async function GET(req: NextRequest, context: RouteContext) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { pageId } = await context.params;
  const daysParam = Number(req.nextUrl.searchParams.get("days") || "7");
  const days = daysParam === 30 ? 30 : 7;

  const page = await prisma.page.findFirst({
    where: { id: pageId, userId: session.user.id },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      viewsCount: true,
      clicksCount: true,
      joinsCount: true,
      updatedAt: true,
      trackingConfig: {
        select: { telegramConnectionId: true },
      },
    },
  });

  if (!page) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  const endDate = getUtcDateOnly();
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

  const connectionId = page.trackingConfig?.telegramConnectionId ?? null;
  const joinWhere = connectionId
    ? { OR: [{ pageId: page.id }, { telegramConnectionId: connectionId }] }
    : { pageId: page.id };

  const [
    dailyRows,
    recentClicks,
    joinRequestsCount,
    matchedJoinsCount,
    approvedJoinsCount,
    unmatchedJoinsCount,
    duplicateJoinsCount,
    metaEventsSentCount,
    recentJoinEvents,
    recentConversionLogs,
  ] = await Promise.all([
    prisma.dailyStat.findMany({
      where: {
        pageId: page.id,
        date: { gte: startDate, lte: endDate },
      },
      orderBy: { date: "asc" },
    }),
    prisma.clickEvent.findMany({
      where: { pageId: page.id },
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        id: true,
        clickToken: true,
        targetUrl: true,
        utmSource: true,
        utmCampaign: true,
        createdAt: true,
      },
    }),
    prisma.joinEvent.count({ where: joinWhere }),
    prisma.joinEvent.count({ where: { ...joinWhere, status: "MATCHED" } }),
    prisma.joinEvent.count({ where: { ...joinWhere, status: "APPROVED" } }),
    prisma.joinEvent.count({ where: { ...joinWhere, status: "UNMATCHED" } }),
    prisma.joinEvent.count({ where: { ...joinWhere, status: "DUPLICATE" } }),
    prisma.conversionLog.count({
      where: {
        pageId: page.id,
        status: "SENT",
        joinEventId: { not: null },
      },
    }),
    prisma.joinEvent.findMany({
      where: joinWhere,
      include: { clickEvent: { select: { clickToken: true } } },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.conversionLog.findMany({
      where: { pageId: page.id },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  const confirmedJoinsCount = matchedJoinsCount + approvedJoinsCount;

  const rowMap = new Map(
    dailyRows.map((row) => [row.date.toISOString().slice(0, 10), row])
  );

  const daily: Array<{ date: string; views: number; clicks: number }> = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(startDate);
    d.setUTCDate(startDate.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    const match = rowMap.get(key);
    daily.push({
      date: key,
      views: match?.views ?? 0,
      clicks: match?.clicks ?? 0,
    });
  }

  const ctr =
    page.viewsCount > 0
      ? Number(((page.clicksCount / page.viewsCount) * 100).toFixed(1))
      : 0;

  return NextResponse.json({
    page: {
      id: page.id,
      name: page.name,
      slug: page.slug,
      status: page.status,
      viewsCount: page.viewsCount,
      clicksCount: page.clicksCount,
      joinsCount: page.joinsCount,
      updatedAt: page.updatedAt,
    },
    views: page.viewsCount,
    clicks: page.clicksCount,
    joinRequests: joinRequestsCount,
    confirmedJoins: confirmedJoinsCount,
    matchedJoins: matchedJoinsCount,
    approvedJoins: approvedJoinsCount,
    unmatchedJoins: unmatchedJoinsCount,
    duplicateJoins: duplicateJoinsCount,
    metaEventsSent: metaEventsSentCount,
    summary: {
      views: page.viewsCount,
      clicks: page.clicksCount,
      ctr,
      joinRequests: joinRequestsCount,
      confirmedJoins: confirmedJoinsCount,
      matchedJoins: matchedJoinsCount,
      approvedJoins: approvedJoinsCount,
      unmatchedJoins: unmatchedJoinsCount,
      duplicateJoins: duplicateJoinsCount,
      metaEventsSent: metaEventsSentCount,
    },
    daily,
    recentClicks,
    recentJoinEvents: recentJoinEvents.map(serializeJoinEvent),
    recentConversionLogs: recentConversionLogs.map(serializeConversionLog),
  });
}
