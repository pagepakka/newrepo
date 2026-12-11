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
    htmlSnippet: string | null;
  };
}

function BrowserChrome() {
  return (
    <div aria-hidden="true" className="flex h-6 items-center gap-1.5 border-b border-border/70 px-2.5">
      <span className="size-1.5 rounded-full bg-[#f5a4a4]" />
      <span className="size-1.5 rounded-full bg-[#f3c978]" />
      <span className="size-1.5 rounded-full bg-[#8bc7ad]" />
      <span className="ml-2 h-2.5 flex-1 rounded-full bg-surface-muted" />
    </div>
  );
}

export function PageThumbnail({
  name,
  externalUrl,
  trackingOnly,
  preview,
}: PageThumbnailProps) {
  return (
    <div
      aria-label={`${name} page preview`}
      role="img"
      className="relative aspect-[1.72] overflow-hidden border-b border-border bg-gradient-to-br from-[#ececff] via-[#f7f7fb] to-[#e6edf7] p-3 sm:p-4"
    >
      <div className="absolute inset-x-7 bottom-1 top-3 overflow-hidden rounded-lg border border-white/80 bg-white shadow-[0_8px_24px_rgba(29,35,72,0.12)] sm:inset-x-10 sm:top-4">
        <BrowserChrome />

        {trackingOnly ? (
          <div className="flex h-[calc(100%-1.5rem)] flex-col items-center justify-center gap-2 bg-surface-muted/50 px-4 text-center">
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <span aria-hidden="true" className="text-lg font-semibold">↗</span>
            </span>
            <p className="text-xs font-semibold text-foreground">External page tracking</p>
            <p className="max-w-full truncate text-[10px] text-muted-foreground">
              {externalUrl || "External destination"}
            </p>
          </div>
        ) : preview.mode === "BLOCKS" ? (
          <div
            className="flex h-[calc(100%-1.5rem)] flex-col items-center justify-center px-4 py-2 text-center sm:px-8"
            style={{ backgroundColor: preview.backgroundColor, color: preview.textColor }}
          >
            <p className="mb-1 max-w-full truncate text-[7px] font-medium opacity-65 sm:text-[9px]">
              {preview.badge || preview.templateName || name}
            </p>
            <p className="line-clamp-2 max-w-sm text-[11px] font-semibold leading-tight sm:text-[15px]">
              {preview.headline || name}
            </p>
            {preview.subheadline && (
              <p className="mt-1 line-clamp-1 max-w-sm text-[7px] leading-relaxed opacity-70 sm:mt-1.5 sm:text-[9px]">
                {preview.subheadline}
              </p>
            )}
            {preview.buttonText && (
              <span
                className="mt-2 max-w-full truncate rounded-md px-2.5 py-1 text-[7px] font-semibold text-white sm:mt-3 sm:px-3 sm:text-[9px]"
                style={{ backgroundColor: preview.primaryColor }}
              >
                {preview.buttonText}
              </span>
            )}
          </div>
        ) : (
          <div className="h-[calc(100%-1.5rem)] overflow-hidden bg-[#171b2a] p-3 sm:p-4">
            <div aria-hidden="true" className="mb-2 flex items-center gap-2">
              <span className="rounded-full bg-brand/20 px-2 py-0.5 text-[8px] font-medium text-[#bcb9ff]">
                Custom HTML
              </span>
              <span className="text-[8px] text-white/45">{name}</span>
            </div>
            <pre className="line-clamp-5 whitespace-pre-wrap break-all font-mono text-[8px] leading-relaxed text-[#d4d9ef] sm:text-[9px]">
              {preview.htmlSnippet || "HTML source is saved for this page."}
            </pre>
          </div>
        )}
      </div>
      {preview.templateName && !trackingOnly && (
        <span className="absolute bottom-2 right-2 rounded-full border border-white/80 bg-white/90 px-2 py-1 text-[10px] font-medium text-muted shadow-sm backdrop-blur sm:bottom-3 sm:right-3">
          {preview.templateName}
        </span>
      )}
    </div>
  );
}
