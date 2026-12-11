import { Check } from "lucide-react";

interface MiniLandingPreviewProps {
  badge: string;
  headline: string;
  subheadline: string;
  buttonText: string;
  backgroundColor: string;
  textColor: string;
  primaryColor: string;
  benefitTitles: string[];
  size?: "gallery" | "dashboard" | "showcase";
}

function BrowserChrome() {
  return (
    <div
      aria-hidden="true"
      className="flex h-5 shrink-0 items-center gap-1.5 border-b border-slate-900/5 bg-white/80 px-2.5 sm:h-6"
    >
      <span className="size-1.5 rounded-full bg-[#f5a4a4]" />
      <span className="size-1.5 rounded-full bg-[#f3c978]" />
      <span className="size-1.5 rounded-full bg-[#8bc7ad]" />
      <span className="ml-1.5 h-2 flex-1 rounded-full bg-slate-100 sm:ml-2 sm:h-2.5" />
    </div>
  );
}

const aspectClasses = {
  gallery: "aspect-[2.1] sm:aspect-[1.85]",
  dashboard: "aspect-[1.72]",
  showcase: "aspect-[1.9]",
};

export function MiniLandingPreview({
  badge,
  headline,
  subheadline,
  buttonText,
  backgroundColor,
  textColor,
  primaryColor,
  benefitTitles,
  size = "gallery",
}: MiniLandingPreviewProps) {
  const highlights = benefitTitles.slice(0, 3);

  return (
    <div
      aria-hidden="true"
      className={`relative isolate w-full overflow-hidden bg-gradient-to-br from-[#e9f4ec] via-[#f7faf8] to-[#e6f0e8] p-2.5 sm:p-3 ${aspectClasses[size]}`}
    >
      <div
        aria-hidden="true"
        className="absolute -right-7 -top-8 size-32 rounded-full opacity-15 blur-3xl"
        style={{ backgroundColor: primaryColor }}
      />
      <div className="relative flex h-full flex-col overflow-hidden rounded-xl border border-white/90 bg-white shadow-[0_8px_24px_rgba(18,35,23,0.12)]">
        <BrowserChrome />
        <div
          className="relative min-h-0 flex-1 overflow-hidden"
          style={{ backgroundColor, color: textColor }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.035]"
            style={{
              backgroundImage:
                "linear-gradient(135deg, currentColor 1px, transparent 1px)",
              backgroundSize: "18px 18px",
            }}
          />
          <div
            className={`relative grid h-full min-h-0 ${highlights.length ? "grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]" : "grid-cols-1"} gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-4`}
          >
            <div className="flex min-w-0 flex-col justify-center">
              <span className="max-w-full truncate text-[7px] font-semibold uppercase tracking-[0.12em] opacity-65 sm:text-[9px]">
                {badge}
              </span>
              <h3 className="mt-1 line-clamp-2 text-[10px] font-bold leading-[1.12] tracking-tight sm:mt-1.5 sm:text-base md:text-lg">
                {headline}
              </h3>
              <p className="mt-1 line-clamp-2 text-[7px] leading-relaxed opacity-75 sm:mt-2 sm:text-[10px] md:text-xs">
                {subheadline}
              </p>
              <span
                className="mt-2 inline-flex w-fit max-w-full truncate rounded-md px-2 py-1 text-[7px] font-semibold text-white shadow-sm sm:mt-3 sm:px-3 sm:py-1.5 sm:text-[9px]"
                style={{ backgroundColor: primaryColor }}
              >
                {buttonText}
              </span>
            </div>

            {highlights.length > 0 && (
              <div className="flex min-w-0 flex-col justify-center gap-1 border-l border-current/10 pl-2 sm:gap-1.5 sm:pl-4">
                <p className="mb-0.5 text-[6px] font-semibold uppercase tracking-[0.12em] opacity-55 sm:text-[8px]">
                  Benefits
                </p>
                {highlights.map((title) => (
                  <div
                    key={title}
                    className="flex min-w-0 items-center gap-1 rounded-md border border-current/10 bg-white/55 px-1.5 py-1 sm:gap-1.5 sm:rounded-lg sm:px-2 sm:py-1.5"
                  >
                    <span
                      className="inline-flex size-3.5 shrink-0 items-center justify-center rounded-full text-white sm:size-5"
                      style={{ backgroundColor: primaryColor }}
                    >
                      <Check aria-hidden="true" className="size-2 sm:size-3" strokeWidth={2.5} />
                    </span>
                    <span className="truncate text-[6px] font-semibold sm:text-[8px] md:text-[9px]">
                      {title}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
