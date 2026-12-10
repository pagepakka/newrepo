import { prisma } from "@/lib/db";

export function getUtcDateOnly(date = new Date()): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export async function recordPageView(pageId: string) {
  const today = getUtcDateOnly();

  await prisma.$transaction([
    prisma.page.update({
      where: { id: pageId },
      data: { viewsCount: { increment: 1 } },
    }),
    prisma.dailyStat.upsert({
      where: { pageId_date: { pageId, date: today } },
      update: { views: { increment: 1 } },
      create: { pageId, date: today, views: 1 },
    }),
  ]);
}

export interface RecordClickInput {
  pageId: string;
  trackingConfigId?: string | null;
  clickToken: string;
  visitorId?: string | null;
  targetUrl?: string | null;
  fbclid?: string | null;
  fbp?: string | null;
  fbc?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  referrer?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
}

export async function recordPageClick(input: RecordClickInput) {
  const today = getUtcDateOnly();

  const [createdClick] = await prisma.$transaction([
    prisma.clickEvent.create({
      data: {
        pageId: input.pageId,
        trackingConfigId: input.trackingConfigId ?? null,
        clickToken: input.clickToken,
        visitorId: input.visitorId ?? null,
        targetUrl: input.targetUrl ?? null,
        fbclid: input.fbclid ?? null,
        fbp: input.fbp ?? null,
        fbc: input.fbc ?? null,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
        referrer: input.referrer ?? null,
        utmSource: input.utmSource ?? null,
        utmMedium: input.utmMedium ?? null,
        utmCampaign: input.utmCampaign ?? null,
        status: "CREATED",
      },
    }),
    prisma.page.update({
      where: { id: input.pageId },
      data: { clicksCount: { increment: 1 } },
    }),
    prisma.dailyStat.upsert({
      where: { pageId_date: { pageId: input.pageId, date: today } },
      update: { clicks: { increment: 1 } },
      create: { pageId: input.pageId, date: today, clicks: 1 },
    }),
  ]);

  return createdClick;
}

export async function recordJoinRequestStats(
  pageId: string,
  confirmed: boolean
) {
  const today = getUtcDateOnly();

  if (confirmed) {
    await prisma.$transaction([
      prisma.page.update({
        where: { id: pageId },
        data: { joinsCount: { increment: 1 } },
      }),
      prisma.dailyStat.upsert({
        where: { pageId_date: { pageId, date: today } },
        update: {
          joinRequests: { increment: 1 },
          confirmedJoins: { increment: 1 },
        },
        create: {
          pageId,
          date: today,
          joinRequests: 1,
          confirmedJoins: 1,
        },
      }),
    ]);
  } else {
    await prisma.dailyStat.upsert({
      where: { pageId_date: { pageId, date: today } },
      update: { joinRequests: { increment: 1 } },
      create: { pageId, date: today, joinRequests: 1 },
    });
  }
}
