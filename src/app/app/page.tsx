import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PagesListClient } from "@/components/dashboard/PagesListClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const pages = await prisma.page.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      externalUrl: true,
      viewsCount: true,
      clicksCount: true,
      joinsCount: true,
      updatedAt: true,
      trackingConfig: { select: { mode: true } },
    },
  });

  const totalViews = pages.reduce((sum, p) => sum + p.viewsCount, 0);
  const totalClicks = pages.reduce((sum, p) => sum + p.clicksCount, 0);
  const totalJoins = pages.reduce((sum, p) => sum + p.joinsCount, 0);
  const publishedCount = pages.filter((p) => p.status === "PUBLISHED").length;

  const serializedPages = pages.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    status: p.status,
    externalUrl: p.externalUrl,
    trackingOnly: p.trackingConfig?.mode === "TRACKING_ONLY",
    viewsCount: p.viewsCount,
    clicksCount: p.clicksCount,
    joinsCount: p.joinsCount,
    updatedAt: p.updatedAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Your Pages</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Create HTML landing pages, publish public URLs, and track clicks vs confirmed Telegram joins.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            href="/app/pages/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition"
          >
            <Plus className="w-4 h-4" />
            Create New Page
          </Link>
          <Link
            href="/app/tracking-only/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 transition"
          >
            <Plus className="w-4 h-4" />
            Create Tracking (External Page)
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Total Pages</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {pages.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {publishedCount} published
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Total Views</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {totalViews.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500">Across all pages</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Telegram Clicks</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {totalClicks.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {totalViews > 0
              ? `${((totalClicks / totalViews) * 100).toFixed(1)}% overall CTR`
              : "0.0% overall CTR"}
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
          <div className="text-xs font-medium text-emerald-700">Confirmed Joins</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">
            {totalJoins.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-emerald-700/80">
            {totalClicks > 0
              ? `${((totalJoins / totalClicks) * 100).toFixed(1)}% click-to-join`
              : "0.0% click-to-join"}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 col-span-2 lg:col-span-1">
          <div className="text-xs font-medium text-slate-500">Plan Usage</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {pages.length} / 3
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {session.user.plan || "FREE"} plan (MVP)
          </div>
        </div>
      </div>

      <PagesListClient pages={serializedPages} />
    </div>
  );
}
