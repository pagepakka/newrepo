import {
  ArrowRight,
  BarChart3,
  Check,
  LayoutDashboard,
  Send,
} from "lucide-react";
import { MiniLandingPreview } from "@/components/editor/MiniLandingPreview";
import { listTemplates } from "@/lib/templates";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Pages", icon: Send },
  { label: "Analytics", icon: BarChart3 },
];

export function ProductShowcase() {
  const template = listTemplates()[0];
  const { hero, benefits } = template.content.sections;
  const { theme } = template.content;

  return (
    <div
      role="img"
      aria-label={`PagePakka editor preview showing the ${template.name} template and its page view to confirmed join journey.`}
      className="relative mx-auto w-full max-w-[700px]"
    >
      <div
        aria-hidden="true"
        className="absolute -inset-3 rounded-[28px] bg-gradient-to-br from-brand/15 via-white/20 to-brand-soft blur-xl"
      />
      <div className="relative overflow-hidden rounded-[22px] border border-white/90 bg-white p-1.5 shadow-[0_28px_80px_rgba(20,42,27,0.18)] sm:rounded-[26px] sm:p-2">
        <div className="overflow-hidden rounded-[17px] border border-border bg-surface sm:rounded-[20px]">
          <div className="flex h-10 items-center justify-between border-b border-border bg-white px-3 sm:h-12 sm:px-4">
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand sm:size-7">
                <span aria-hidden="true" className="text-sm font-bold">P</span>
              </span>
              <span className="truncate text-[10px] font-semibold text-foreground sm:text-xs">
                PagePakka studio
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1 rounded-lg bg-surface-muted p-1 text-[8px] font-medium text-muted-foreground sm:gap-1.5 sm:text-[10px]">
              <span className="rounded-md bg-white px-2 py-1 text-foreground shadow-sm">Edit</span>
              <span className="px-1.5 py-1">Preview</span>
            </div>
            <span className="hidden items-center gap-1 rounded-full bg-success-soft px-2 py-1 text-[9px] font-semibold text-success sm:inline-flex">
              <Check aria-hidden="true" className="size-3" />
              Ready to publish
            </span>
          </div>

          <div className="grid grid-cols-[48px_minmax(0,1fr)] sm:grid-cols-[116px_minmax(0,1fr)]">
            <aside aria-hidden="true" className="border-r border-border bg-[#fbfcfb] px-1.5 py-3 sm:px-2.5 sm:py-4">
              <p className="mb-2 hidden px-2 text-[8px] font-semibold uppercase tracking-[0.14em] text-muted-foreground sm:block">
                Workspace
              </p>
              <div className="space-y-1">
                {navigation.map(({ label, icon: Icon }, index) => (
                  <div
                    key={label}
                    className={`flex h-8 items-center justify-center gap-2 rounded-lg px-2 sm:justify-start ${
                      index === 1 ? "bg-brand-soft text-brand" : "text-muted-foreground"
                    }`}
                  >
                    <Icon aria-hidden="true" className="size-3.5 shrink-0" />
                    <span className="hidden truncate text-[9px] font-medium sm:block">{label}</span>
                  </div>
                ))}
              </div>
            </aside>

            <div className="min-w-0 bg-[#f8faf8] p-2.5 sm:p-4">
              <div className="mb-2 flex min-w-0 items-center justify-between gap-2 sm:mb-3">
                <div className="min-w-0">
                  <p className="text-[7px] font-semibold uppercase tracking-[0.12em] text-brand sm:text-[9px]">
                    Template preview
                  </p>
                  <p className="truncate text-[10px] font-semibold text-foreground sm:text-sm">
                    {template.name}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-border bg-white px-2 py-1 text-[7px] font-semibold text-muted sm:text-[9px]">
                  {template.category}
                </span>
              </div>

              <MiniLandingPreview
                badge={hero.badge}
                headline={hero.headline}
                subheadline={hero.subheadline}
                buttonText={hero.buttonText}
                backgroundColor={theme.backgroundColor}
                textColor={theme.textColor}
                primaryColor={theme.primaryColor}
                benefitTitles={benefits.items.map((item) => item.title)}
                size="showcase"
              />

              <div className="mt-2 flex items-center justify-center gap-1.5 overflow-hidden rounded-lg border border-border bg-white px-2 py-2 text-[7px] font-medium text-muted sm:mt-3 sm:gap-2 sm:px-3 sm:text-[9px]">
                <span className="shrink-0">Page view</span>
                <ArrowRight aria-hidden="true" className="size-3 shrink-0 text-brand" />
                <span className="shrink-0">Telegram click</span>
                <ArrowRight aria-hidden="true" className="size-3 shrink-0 text-brand" />
                <span className="shrink-0">Confirmed join</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <span aria-hidden="true" className="absolute -bottom-3 right-4 hidden items-center gap-1.5 rounded-full border border-brand/15 bg-white px-3 py-2 text-[10px] font-semibold text-brand shadow-card sm:inline-flex">
        <Check className="size-3.5" />
        Built for the full funnel
      </span>
    </div>
  );
}
