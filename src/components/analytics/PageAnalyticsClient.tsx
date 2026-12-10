"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";

interface DailyStatRow {
  date: string;
  views: number;
  clicks: number;
}

interface RecentClickRow {
  id: string;
  clickToken: string;
  targetUrl: string | null;
  utmSource: string | null;
  utmCampaign: string | null;
  createdAt: string;
}

interface RecentJoinRow {
  id: string;
  matchedClickToken: string | null;
  telegramUserId: string | null;
  telegramUsername: string | null;
  telegramFirstName: string | null;
  telegramLastName: string | null;
  chatTitle: string | null;
  chatId: string | null;
  status: string;
  inviteLinkName: string | null;
  createdAt: string;
}

interface RecentConversionRow {
  id: string;
  eventName: string;
  eventId: string;
  status: "PENDING" | "SENT" | "FAILED" | "SKIPPED";
  errorMessage: string | null;
  isTest: boolean;
  createdAt: string;
}

interface PageAnalyticsClientProps {
  page: {
    id: string;
    name: string;
    slug: string;
    status: "DRAFT" | "PUBLISHED";
    viewsCount: number;
    clicksCount: number;
  };
  joinRequestsCount: number;
  confirmedJoinsCount: number;
  unmatchedJoinsCount: number;
  duplicateJoinsCount: number;
  metaEventsSentCount: number;
  initialDaily: DailyStatRow[];
  initialRecentClicks: RecentClickRow[];
  initialRecentJoinEvents: RecentJoinRow[];
  initialRecentConversionLogs: RecentConversionRow[];
}

