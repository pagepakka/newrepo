"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { listTemplates } from "@/lib/templates";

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
      const template = templates.find((t) => t.key === selected);
      if (!template) throw new Error("Select a template");
      const res = await fetch("/api/pages", {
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
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create page");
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
      const res = await fetch("/api/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug,
          mode: "HTML",
          content: {
            mode: "html",
            html: "<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>My Page</title></head><body style='font-family:Arial,sans-serif;padding:40px;text-align:center'><h1>Your Landing Page</h1><p>Edit this HTML in Advanced mode.</p><a href='https://t.me/yourchannel' style='display:inline-block;background:#16a34a;color:#fff;padding:14px 22px;border-radius:10px;text-decoration:none;font-weight:700'>Join Telegram</a></body></html>"
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create page");
      router.push(`/app/pages/${data.page?.id || data.id}/edit`);
    } catch (error: unknown) {
      setError(errorMessage(error, "Error creating page."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border bg-white p-5 space-y-4">
        <h2 className="text-lg font-semibold">Page details</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Page name</span>
            <input
              value={name}
              onChange={(e) => { setName(e.target.value); setSlug(slugify(e.target.value)); }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-600"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Slug (URL)</span>
            <input
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-600"
            />
          </label>
        </div>
      </div>

      <div>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Choose a template</h2>
            <p className="text-sm text-gray-600">Pick a template and edit it with simple form fields. No coding needed.</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {templates.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setSelected(t.key)}
              className={`rounded-2xl border p-5 text-left transition ${selected === t.key ? "border-green-600 bg-green-50 ring-2 ring-green-100" : "bg-white hover:border-gray-400"}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-3xl">{t.emoji}</span>
                <span className="rounded-full bg-gray-100 px-2 py-1 text-xs">{t.category}</span>
              </div>
              <h3 className="font-semibold">{t.name}</h3>
              <p className="mt-1 text-sm text-gray-600">{t.description}</p>
            </button>
          ))}
        </div>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={loading}
          onClick={createFromTemplate}
          className="rounded-lg bg-green-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Creating..." : "Use Selected Template"}
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={createHtmlPage}
          className="rounded-lg border px-5 py-3 text-sm font-semibold disabled:opacity-50"
        >
          Use Advanced HTML Mode
        </button>
      </div>
    </div>
  );
}
