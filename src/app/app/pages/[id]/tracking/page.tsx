import { notFound, redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  serializeConversionLog,
  serializeJoinEvent,
  serializeTelegramConnection,
  serializeTrackingConfig,
} from "@/lib/tracking-serializers";
import { TrackingSettingsClient } from "@/components/tracking/TrackingSettingsClient";

export const dynamic = "force-dynamic";

interface TrackingPageProps {
  params: Promise<{ id: string }>;
}

export default async function PageTrackingPage({ params }: TrackingPageProps) {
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
      externalUrl: true,
      viewsCount: true,
      clicksCount: true,
    },
  });

  if (!page) {
    notFound();
  }

  const trackingConfig = await prisma.trackingConfig.findUnique({
    where: { pageId: page.id },
    include: { telegramConnection: true },
  });

  const connectionId = trackingConfig?.telegramConnectionId ?? null;
  const joinWhere = connectionId
    ? { OR: [{ pageId: page.id }, { telegramConnectionId: connectionId }] }
    : { pageId: page.id };

  const [
    recentJoinEvents,
    recentConversionLogs,
    joinRequestsCount,
    confirmedJoinsCount,
    metaEventsSentCount,
  ] = await Promise.all([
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
    prisma.joinEvent.count({ where: joinWhere }),
    prisma.joinEvent.count({
      where: { ...joinWhere, status: { in: ["MATCHED", "APPROVED"] } },
    }),
    prisma.conversionLog.count({
      where: { pageId: page.id, status: "SENT", joinEventId: { not: null } },
    }),
  ]);

  return (
    <TrackingSettingsClient
      page={{
        id: page.id,
        name: page.name,
        slug: page.slug,
        status: page.status,
        externalUrl: page.externalUrl,
        trackingOnly: trackingConfig?.mode === "TRACKING_ONLY",
      }}
      initialFunnel={{
        views: page.viewsCount,
        clicks: page.clicksCount,
        joinRequests: joinRequestsCount,
        confirmedJoins: confirmedJoinsCount,
        metaEventsSent: metaEventsSentCount,
      }}
      initialTrackingConfig={serializeTrackingConfig(trackingConfig)}
      initialConnection={serializeTelegramConnection(
        trackingConfig?.telegramConnection ?? null
      )}
      initialJoinEvents={recentJoinEvents.map(serializeJoinEvent)}
      initialConversionLogs={recentConversionLogs.map(serializeConversionLog)}
    />
  );
}
