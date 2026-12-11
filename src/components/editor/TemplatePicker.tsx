"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Code2, Plus } from "lucide-react";
import { listTemplates } from "@/lib/templates";
import { Button, Surface } from "@/components/ui/Primitives";
import { MiniLandingPreview } from "@/components/editor/MiniLandingPreview";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function TemplatePicker() {
  const router = useRouter();
  const templates = listTemplates();
  const [selected, setSelected] = useState(templates[0]?.key || "");
  const [name, setName] = useState("My Landing Page");
  const [slug, setSlug] = useState("my-landing-page");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function createFromTemplate() {
    setLoading(true);
    setError("");
    try {
      const template = templates.find((item) => item.key === selected);
      if (!template) throw new Error("Select a template");
      const response = await fetch("/api/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug,
          mode: "BLOCKS",
          templateKey: template.key,
          content: template.content,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to create page");
      router.push(`/app/pages/${data.page?.id || data.id}/edit`);
    } catch (error: unknown) {
      setError(errorMessage(error, "Error creating page."));
    } finally {
      setLoading(false);
    }
  }

  async function createHtmlPage() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug,
          mode: "HTML",
          content: {
            mode: "html",
            html: "<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>My Page</title></head><body style='font-family:Arial,sans-serif;padding:40px;text-align:center'><h1>Your Landing Page</h1><p>Edit this HTML in Advanced mode.</p><a href='https://t.me/yourchannel' style='display:inline-block;background:#16a34a;color:#fff;padding:14px 22px;border-radius:10px;text-decoration:none;font-weight:700'>Join Telegram</a></body></html>",
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to create page");
      router.push(`/app/pages/${data.page?.id || data.id}/edit`);
    } catch (error: unknown) {
      setError(errorMessage(error, "Error creating page."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <Surface className="p-5 sm:p-6">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">Page setup</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-foreground">Name your page</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-foreground">Page name</span>
            <input
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setSlug(slugify(event.target.value));
              }}
              className="min-h-11 w-full rounded-control border border-border bg-surface px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-foreground">Page URL</span>
            <div className="flex min-h-11 items-center overflow-hidden rounded-control border border-border bg-surface focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
              <span className="border-r border-border bg-surface-muted px-3 py-3 font-mono text-xs text-muted">/p/</span>
              <input
                value={slug}
                onChange={(event) => setSlug(slugify(event.target.value))}
                className="min-w-0 flex-1 bg-transparent px-3 text-sm text-foreground outline-none"
              />
            </div>
          </label>
        </div>
      </Surface>

      <section id="templates" aria-labelledby="template-heading" className="scroll-mt-24">
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">Choose a starting point</p>
          <h2 id="template-heading" className="mt-1 text-xl font-semibold tracking-tight text-foreground">
            Start with a template
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Pick a ready-made page and edit its real content in the page editor.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 2xl:grid-cols-3">
          {templates.map((template) => {
            const isSelected = selected === template.key;
            const hero = template.content.sections.hero;
            const theme = template.content.theme;

            return (
              <button
                key={template.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelected(template.key)}
                className={`group overflow-hidden rounded-panel border bg-surface text-left shadow-card transition-all duration-150 hover:-translate-y-0.5 hover:shadow-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transform-none motion-reduce:transition-none ${
                  isSelected ? "border-brand ring-2 ring-brand/20" : "border-border"
                }`}
              >
                <div className="relative">
                  <MiniLandingPreview
                    badge={hero.badge}
                    headline={hero.headline}
                    subheadline={hero.subheadline}
                    buttonText={hero.buttonText}
                    backgroundColor={theme.backgroundColor}
                    textColor={theme.textColor}
                    primaryColor={theme.primaryColor}
                    benefitTitles={template.content.sections.benefits.items.map((item) => item.title)}
                    size="gallery"
                  />
                  {isSelected && (
                    <span className="absolute right-4 top-4 inline-flex size-6 items-center justify-center rounded-full bg-brand text-white shadow-sm ring-2 ring-white/90">
                      <Check aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
                    </span>
                  )}
                </div>

                <div className="flex items-start justify-between gap-2.5 p-3 sm:gap-3 sm:p-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-base sm:text-lg" aria-hidden="true">{template.emoji}</span>
                      <h3 className="truncate text-[13px] font-semibold text-foreground sm:text-sm">{template.name}</h3>
                    </div>
                    <p className="mt-1 line-clamp-1 text-[11px] leading-4 text-muted sm:mt-1.5 sm:line-clamp-2 sm:text-xs sm:leading-5">{template.description}</p>
                  </div>
                  <span className={`mt-0.5 shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold sm:px-2.5 sm:text-[10px] ${isSelected ? "bg-brand-soft text-brand" : "bg-surface-muted text-muted"}`}>
                    {template.category}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-card border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">You can change page content and tracking after creation.</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button disabled={loading} onClick={createHtmlPage} variant="secondary">
            <Code2 aria-hidden="true" className="size-4" />
            Use advanced HTML
          </Button>
          <Button disabled={loading} onClick={createFromTemplate}>
            <Plus aria-hidden="true" className="size-4" />
            {loading ? "Creating…" : "Use selected template"}
          </Button>
        </div>
      </div>
    </div>
  );
}
