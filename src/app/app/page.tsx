import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  BarChart3,
  Eye,
  Files,
  Plus,
  Send,
  Sparkles,
} from "lucide-react";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getTemplateByKey } from "@/lib/templates";
import { getHtmlFromContent } from "@/types/page";
import { MetricCard, ButtonLink } from "@/components/ui/Primitives";
import { Surface } from "@/components/ui/Primitives";
import { PagesListClient } from "@/components/dashboard/PagesListClient";

export const dynamic = "force-dynamic";

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function safeHex(value: unknown, fallback: string): string {
  return typeof value === "string" && /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value)
    ? value
    : fallback;
}

const loadDashboardPages = (userId: string) =>
  prisma.page.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      mode: true,
      templateKey: true,
      content: true,
      externalUrl: true,
      viewsCount: true,
      clicksCount: true,
      joinsCount: true,
      updatedAt: true,
      trackingConfig: { select: { mode: true } },
    },
  });

export default async function DashboardPage() {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    redirect("/login");
  }

  let pages: Awaited<ReturnType<typeof loadDashboardPages>>;
  try {
    pages = await loadDashboardPages(session.user.id);
  } catch (error) {
    // Surface a clear message instead of an unhandled digest error when the
    // database is unreachable (misconfigured env, outage).
    console.error("Dashboard page list failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return (
      <div className="grid min-h-[60vh] place-items-center px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">
            Database unavailable
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            We could not load your pages right now. This usually means the
            database connection is not configured on this deployment — check{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
              DATABASE_URL
            </code>{" "}
            and open{" "}
            <a
              href="/api/health"
              className="font-medium text-brand underline underline-offset-2"
            >
              /api/health
            </a>{" "}
            for details, then try again.
          </p>
        </div>
      </div>
    );
  }

  const totalViews = pages.reduce((sum, page) => sum + page.viewsCount, 0);
  const totalClicks = pages.reduce((sum, page) => sum + page.clicksCount, 0);
  const totalJoins = pages.reduce((sum, page) => sum + page.joinsCount, 0);
  const publishedCount = pages.filter((page) => page.status === "PUBLISHED").length;
  const plan = session.user.plan || "FREE";
  const overallCtr = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : "0.0";
  const clickToJoin = totalClicks > 0 ? ((totalJoins / totalClicks) * 100).toFixed(1) : "0.0";

  const funnelStages = [
    {
      label: "Page views",
      value: totalViews.toLocaleString(),
      detail: "Across your saved pages",
      icon: Eye,
    },
    {
      label: "Telegram clicks",
      value: totalClicks.toLocaleString(),
      detail: `${overallCtr}% of page views`,
      icon: Send,
    },
    {
      label: "Confirmed joins",
      value: totalJoins.toLocaleString(),
      detail: `${clickToJoin}% of clicks`,
      icon: BarChart3,
    },
  ];

  const serializedPages = pages.map((page) => {
    const content = asRecord(page.content);
    const theme = asRecord(content?.theme);
    const sections = asRecord(content?.sections);
    const hero = asRecord(sections?.hero);
    const benefits = asRecord(sections?.benefits);
    const benefitHighlights = Array.isArray(benefits?.items)
      ? benefits.items
          .map((item) => asText(asRecord(item)?.title))
          .filter((title): title is string => Boolean(title))
          .slice(0, 3)
      : [];
    const template = page.templateKey ? getTemplateByKey(page.templateKey) : undefined;

    return {
      id: page.id,
      name: page.name,
      slug: page.slug,
      status: page.status,
      externalUrl: page.externalUrl,
      trackingOnly: page.trackingConfig?.mode === "TRACKING_ONLY",
      viewsCount: page.viewsCount,
      clicksCount: page.clicksCount,
      joinsCount: page.joinsCount,
      updatedAt: page.updatedAt.toISOString(),
      preview: {
        mode: page.mode,
        templateName: template?.name ?? null,
        badge: asText(hero?.badge),
        headline: asText(hero?.headline),
        subheadline: asText(hero?.subheadline),
        buttonText: asText(hero?.buttonText),
        backgroundColor: safeHex(theme?.backgroundColor, "#ffffff"),
        textColor: safeHex(theme?.textColor, "#191b2b"),
        primaryColor: safeHex(theme?.primaryColor, "#16a34a"),
        benefitHighlights,
        htmlSnippet:
          page.mode === "HTML"
            ? getHtmlFromContent(page.content).replace(/\s+/g, " ").trim().slice(0, 280)
            : null,
      },
    };
  });

  return (
    <div className="space-y-8 sm:space-y-10">
      <section className="flex flex-col gap-5 rounded-panel border border-brand/10 bg-gradient-to-br from-white via-white to-brand-soft/55 p-5 shadow-card sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div className="max-w-2xl">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-brand">
            Your workspace
          </p>
          <h1 className="text-[1.7rem] font-semibold tracking-tight text-foreground sm:text-3xl">
            Your page-to-join funnel
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted sm:text-[15px]">
            Welcome back, {session.user.name?.split(" ")[0] || "there"}. Manage each page and see which clicks become confirmed Telegram joins.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <ButtonLink href="/app/pages/new" className="w-full sm:w-auto">
            <Plus aria-hidden="true" className="size-4" />
            Create a page
          </ButtonLink>
          <ButtonLink
            href="/app/tracking-only/new"
            variant="secondary"
            className="w-full sm:w-auto"
          >
            <Send aria-hidden="true" className="size-4" />
            Track an external page
          </ButtonLink>
        </div>
      </section>

      <section id="analytics" aria-label="Workspace analytics" className="scroll-mt-24">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-foreground">Your conversion funnel</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Page view to Telegram click to confirmed join</p>
          </div>
          <span className="hidden items-center gap-1.5 text-xs font-medium text-muted sm:inline-flex">
            <span className="size-1.5 rounded-full bg-success" />
            Live workspace data
          </span>
        </div>

        <Surface className="overflow-hidden border-brand/10 bg-gradient-to-br from-brand-soft/40 via-white to-white p-1 shadow-card">
          <div className="grid grid-cols-3 divide-x divide-border/80">
            {funnelStages.map(({ label, value, detail, icon: Icon }) => (
              <div key={label} className="min-w-0 px-2.5 py-3.5 sm:px-5 sm:py-5">
                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
                  <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand sm:size-9 sm:rounded-xl">
                    <Icon aria-hidden="true" className="size-3.5 sm:size-[18px]" />
                  </span>
                  <p className="min-w-0 text-[9px] font-semibold leading-4 text-muted sm:text-sm">
                    {label}
                  </p>
                </div>
                <p className="mt-3 truncate text-xl font-semibold tracking-tight text-foreground tabular-nums sm:mt-4 sm:text-3xl">
                  {value}
                </p>
                <p className="mt-1 line-clamp-2 min-h-7 text-[9px] leading-3.5 text-muted-foreground sm:text-xs sm:leading-5">
                  {detail}
                </p>
              </div>
            ))}
          </div>
        </Surface>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <MetricCard
            label="Total pages"
            value={pages.length}
            detail={`${publishedCount} published`}
            icon={<Files className="size-[18px]" />}
            tone="brand"
            className="p-3 sm:p-4"
          />
          <MetricCard
            label="Plan usage"
            value={`${pages.length} / 3`}
            detail={`${plan} plan · current MVP limit`}
            icon={<Sparkles className="size-[18px]" />}
            className="p-3 sm:p-4"
          />
        </div>
      </section>

      <section id="pages" aria-labelledby="pages-heading" className="scroll-mt-24">
        <div className="mb-4 flex flex-col items-start gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
          <div>
            <h2 id="pages-heading" className="text-base font-semibold text-foreground">
              Your pages
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Your saved pages, templates, and tracking projects.
            </p>
          </div>
          <Link
            href="/app/pages/new"
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-control px-2 text-xs font-semibold text-brand transition-colors hover:bg-brand-soft sm:text-sm"
          >
            Browse templates
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <PagesListClient pages={serializedPages} />
      </section>
    </div>
  );
}
