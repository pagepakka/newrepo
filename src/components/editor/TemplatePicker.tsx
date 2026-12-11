"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Code2, Plus } from "lucide-react";
import { listTemplates } from "@/lib/templates";
import { Button, Surface } from "@/components/ui/Primitives";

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
    <div className="space-y-8">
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

        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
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
                <div
                  className="relative flex aspect-[1.7] flex-col items-center justify-center overflow-hidden px-7 py-5 text-center"
                  style={{ backgroundColor: theme.backgroundColor, color: theme.textColor }}
                >
                  <div aria-hidden="true" className="absolute inset-x-0 top-0 flex h-6 items-center gap-1.5 border-b border-current/10 px-2.5 opacity-70">
                    <span className="size-1.5 rounded-full bg-[#f5a4a4]" />
                    <span className="size-1.5 rounded-full bg-[#f3c978]" />
                    <span className="size-1.5 rounded-full bg-[#8bc7ad]" />
                    <span className="ml-2 h-2.5 flex-1 rounded-full bg-current/5" />
                  </div>
                  <span className="mb-1 max-w-full truncate text-[8px] font-medium opacity-65 sm:text-[9px]">
                    {hero.badge}
                  </span>
                  <span className="line-clamp-2 max-w-md text-xs font-semibold leading-tight sm:text-base">
                    {hero.headline}
                  </span>
                  <span className="mt-1 line-clamp-1 max-w-md text-[8px] leading-relaxed opacity-70 sm:text-[10px]">
                    {hero.subheadline}
                  </span>
                  <span
                    className="mt-2 rounded-md px-3 py-1 text-[8px] font-semibold text-white sm:mt-3 sm:text-[9px]"
                    style={{ backgroundColor: theme.primaryColor }}
                  >
                    {hero.buttonText}
                  </span>
                  {isSelected && (
                    <span className="absolute right-3 top-9 inline-flex size-6 items-center justify-center rounded-full bg-brand text-white shadow-sm">
                      <Check aria-hidden="true" className="size-3.5" />
                    </span>
                  )}
                </div>

                <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-lg" aria-hidden="true">{template.emoji}</span>
                      <h3 className="truncate text-sm font-semibold text-foreground">{template.name}</h3>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-muted">{template.description}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${isSelected ? "bg-brand-soft text-brand" : "bg-surface-muted text-muted"}`}>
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
