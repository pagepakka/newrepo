"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Code2,
  ExternalLink,
  Eye,
  Save,
  Sparkles,
} from "lucide-react";

const STARTER_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Join Our Free Telegram Channel</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      display: flex;
      justify-content: center;
      padding: 24px 16px;
    }
    .card {
      width: 100%;
      max-width: 440px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 18px;
      padding: 28px 22px;
      text-align: center;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
    }
    .badge {
      display: inline-block;
      background: #ecfdf5;
      color: #047857;
      font-size: 12px;
      font-weight: 700;
      padding: 6px 12px;
      border-radius: 999px;
      margin-bottom: 14px;
    }
    h1 { font-size: 24px; line-height: 1.25; margin: 0 0 10px; }
    p { font-size: 15px; line-height: 1.55; color: #475569; margin: 0 0 20px; }
    .cta {
      display: block;
      width: 100%;
      background: #0088cc;
      color: #ffffff;
      text-decoration: none;
      font-size: 16px;
      font-weight: 700;
      padding: 15px 18px;
      border-radius: 12px;
    }
    .note { font-size: 12px; color: #64748b; margin-top: 14px; }
  </style>
</head>
<body>
  <main class="card">
    <span class="badge">FREE DAILY UPDATES</span>
    <h1>Join Our Official Telegram Community</h1>
    <p>Get instant alerts, curated insights, and daily updates straight on Telegram.</p>
    <a class="cta" href="https://t.me/your_channel_here" data-pb-track="telegram-join">
      Join Telegram Now &rarr;
    </a>
    <p class="note">100% free to join. Instant access.</p>
  </main>
</body>
</html>`;

function slugifyInput(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

interface PageEditorFormProps {
  mode: "create" | "edit";
  justCreated?: boolean;
  initialData?: {
    id: string;
    name: string;
    slug: string;
    status: "DRAFT" | "PUBLISHED";
    seoTitle: string;
    seoDescription: string;
    html: string;
  };
}

export function PageEditorForm({
  mode,
  justCreated = false,
  initialData,
}: PageEditorFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initialData?.name || "");
  const [slug, setSlug] = useState(initialData?.slug || "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [seoTitle, setSeoTitle] = useState(initialData?.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(
    initialData?.seoDescription || ""
  );
  const [html, setHtml] = useState(initialData?.html || "");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">(
    initialData?.status || "DRAFT"
  );
  const [activeTab, setActiveTab] = useState<"code" | "preview">("code");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState(
    justCreated ? "Page created! You can continue editing or publish anytime." : ""
  );

  function handleNameChange(value: string) {
    setName(value);
    if (!slugTouched) {
      setSlug(slugifyInput(value));
    }
  }

  function handleInsertStarter() {
    if (html.trim() && !window.confirm("Replace current HTML with starter template?")) {
      return;
    }
    setHtml(STARTER_HTML);
  }

  async function submitPage(targetStatus: "DRAFT" | "PUBLISHED") {
    setError("");
    setSavedNotice("");
    setSaving(true);

    try {
      const endpoint =
        mode === "create" ? "/api/pages" : `/api/pages/${initialData?.id}`;
      const method = mode === "create" ? "POST" : "PUT";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug,
          seoTitle,
          seoDescription,
          html,
          status: targetStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to save page.");
        setSaving(false);
        return;
      }

      setStatus(data.page.status);
      setSlug(data.page.slug);

      if (mode === "create") {
        router.push(`/app/pages/${data.page.id}/edit?created=1`);
        router.refresh();
        return;
      }

      setSavedNotice(
        targetStatus === "PUBLISHED"
          ? "Saved and published!"
          : "Saved as draft."
      );
      router.refresh();
    } catch {
      setError("Network error while saving page.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/app"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              {mode === "create" ? "Create HTML Landing Page" : "Edit Landing Page"}
            </h1>
            <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
              <span>Status:</span>
              <span
                className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${
                  status === "PUBLISHED"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {status === "PUBLISHED" ? "Published" : "Draft"}
              </span>
              {mode === "edit" && status === "PUBLISHED" && slug && (
                <a
                  href={`/p/${slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-600 font-medium hover:underline"
                >
                  Open /p/{slug}
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mode === "edit" && initialData?.id && (
            <>
              <Link
                href={`/app/pages/${initialData.id}/tracking`}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Tracking
              </Link>
              <Link
                href={`/app/pages/${initialData.id}/analytics`}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Analytics
              </Link>
            </>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => submitPage("DRAFT")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {status === "PUBLISHED" ? "Unpublish (Save Draft)" : "Save Draft"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => submitPage("PUBLISHED")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
          >
            {saving ? "Saving..." : status === "PUBLISHED" ? "Save Changes" : "Publish"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {savedNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {savedNotice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 h-fit">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Page Settings &amp; SEO
          </h2>

          <div>
            <label htmlFor="page-name" className="block text-sm font-medium text-slate-700 mb-1">
              Page Name (internal)
            </label>
            <input
              id="page-name"
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Nifty Trading Channel LP"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label htmlFor="page-slug" className="block text-sm font-medium text-slate-700 mb-1">
              URL Slug
            </label>
            <div className="flex items-center rounded-lg border border-slate-300 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 overflow-hidden">
              <span className="bg-slate-50 px-2.5 py-2 text-xs text-slate-500 border-r border-slate-300 font-mono">
                /p/
              </span>
              <input
                id="page-slug"
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase());
                }}
                onBlur={() => setSlug((prev) => slugifyInput(prev))}
                placeholder="my-telegram-page"
                className="w-full px-3 py-2 text-sm font-mono focus:outline-none"
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Lowercase letters, numbers, and hyphens only.
            </p>
          </div>

          <div>
            <label htmlFor="seo-title" className="block text-sm font-medium text-slate-700 mb-1">
              SEO Title
            </label>
            <input
              id="seo-title"
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder="Optional browser tab title"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label htmlFor="seo-desc" className="block text-sm font-medium text-slate-700 mb-1">
              SEO Description
            </label>
            <textarea
              id="seo-desc"
              rows={3}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              placeholder="Optional meta description"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 space-y-1.5">
            <div className="font-semibold text-slate-800">Auto-Tracking Info</div>
            <p>
              PagePakka automatically injects a lightweight tracking script and mobile
              viewport tag when serving <code className="bg-white px-1 rounded">/p/{slug || "slug"}</code>.
            </p>
            <p>
              Any link containing <code className="bg-white px-1 rounded">t.me/</code>,{" "}
              <code className="bg-white px-1 rounded">telegram.me/</code>,{" "}
              <code className="bg-white px-1 rounded">tg://</code>, or{" "}
              <code className="bg-white px-1 rounded">data-pb-track=&quot;telegram-join&quot;</code>{" "}
              is tracked automatically.
            </p>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
              <button
                type="button"
                onClick={() => setActiveTab("code")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  activeTab === "code"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                HTML Code
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("preview")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  activeTab === "preview"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                Preview
              </button>
            </div>

            <button
              type="button"
              onClick={handleInsertStarter}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Insert Starter HTML
            </button>
          </div>

          {activeTab === "code" ? (
            <textarea
              value={html}
              onChange={(e) => setHtml(e.target.value)}
              spellCheck={false}
              placeholder="Paste your complete HTML landing page here..."
              className="w-full flex-1 min-h-[520px] p-4 font-mono text-xs sm:text-sm text-slate-900 bg-white focus:outline-none resize-y"
            />
          ) : (
            <div className="p-4 bg-slate-100 flex justify-center min-h-[520px]">
              <iframe
                title="Landing page preview"
                sandbox="allow-scripts"
                srcDoc={
                  html.trim() ||
                  "<p style='font-family:sans-serif;padding:24px;color:#64748b'>Paste HTML to preview your page here.</p>"
                }
                className="w-full max-w-[420px] h-[520px] rounded-xl border border-slate-300 bg-white shadow-sm"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
