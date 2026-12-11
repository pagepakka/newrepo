"use client";

import { useState } from "react";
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
import { Button, ButtonLink, StatusBadge, Surface } from "@/components/ui/Primitives";
import { PageThumbnail } from "@/components/dashboard/PageThumbnail";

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
  preview: {
    mode: "HTML" | "BLOCKS";
    templateName: string | null;
    badge: string | null;
    headline: string | null;
    subheadline: string | null;
    buttonText: string | null;
    backgroundColor: string;
    textColor: string;
    primaryColor: string;
    benefitHighlights: string[];
    htmlSnippet: string | null;
  };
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
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = page.trackingOnly && page.externalUrl
      ? page.externalUrl
      : `${origin}/p/${page.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(page.id);
      setTimeout(() => setCopiedId((previous) => (previous === page.id ? null : previous)), 2000);
    } catch {
      setError(`Copy this URL: ${url}`);
    }
  }

  async function handleDuplicate(page: DashboardPageItem) {
    setError("");
    setBusyId(page.id);
    try {
      const response = await fetch(`/api/pages/${page.id}/duplicate`, {
        method: "POST",
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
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
      const response = await fetch(`/api/pages/${confirmDeletePage.id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.error || "Could not delete page.");
        return;
      }
      if (data?.warning) setError(data.warning);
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
      <Surface className="border-dashed p-8 text-center sm:p-12">
        <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Files aria-hidden="true" className="size-5" />
        </span>
        <h3 className="mt-4 text-lg font-semibold tracking-tight text-foreground">
          Your first page starts here
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
          Choose a template or add an existing HTML page. Your saved pages and their real tracking data will appear here.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <ButtonLink href="/app/pages/new">
            <Plus aria-hidden="true" className="size-4" />
            Create a page
          </ButtonLink>
          <ButtonLink href="/app/tracking-only/new" variant="secondary">
            <Send aria-hidden="true" className="size-4" />
            Track an external page
          </ButtonLink>
        </div>
      </Surface>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-card border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {pages.map((page) => {
          const ctr = page.viewsCount > 0
            ? `${((page.clicksCount / page.viewsCount) * 100).toFixed(1)}%`
            : "0.0%";
          const isBusy = busyId === page.id;
          const destination = page.trackingOnly
            ? page.externalUrl
            : `/p/${page.slug}`;

          return (
            <Surface
              key={page.id}
              className="group min-w-0 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/20 hover:shadow-raised motion-reduce:transform-none motion-reduce:transition-none"
            >
              <PageThumbnail
                name={page.name}
                externalUrl={page.externalUrl}
                trackingOnly={page.trackingOnly}
                preview={page.preview}
              />

              <div className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-foreground sm:text-base">
                      {page.name}
                    </h3>
                    <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span className="max-w-full truncate font-mono">
                        {page.trackingOnly && page.externalUrl
                          ? page.externalUrl
                          : `/p/${page.slug}`}
                      </span>
                      {destination && (page.status === "PUBLISHED" || page.trackingOnly) && (
                        <a
                          href={destination}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 font-medium text-brand hover:underline"
                        >
                          Open
                          <ExternalLink aria-hidden="true" className="size-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  <StatusBadge
                    tone={page.trackingOnly
                      ? "tracking"
                      : page.status === "PUBLISHED"
                        ? "published"
                        : "draft"}
                  >
                    {page.trackingOnly
                      ? "Tracking only"
                      : page.status === "PUBLISHED"
                        ? "Published"
                        : "Draft"}
                  </StatusBadge>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-lg bg-surface-muted/75 px-3 py-2">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Views</p>
                    <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                      {page.viewsCount.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-lg bg-surface-muted/75 px-3 py-2">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Clicks</p>
                    <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                      {page.clicksCount.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-lg bg-surface-muted/75 px-3 py-2">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Joins</p>
                    <p className="mt-1 text-sm font-semibold tabular-nums text-success">
                      {page.joinsCount.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-lg bg-surface-muted/75 px-3 py-2">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">CTR</p>
                    <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">{ctr}</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
                  <p className="truncate text-[11px] text-muted-foreground">
                    Updated {new Date(page.updatedAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleCopyLink(page)}
                      aria-label={copiedId === page.id ? "Link copied" : "Copy page link"}
                      title={copiedId === page.id ? "Link copied" : "Copy page link"}
                      className="min-h-10 px-2.5 sm:min-h-9"
                    >
                      {copiedId === page.id ? (
                        <Check aria-hidden="true" className="size-3.5 text-success" />
                      ) : (
                        <Copy aria-hidden="true" className="size-3.5" />
                      )}
                      <span className="hidden sm:inline">
                        {copiedId === page.id ? "Copied" : "Copy"}
                      </span>
                    </Button>
                    {!page.trackingOnly && (
                      <ButtonLink
                        href={`/app/pages/${page.id}/edit`}
                        size="sm"
                        className="min-h-10 px-2.5 sm:min-h-9"
                        aria-label={`Edit ${page.name}`}
                      >
                        <Edit3 aria-hidden="true" className="size-3.5" />
                        <span className="hidden sm:inline">Edit</span>
                      </ButtonLink>
                    )}
                    <ButtonLink
                      href={`/app/pages/${page.id}/analytics`}
                      variant="quiet"
                      size="sm"
                      className="min-h-10 w-10 px-0 sm:min-h-9 sm:w-auto sm:px-2"
                      aria-label={`View analytics for ${page.name}`}
                      title="Analytics"
                    >
                      <BarChart3 aria-hidden="true" className="size-4" />
                    </ButtonLink>
                    <ButtonLink
                      href={`/app/pages/${page.id}/tracking`}
                      variant="quiet"
                      size="sm"
                      className="min-h-10 w-10 px-0 sm:min-h-9 sm:w-auto sm:px-2"
                      aria-label={`Manage tracking for ${page.name}`}
                      title="Tracking"
                    >
                      <Send aria-hidden="true" className="size-4" />
                    </ButtonLink>
                    {!page.trackingOnly && (
                      <Button
                        variant="quiet"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleDuplicate(page)}
                        aria-label={`Duplicate ${page.name}`}
                        title="Duplicate page"
                        className="min-h-10 w-10 px-0 sm:min-h-9 sm:w-auto sm:px-2"
                      >
                        <Files aria-hidden="true" className="size-4" />
                      </Button>
                    )}
                    <Button
                      variant="quiet"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => setConfirmDeletePage(page)}
                      aria-label={`Delete ${page.name}`}
                      title="Delete page"
                      className="min-h-10 w-10 px-0 text-danger hover:bg-danger-soft hover:text-danger sm:min-h-9 sm:w-auto sm:px-2"
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </Surface>
          );
        })}
      </div>

      {confirmDeletePage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-page-title"
            aria-describedby="delete-page-description"
            className="w-full max-w-md rounded-panel border border-border bg-surface p-6 shadow-raised"
          >
            <h3 id="delete-page-title" className="text-lg font-semibold text-foreground">
              Delete page?
            </h3>
            <p id="delete-page-description" className="mt-2 text-sm leading-6 text-muted">
              Are you sure you want to delete <span className="font-semibold text-foreground">{confirmDeletePage.name}</span>?
              Its public link and click, join, and Meta conversion history will be deleted. A Telegram connection shared with another page will remain active.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button
                variant="secondary"
                disabled={busyId === confirmDeletePage.id}
                onClick={() => setConfirmDeletePage(null)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                disabled={busyId === confirmDeletePage.id}
                onClick={handleDeleteConfirmed}
              >
                {busyId === confirmDeletePage.id ? "Deleting…" : "Delete page"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
