"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Files,
  Plus,
  Send,
  Trash2,
} from "lucide-react";

export interface DashboardPageItem {
  id: string;
  name: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED";
  externalUrl: string | null;
  trackingOnly: boolean;
  viewsCount: number;
  clicksCount: number;
  joinsCount: number;
  updatedAt: string;
}

interface PagesListClientProps {
  pages: DashboardPageItem[];
}

export function PagesListClient({ pages }: PagesListClientProps) {
  const router = useRouter();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeletePage, setConfirmDeletePage] =
    useState<DashboardPageItem | null>(null);
  const [error, setError] = useState("");

  async function handleCopyLink(page: DashboardPageItem) {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const url = page.trackingOnly && page.externalUrl
      ? page.externalUrl
      : `${origin}/p/${page.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(page.id);
      setTimeout(() => setCopiedId((prev) => (prev === page.id ? null : prev)), 2000);
    } catch {
      setError(`Copy this URL: ${url}`);
    }
  }

  async function handleDuplicate(page: DashboardPageItem) {
    setError("");
    setBusyId(page.id);
    try {
      const res = await fetch(`/api/pages/${page.id}/duplicate`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error || "Could not duplicate page.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not duplicate page.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteConfirmed() {
    if (!confirmDeletePage) return;
    setError("");
    setBusyId(confirmDeletePage.id);
    try {
      const res = await fetch(`/api/pages/${confirmDeletePage.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || "Could not delete page.");
        return;
      }
      if (data?.warning) {
        setError(data.warning);
      }
      setConfirmDeletePage(null);
      router.refresh();
    } catch {
      setError("Could not delete page.");
    } finally {
      setBusyId(null);
    }
  }

  if (pages.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <h2 className="text-lg font-semibold text-slate-900">
          No landing pages yet
        </h2>
        <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
          Paste your HTML landing page, set a clean public slug, and start
          tracking visitor views and Telegram clicks.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/app/pages/new"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            <Plus className="w-4 h-4" />
            Create Your First Page
          </Link>
          <Link
            href="/app/tracking-only/new"
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50"
          >
            <Plus className="w-4 h-4" />
            Create Tracking (External Page)
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-3.5 px-4">Page</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Views</th>
                <th className="py-3.5 px-4 text-right">Clicks</th>
                <th className="py-3.5 px-4 text-right">Joins</th>
                <th className="py-3.5 px-4 text-right">CTR</th>
                <th className="py-3.5 px-4 hidden md:table-cell">Updated</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {pages.map((page) => {
                const ctr =
                  page.viewsCount > 0
                    ? `${((page.clicksCount / page.viewsCount) * 100).toFixed(1)}%`
                    : "0.0%";
                const isBusy = busyId === page.id;

                return (
                  <tr key={page.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">
                        {page.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                        {page.trackingOnly && page.externalUrl ? (
                          <span className="max-w-[260px] truncate font-mono">{page.externalUrl}</span>
                        ) : (
                          <span className="font-mono">/p/{page.slug}</span>
                        )}
                        {page.status === "PUBLISHED" && !page.trackingOnly && (
                          <a
                            href={`/p/${page.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-emerald-600 hover:underline"
                          >
                            Open
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {page.trackingOnly && page.externalUrl && (
                          <a
                            href={page.externalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-emerald-600 hover:underline"
                          >
                            Open
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          page.status === "PUBLISHED"
                            ? page.trackingOnly
                              ? "bg-sky-100 text-sky-800"
                              : "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {page.trackingOnly
                          ? "Tracking only"
                          : page.status === "PUBLISHED"
                            ? "Published"
                            : "Draft"}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right font-medium text-slate-800 tabular-nums">
                      {page.viewsCount.toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4 text-right font-medium text-slate-800 tabular-nums">
                      {page.clicksCount.toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4 text-right font-semibold text-emerald-700 tabular-nums">
                      {page.joinsCount.toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4 text-right text-slate-600 tabular-nums">
                      {ctr}
                    </td>

                    <td className="py-3.5 px-4 hidden md:table-cell text-xs text-slate-500 whitespace-nowrap">
                      {new Date(page.updatedAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyLink(page)}
                          title="Copy public link"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                        >
                          {copiedId === page.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="hidden lg:inline text-emerald-700">
                                Copied
                              </span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span className="hidden lg:inline">Copy</span>
                            </>
                          )}
                        </button>

                        {!page.trackingOnly && (
                          <Link
                            href={`/app/pages/${page.id}/edit`}
                            title="Edit page"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span className="hidden lg:inline">Edit</span>
                          </Link>
                        )}

                        <Link
                          href={`/app/pages/${page.id}/tracking`}
                          title="Telegram tracking setup"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span className="hidden lg:inline">Tracking</span>
                        </Link>

                        <Link
                          href={`/app/pages/${page.id}/analytics`}
                          title="View analytics"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
                        >
                          <BarChart3 className="w-3.5 h-3.5" />
                          <span className="hidden lg:inline">Stats</span>
                        </Link>

                        {!page.trackingOnly && <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDuplicate(page)}
                          title="Duplicate page"
                          className="inline-flex items-center rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-50 transition cursor-pointer"
                        >
                          <Files className="w-3.5 h-3.5" />
                        </button>}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeletePage(page)}
                          title="Delete page"
                          className="inline-flex items-center rounded-lg border border-slate-200 p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {confirmDeletePage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900">Delete page?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-900">
                {confirmDeletePage.name}
              </span>
              ? Its public link{" "}
              <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">
                /p/{confirmDeletePage.slug}
              </code>{" "}
              will be deleted along with its click, join, and Meta conversion history.
              A Telegram connection shared with another page will remain active.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={busyId === confirmDeletePage.id}
                onClick={() => setConfirmDeletePage(null)}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === confirmDeletePage.id}
                onClick={handleDeleteConfirmed}
                className="rounded-lg bg-red-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {busyId === confirmDeletePage.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
