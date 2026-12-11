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

  const totalViews = pages.reduce((sum, page) => sum + page.viewsCount, 0);
  const totalClicks = pages.reduce((sum, page) => sum + page.clicksCount, 0);
  const totalJoins = pages.reduce((sum, page) => sum + page.joinsCount, 0);
  const publishedCount = pages.filter((page) => page.status === "PUBLISHED").length;
  const plan = session.user.plan || "FREE";

  const serializedPages = pages.map((page) => {
    const content = asRecord(page.content);
    const theme = asRecord(content?.theme);
    const sections = asRecord(content?.sections);
    const hero = asRecord(sections?.hero);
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
        primaryColor: safeHex(theme?.primaryColor, "#514bd6"),
        htmlSnippet:
          page.mode === "HTML"
            ? getHtmlFromContent(page.content).replace(/\s+/g, " ").trim().slice(0, 280)
            : null,
      },
    };
  });

  return (
    <div className="space-y-8 sm:space-y-10">
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-brand">
            Your workspace
          </p>
          <h1 className="text-[1.75rem] font-semibold tracking-tight text-foreground sm:text-3xl">
            Welcome back, {session.user.name?.split(" ")[0] || "there"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted sm:text-[15px]">
            Manage your landing pages and see how visitors become Telegram joins.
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
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-foreground">At a glance</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">All-time totals across your pages</p>
          </div>
          <span className="hidden items-center gap-1.5 text-xs font-medium text-muted sm:inline-flex">
            <span className="size-1.5 rounded-full bg-success" />
            Live workspace data
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <MetricCard
            label="Total pages"
            value={pages.length}
            detail={`${publishedCount} published`}
            icon={<Files className="size-[18px]" />}
            tone="brand"
          />
          <MetricCard
            label="Page views"
            value={totalViews.toLocaleString()}
            detail="Across all pages"
            icon={<Eye className="size-[18px]" />}
          />
          <MetricCard
            label="Telegram clicks"
            value={totalClicks.toLocaleString()}
            detail={`${totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : "0.0"}% overall CTR`}
            icon={<Send className="size-[18px]" />}
          />
          <MetricCard
            label="Confirmed joins"
            value={totalJoins.toLocaleString()}
            detail={`${totalClicks > 0 ? ((totalJoins / totalClicks) * 100).toFixed(1) : "0.0"}% click-to-join`}
            icon={<BarChart3 className="size-[18px]" />}
            tone="success"
          />
          <MetricCard
            label="Plan usage"
            value={`${pages.length} / 3`}
            detail={`${plan} plan · current MVP limit`}
            icon={<Sparkles className="size-[18px]" />}
          />
        </div>
      </section>

      <section id="pages" aria-labelledby="pages-heading" className="scroll-mt-24">
        <div className="mb-4 flex items-end justify-between gap-3">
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
            className="inline-flex min-h-9 items-center gap-1.5 rounded-control px-2 text-sm font-semibold text-brand transition-colors hover:bg-brand-soft"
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
