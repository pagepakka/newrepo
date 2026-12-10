"use client";

import { useMemo, useState } from "react";
import type { BlocksContent } from "@/types/blocks";
import { renderTemplatePageHtml } from "@/lib/render-template-page";

type PageLike = {
  id: string;
  name: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED";
  seoTitle?: string | null;
  seoDescription?: string | null;
  mode?: "HTML" | "BLOCKS";
  content: BlocksContent;
};

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function Input({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-gray-700">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-600"
      />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-gray-700">{label}</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-600"
      />
    </label>
  );
}

export default function BlocksEditor({ initialPage }: { initialPage: PageLike }) {
  const [pageName, setPageName] = useState(initialPage.name);
  const [slug, setSlug] = useState(initialPage.slug);
  const [seoTitle, setSeoTitle] = useState(initialPage.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(initialPage.seoDescription || "");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">(initialPage.status);
  const [content, setContent] = useState<BlocksContent>(initialPage.content);
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("mobile");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const s = content.sections;
  const t = content.theme;

  function updateTheme(key: keyof BlocksContent["theme"], value: string) {
    setContent((c) => ({ ...c, theme: { ...c.theme, [key]: value } }));
  }

  function updateSection<K extends keyof BlocksContent["sections"]>(
    section: K,
    value: BlocksContent["sections"][K]
  ) {
    setContent((c) => ({ ...c, sections: { ...c.sections, [section]: value } }));
  }

  function updateBenefit(index: number, field: "title" | "text", value: string) {
    const items = [...s.benefits.items];
    items[index] = { ...items[index], [field]: value };
    updateSection("benefits", { ...s.benefits, items });
  }
  function addBenefit() {
    updateSection("benefits", { ...s.benefits, items: [...s.benefits.items, { title: "New benefit", text: "Description" }] });
  }
  function removeBenefit(index: number) {
    updateSection("benefits", { ...s.benefits, items: s.benefits.items.filter((_, i) => i !== index) });
  }

  function updateFaq(index: number, field: "q" | "a", value: string) {
    const items = [...s.faq.items];
    items[index] = { ...items[index], [field]: value };
    updateSection("faq", { ...s.faq, items });
  }
  function addFaq() {
    updateSection("faq", { ...s.faq, items: [...s.faq.items, { q: "New question?", a: "Answer" }] });
  }
  function removeFaq(index: number) {
    updateSection("faq", { ...s.faq, items: s.faq.items.filter((_, i) => i !== index) });
  }

  async function save(nextStatus?: "DRAFT" | "PUBLISHED") {
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch(`/api/pages/${initialPage.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: pageName,
          slug,
          seoTitle,
          seoDescription,
          status: nextStatus || status,
          mode: "BLOCKS",
          content,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");
      if (nextStatus) setStatus(nextStatus);
      setMessage(nextStatus === "PUBLISHED" ? "Published!" : "Saved!");
    } catch (error: unknown) {
      setMessage(errorMessage(error, "Error saving."));
    } finally {
      setSaving(false);
    }
  }

  const previewHtml = useMemo(() => renderTemplatePageHtml(content), [content]);

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <div className="space-y-6">
        <div className="rounded-2xl border bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Page Settings</h2>
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium">{status}</span>
          </div>
          <Input label="Page name" value={pageName} onChange={setPageName} />
          <Input label="Slug" value={slug} onChange={setSlug} placeholder="my-page" />
          <Input label="SEO title" value={seoTitle} onChange={setSeoTitle} />
          <TextArea label="SEO description" value={seoDescription} onChange={setSeoDescription} rows={2} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Primary color" value={t.primaryColor} onChange={(v) => updateTheme("primaryColor", v)} type="color" />
            <Input label="Background color" value={t.backgroundColor} onChange={(v) => updateTheme("backgroundColor", v)} type="color" />
          </div>
        </div>

        <div className="rounded-2xl border bg-white p-5 space-y-4">
          <h2 className="text-lg font-semibold">Hero</h2>
          <Input label="Badge" value={s.hero.badge} onChange={(v) => updateSection("hero", { ...s.hero, badge: v })} />
          <Input label="Headline" value={s.hero.headline} onChange={(v) => updateSection("hero", { ...s.hero, headline: v })} />
          <TextArea label="Subheadline" value={s.hero.subheadline} onChange={(v) => updateSection("hero", { ...s.hero, subheadline: v })} />
          <Input label="Image URL (optional)" value={s.hero.imageUrl} onChange={(v) => updateSection("hero", { ...s.hero, imageUrl: v })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Button text" value={s.hero.buttonText} onChange={(v) => updateSection("hero", { ...s.hero, buttonText: v })} />
            <Input label="Telegram/button URL" value={s.hero.buttonUrl} onChange={(v) => updateSection("hero", { ...s.hero, buttonUrl: v })} />
          </div>
          <Input label="Small note" value={s.hero.note} onChange={(v) => updateSection("hero", { ...s.hero, note: v })} />
        </div>

        <div className="rounded-2xl border bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Benefits</h2>
            <button type="button" onClick={addBenefit} className="rounded-lg border px-3 py-1.5 text-sm">+ Add</button>
          </div>
          <Input label="Section title" value={s.benefits.title} onChange={(v) => updateSection("benefits", { ...s.benefits, title: v })} />
          {s.benefits.items.map((item, i) => (
            <div key={i} className="rounded-xl border p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Benefit {i + 1}</span>
                <button type="button" onClick={() => removeBenefit(i)} className="text-sm text-red-600">Remove</button>
              </div>
              <Input label="Title" value={item.title} onChange={(v) => updateBenefit(i, "title", v)} />
              <TextArea label="Text" value={item.text} onChange={(v) => updateBenefit(i, "text", v)} rows={2} />
            </div>
          ))}
        </div>

        <div className="rounded-2xl border bg-white p-5 space-y-4">
          <h2 className="text-lg font-semibold">About</h2>
          <Input label="Section title" value={s.about.title} onChange={(v) => updateSection("about", { ...s.about, title: v })} />
          <TextArea label="Text" value={s.about.text} onChange={(v) => updateSection("about", { ...s.about, text: v })} rows={4} />
        </div>

        <div className="rounded-2xl border bg-white p-5 space-y-4">
          <h2 className="text-lg font-semibold">CTA</h2>
          <Input label="Title" value={s.cta.title} onChange={(v) => updateSection("cta", { ...s.cta, title: v })} />
          <TextArea label="Text" value={s.cta.text} onChange={(v) => updateSection("cta", { ...s.cta, text: v })} rows={2} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Button text" value={s.cta.buttonText} onChange={(v) => updateSection("cta", { ...s.cta, buttonText: v })} />
            <Input label="Button URL" value={s.cta.buttonUrl} onChange={(v) => updateSection("cta", { ...s.cta, buttonUrl: v })} />
          </div>
        </div>

        <div className="rounded-2xl border bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">FAQ</h2>
            <button type="button" onClick={addFaq} className="rounded-lg border px-3 py-1.5 text-sm">+ Add</button>
          </div>
          <Input label="Section title" value={s.faq.title} onChange={(v) => updateSection("faq", { ...s.faq, title: v })} />
          {s.faq.items.map((item, i) => (
            <div key={i} className="rounded-xl border p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">FAQ {i + 1}</span>
                <button type="button" onClick={() => removeFaq(i)} className="text-sm text-red-600">Remove</button>
              </div>
              <Input label="Question" value={item.q} onChange={(v) => updateFaq(i, "q", v)} />
              <TextArea label="Answer" value={item.a} onChange={(v) => updateFaq(i, "a", v)} rows={2} />
            </div>
          ))}
        </div>

        <div className="rounded-2xl border bg-white p-5 space-y-4">
          <h2 className="text-lg font-semibold">Footer</h2>
          <Input label="Footer text" value={s.footer.text} onChange={(v) => updateSection("footer", { ...s.footer, text: v })} />
        </div>

        <div className="sticky bottom-4 rounded-2xl border bg-white p-4 shadow-sm flex flex-wrap items-center gap-3">
          <button type="button" disabled={saving} onClick={() => save("DRAFT")} className="rounded-lg border px-4 py-2 text-sm font-medium disabled:opacity-50">
            {saving ? "Saving..." : "Save Draft"}
          </button>
          <button type="button" disabled={saving} onClick={() => save("PUBLISHED")} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
            {saving ? "Publishing..." : "Publish"}
          </button>
          <a href={`/p/${slug}`} target="_blank" className="rounded-lg border px-4 py-2 text-sm font-medium">Open Public Page</a>
          {message && <span className="text-sm text-gray-600">{message}</span>}
        </div>
      </div>

      <div className="xl:sticky xl:top-4 h-fit">
        <div className="rounded-2xl border bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Live Preview</h2>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPreviewMode("mobile")} className={`rounded-lg px-3 py-1.5 text-sm ${previewMode === "mobile" ? "bg-gray-900 text-white" : "border"}`}>Mobile</button>
              <button type="button" onClick={() => setPreviewMode("desktop")} className={`rounded-lg px-3 py-1.5 text-sm ${previewMode === "desktop" ? "bg-gray-900 text-white" : "border"}`}>Desktop</button>
            </div>
          </div>
          <div className="flex justify-center rounded-xl bg-gray-100 p-3">
            <iframe
              title="Preview"
              sandbox=""
              srcDoc={previewHtml}
              className="rounded-xl border bg-white"
              style={{ width: previewMode === "mobile" ? 390 : "100%", height: 760 }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
