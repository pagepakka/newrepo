import { ArrowRight, ExternalLink } from "lucide-react";
import { MiniLandingPreview } from "@/components/editor/MiniLandingPreview";

interface PageThumbnailProps {
  name: string;
  externalUrl: string | null;
  trackingOnly: boolean;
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

function BrowserChrome() {
  return (
    <div aria-hidden="true" className="flex h-6 items-center gap-1.5 border-b border-white/10 px-2.5">
      <span className="size-1.5 rounded-full bg-[#f5a4a4]" />
      <span className="size-1.5 rounded-full bg-[#f3c978]" />
      <span className="size-1.5 rounded-full bg-[#8bc7ad]" />
      <span className="ml-2 h-2.5 flex-1 rounded-full bg-white/10" />
    </div>
  );
}

export function PageThumbnail({ name, externalUrl, trackingOnly, preview }: PageThumbnailProps) {
  if (trackingOnly) {
    return (
      <div
        aria-label={`${name} tracking setup preview`}
        role="img"
        className="relative flex aspect-[1.72] flex-col justify-between overflow-hidden border-b border-border bg-gradient-to-br from-brand-soft via-white to-[#f0f4f1] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex size-9 items-center justify-center rounded-xl bg-white text-brand shadow-card">
            <ExternalLink aria-hidden="true" className="size-4" />
          </span>
          <span className="rounded-full border border-brand/15 bg-white/85 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-brand sm:text-[10px]">
            External page
          </span>
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
            Tracking is connected to your page
          </p>
          <p className="mt-1 max-w-full truncate text-[10px] text-muted-foreground sm:text-xs">
            {externalUrl || "External destination"}
          </p>
          <div className="mt-3 flex items-center gap-2 text-[9px] font-medium text-muted sm:text-[10px]">
            <span>Page view</span>
            <ArrowRight aria-hidden="true" className="size-3 text-brand" />
            <span>Telegram click</span>
            <ArrowRight aria-hidden="true" className="size-3 text-brand" />
            <span>Join request</span>
          </div>
        </div>
      </div>
    );
  }

  if (preview.mode === "BLOCKS") {
    return (
      <div className="relative">
        <MiniLandingPreview
          badge={preview.badge || preview.templateName || name}
          headline={preview.headline || name}
          subheadline={preview.subheadline || ""}
          buttonText={preview.buttonText || ""}
          backgroundColor={preview.backgroundColor}
          textColor={preview.textColor}
          primaryColor={preview.primaryColor}
          benefitTitles={preview.benefitHighlights}
          size="dashboard"
        />
        {preview.templateName && (
          <span className="absolute bottom-2 right-3 max-w-[52%] truncate rounded-full border border-white/80 bg-white/90 px-2 py-1 text-[9px] font-medium text-muted shadow-sm backdrop-blur sm:bottom-3 sm:right-4 sm:text-[10px]">
            {preview.templateName}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      aria-label={`${name} custom HTML source preview`}
      role="img"
      className="relative aspect-[1.72] overflow-hidden border-b border-border bg-[#17221b]"
    >
      <BrowserChrome />
      <div className="overflow-hidden p-3 sm:p-4">
        <div aria-hidden="true" className="mb-2 flex items-center gap-2">
          <span className="rounded-full bg-brand/20 px-2 py-0.5 text-[8px] font-medium text-[#a7efba]">
            Custom HTML
          </span>
          <span className="truncate text-[8px] text-white/55">{name}</span>
        </div>
        <pre className="line-clamp-6 whitespace-pre-wrap break-all font-mono text-[8px] leading-relaxed text-[#d9e6dc] sm:text-[9px]">
          {preview.htmlSnippet || "HTML source is saved for this page."}
        </pre>
      </div>
    </div>
  );
}
