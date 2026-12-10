import { notFound, redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getUtcDateOnly } from "@/lib/analytics";
import {
  serializeConversionLog,
  serializeJoinEvent,
} from "@/lib/tracking-serializers";
import { PageAnalyticsClient } from "@/components/analytics/PageAnalyticsClient";

export const dynamic = "force-dynamic";

interface AnalyticsPageProps {
  params: Promise<{ id: string }>;
}

export default async function PageAnalyticsPage({ params }: AnalyticsPageProps) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const { id } = await params;

  const page = await prisma.page.findFirst({
    where: { id, userId: session.user.id },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      viewsCount: true,
      clicksCount: true,
      trackingConfig: {
        select: { telegramConnectionId: true },
      },
    },
  });

  if (!page) {
    notFound();
  }

  const endDate = getUtcDateOnly();
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - 6);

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

  const initialDaily: Array<{ date: string; views: number; clicks: number }> = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(startDate);
    d.setUTCDate(startDate.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    const match = rowMap.get(key);
    initialDaily.push({
      date: key,
      views: match?.views ?? 0,
      clicks: match?.clicks ?? 0,
    });
  }

  return (
    <PageAnalyticsClient
      page={{
        id: page.id,
        name: page.name,
        slug: page.slug,
        status: page.status,
        viewsCount: page.viewsCount,
        clicksCount: page.clicksCount,
      }}
      joinRequestsCount={joinRequestsCount}
      confirmedJoinsCount={confirmedJoinsCount}
      unmatchedJoinsCount={unmatchedJoinsCount}
      duplicateJoinsCount={duplicateJoinsCount}
      metaEventsSentCount={metaEventsSentCount}
      initialDaily={initialDaily}
      initialRecentClicks={recentClicks.map((c) => ({
        ...c,
        createdAt: c.createdAt.toISOString(),
      }))}
      initialRecentJoinEvents={recentJoinEvents.map(serializeJoinEvent)}
      initialRecentConversionLogs={recentConversionLogs.map(
        serializeConversionLog
      )}
    />
  );
}