function logBadgeClass(status: RecentConversionRow["status"]): string {
  switch (status) {
    case "SENT":
      return "bg-emerald-100 text-emerald-800";
    case "FAILED":
      return "bg-red-100 text-red-700";
    case "SKIPPED":
      return "bg-amber-100 text-amber-800";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

function joinBadgeClass(status: string): string {
  switch (status) {
    case "APPROVED":
      return "bg-emerald-100 text-emerald-800";
    case "MATCHED":
      return "bg-teal-100 text-teal-800";
    case "UNMATCHED":
      return "bg-amber-100 text-amber-800";
    case "DUPLICATE":
      return "bg-slate-200 text-slate-700";
    case "FAILED":
      return "bg-red-100 text-red-700";
    default:
      return "bg-sky-100 text-sky-800";
  }
}

export function PageAnalyticsClient({
  page,
  joinRequestsCount,
  confirmedJoinsCount,
  unmatchedJoinsCount,
  duplicateJoinsCount,
  metaEventsSentCount,
  initialDaily,
  initialRecentClicks,
  initialRecentJoinEvents,
  initialRecentConversionLogs,
}: PageAnalyticsClientProps) {
  const [days, setDays] = useState<7 | 30>(7);
  const [daily, setDaily] = useState<DailyStatRow[]>(initialDaily);
  const [recentClicks, setRecentClicks] =
    useState<RecentClickRow[]>(initialRecentClicks);
  const [recentJoinEvents, setRecentJoinEvents] = useState<RecentJoinRow[]>(
    initialRecentJoinEvents
  );
  const [recentConversionLogs, setRecentConversionLogs] = useState<
    RecentConversionRow[]
  >(initialRecentConversionLogs);
  const [loading, setLoading] = useState(false);

  const ctr =
    page.viewsCount > 0
      ? ((page.clicksCount / page.viewsCount) * 100).toFixed(1)
      : "0.0";

  const maxViews = Math.max(1, ...daily.map((d) => d.views));

  async function handleRangeChange(nextDays: 7 | 30) {
    setDays(nextDays);
    setLoading(true);
    try {
      const res = await fetch(`/api/analytics/${page.id}?days=${nextDays}`);
      if (res.ok) {
        const data = await res.json();
        setDaily(data.daily || []);
        setRecentClicks(data.recentClicks || []);
        setRecentJoinEvents(data.recentJoinEvents || []);
        setRecentConversionLogs(data.recentConversionLogs || []);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/app"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              {page.name} — Analytics
            </h1>
            <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
              <span className="font-mono">/p/{page.slug}</span>
              {page.status === "PUBLISHED" && (
                <a
                  href={`/p/${page.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-600 hover:underline"
                >
                  Open live page
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/app/pages/${page.id}/tracking`}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Telegram &amp; Meta Setup
          </Link>
          <Link
            href={`/app/pages/${page.id}/edit`}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Edit HTML
          </Link>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => handleRangeChange(7)}
              className={`rounded-md px-3 py-1 text-xs font-semibold cursor-pointer ${
                days === 7
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              7 Days
            </button>
            <button
              type="button"
              onClick={() => handleRangeChange(30)}
              className={`rounded-md px-3 py-1 text-xs font-semibold cursor-pointer ${
                days === 30
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              30 Days
            </button>
          </div>
        </div>
      </div>

      {/* Conversion Funnel */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Conversion Funnel
          </h2>
          <span className="text-xs text-slate-500">Click-through rate: {ctr}%</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="text-xs font-medium text-slate-500">1. Views</div>
            <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {page.viewsCount.toLocaleString()}
            </div>
            <ArrowRight className="hidden lg:block w-4 h-4 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2" />
          </div>

          <div className="relative rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="text-xs font-medium text-slate-500">2. Clicks</div>
            <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {page.clicksCount.toLocaleString()}
            </div>
            <ArrowRight className="hidden lg:block w-4 h-4 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2" />
          </div>

          <div className="relative rounded-xl border border-slate-200 bg-sky-50/60 p-4">
            <div className="text-xs font-medium text-sky-700">
              3. Join Requests
            </div>
            <div className="mt-1 text-2xl font-bold text-sky-700 tabular-nums">
              {joinRequestsCount.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-sky-700/80">
              {unmatchedJoinsCount} unmatched · {duplicateJoinsCount} duplicate
            </div>
            <ArrowRight className="hidden lg:block w-4 h-4 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2" />
          </div>

          <div className="relative rounded-xl border border-slate-200 bg-emerald-50/60 p-4">
            <div className="text-xs font-medium text-emerald-700">
              4. Confirmed Joins
            </div>
            <div className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
              {confirmedJoinsCount.toLocaleString()}
            </div>
            <ArrowRight className="hidden lg:block w-4 h-4 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2" />
          </div>

          <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-4 col-span-2 lg:col-span-1">
            <div className="text-xs font-medium text-violet-700">
              5. Meta Events Sent
            </div>
            <div className="mt-1 text-2xl font-bold text-violet-700 tabular-nums">
              {metaEventsSentCount.toLocaleString()}
            </div>
          </div>
        </div>
      </section>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Daily Views &amp; Clicks (Last {days} Days)
          </h2>
          {loading && (
            <span className="text-xs text-slate-500">Refreshing...</span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-3 px-5">Date</th>
                <th className="py-3 px-5 text-right">Views</th>
                <th className="py-3 px-5 text-right">Clicks</th>
                <th className="py-3 px-5 w-48 hidden sm:table-cell">Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {daily.map((row) => (
                <tr key={row.date} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-5 font-mono text-xs text-slate-700">
                    {row.date}
                  </td>
                  <td className="py-2.5 px-5 text-right font-medium tabular-nums">
                    {row.views}
                  </td>
                  <td className="py-2.5 px-5 text-right font-medium text-emerald-700 tabular-nums">
                    {row.clicks}
                  </td>
                  <td className="py-2.5 px-5 hidden sm:table-cell">
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{
                          width: `${Math.round((row.views / maxViews) * 100)}%`,
                        }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Meta CAPI Delivery Logs */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Meta CAPI Event Delivery Logs
          </h2>
        </div>

        {recentConversionLogs.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 text-center">
            No Meta CAPI events logged yet. Configure Pixel ID &amp; Token in{" "}
            <Link
              href={`/app/pages/${page.id}/tracking`}
              className="text-emerald-600 font-medium hover:underline"
            >
              Telegram &amp; Meta Setup
            </Link>
            .
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-3 px-5">Time</th>
                  <th className="py-3 px-5">Event</th>
                  <th className="py-3 px-5">Type</th>
                  <th className="py-3 px-5">Event ID</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5">Notes / Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {recentConversionLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 px-5 text-xs text-slate-600 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 px-5 text-xs font-semibold text-slate-900">
                      {log.eventName}
                    </td>
                    <td className="py-2.5 px-5 text-xs">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 font-medium ${
                          log.isTest
                            ? "bg-violet-100 text-violet-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {log.isTest ? "Test" : "Live Join"}
                      </span>
                    </td>
                    <td className="py-2.5 px-5 text-xs font-mono text-slate-600">
                      {log.eventId.slice(0, 18)}...
                    </td>
                    <td className="py-2.5 px-5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${logBadgeClass(
                          log.status
                        )}`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-5 text-xs text-slate-600 max-w-xs truncate">
                      {log.errorMessage || "Delivered"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Recent Telegram Join Requests
          </h2>
        </div>

        {recentJoinEvents.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 text-center">
            No join requests captured yet. Configure your bot in{" "}
            <Link
              href={`/app/pages/${page.id}/tracking`}
              className="text-emerald-600 font-medium hover:underline"
            >
              Telegram &amp; Meta Setup
            </Link>
            .
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-3 px-5">Time</th>
                  <th className="py-3 px-5">Telegram User</th>
                  <th className="py-3 px-5">Chat</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5">Matched Click</th>
                  <th className="py-3 px-5">Invite Link Name</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {recentJoinEvents.map((ev) => {
                  const displayName = [ev.telegramFirstName, ev.telegramLastName]
                    .filter(Boolean)
                    .join(" ");
                  return (
                    <tr key={ev.id}>
                      <td className="py-2.5 px-5 text-xs text-slate-600 whitespace-nowrap">
                        {new Date(ev.createdAt).toLocaleString("en-IN")}
                      </td>
                      <td className="py-2.5 px-5 text-xs text-slate-800">
                        <div className="font-medium">
                          {displayName || "Telegram User"}
                        </div>
                        <div className="text-slate-500 font-mono">
                          {ev.telegramUsername ? `@${ev.telegramUsername} · ` : ""}
                          ID: {ev.telegramUserId || "—"}
                        </div>
                      </td>
                      <td className="py-2.5 px-5 text-xs text-slate-700">
                        {ev.chatTitle || ev.chatId || "—"}
                      </td>
                      <td className="py-2.5 px-5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${joinBadgeClass(
                            ev.status
                          )}`}
                        >
                          {ev.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-5 text-xs font-mono text-slate-600">
                        {ev.matchedClickToken
                          ? `${ev.matchedClickToken.slice(0, 11)}...`
                          : "—"}
                      </td>
                      <td className="py-2.5 px-5 text-xs font-mono text-slate-600">
                        {ev.inviteLinkName || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Recent Click Events
          </h2>
        </div>

        {recentClicks.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 text-center">
            No Telegram clicks recorded yet for this page.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-3 px-5">Time</th>
                  <th className="py-3 px-5">Target Link</th>
                  <th className="py-3 px-5">UTM Source</th>
                  <th className="py-3 px-5">Click Token</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {recentClicks.map((click) => (
                  <tr key={click.id}>
                    <td className="py-2.5 px-5 text-xs text-slate-600 whitespace-nowrap">
                      {new Date(click.createdAt).toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 px-5 text-xs font-mono text-slate-700 max-w-xs truncate">
                      {click.targetUrl || "—"}
                    </td>
                    <td className="py-2.5 px-5 text-xs text-slate-600">
                      {click.utmSource || "—"}
                    </td>
                    <td className="py-2.5 px-5 text-xs font-mono text-slate-500">
                      {click.clickToken.slice(0, 10)}...
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
