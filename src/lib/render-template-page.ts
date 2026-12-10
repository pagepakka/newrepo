import type { BlocksContent } from "@/types/blocks";

function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeUrl(value: unknown): string {
  const v = String(value ?? "").trim();
  if (!v) return "#";
  if (v.startsWith("https://") || v.startsWith("http://") || v.startsWith("tg://") || v.startsWith("mailto:") || v.startsWith("tel:")) {
    return esc(v);
  }
  // allow t.me links without protocol
  if (v.startsWith("t.me/")) return esc("https://" + v);
  return "#";
}

export function renderTemplatePageHtml(content: BlocksContent): string {
  const t = content.theme;
  const s = content.sections;
  const primary = esc(t.primaryColor || "#16a34a");
  const bg = esc(t.backgroundColor || "#ffffff");
  const text = esc(t.textColor || "#111827");
  const font = esc(t.fontFamily || "Inter, ui-sans-serif, system-ui, sans-serif");

  const benefits = (s.benefits?.items || [])
    .map(
      (item) => `
        <div class="card">
          <h3>${esc(item.title)}</h3>
          <p>${esc(item.text)}</p>
        </div>`
    )
    .join("");

  const faqs = (s.faq?.items || [])
    .map(
      (item) => `
        <details class="faq-item">
          <summary>${esc(item.q)}</summary>
          <p>${esc(item.a)}</p>
        </details>`
    )
    .join("");

  const heroImage = s.hero?.imageUrl
    ? `<div class="hero-image"><img src="${safeUrl(s.hero.imageUrl)}" alt="${esc(s.hero.headline)}" /></div>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    :root { --primary:${primary}; --bg:${bg}; --text:${text}; }
    * { box-sizing: border-box; }
    body { margin:0; font-family:${font}; background:var(--bg); color:var(--text); line-height:1.5; }
    .wrap { max-width: 980px; margin: 0 auto; padding: 24px 18px 56px; }
    .hero { padding: 28px 0 18px; display:grid; grid-template-columns: 1.2fr 0.8fr; gap:24px; align-items:center; }
    .badge { display:inline-block; background: rgba(22,163,74,.1); color: var(--primary); padding:8px 12px; border-radius:999px; font-size:13px; font-weight:700; margin-bottom:14px; }
    h1 { font-size: clamp(32px, 6vw, 54px); line-height:1.08; margin:0 0 14px; letter-spacing:-0.02em; }
    .sub { font-size: 18px; color: #4b5563; margin:0 0 22px; max-width: 700px; }
    .btn { display:inline-block; background:var(--primary); color:#fff; text-decoration:none; padding:14px 22px; border-radius:12px; font-weight:700; font-size:16px; }
    .btn:hover { opacity:.92; }
    .note { margin-top:12px; color:#6b7280; font-size:14px; }
    .hero-image img { width:100%; border-radius:20px; display:block; object-fit:cover; max-height:420px; }
    .section { padding: 34px 0 0; }
    .section h2 { font-size: 30px; margin:0 0 16px; letter-spacing:-0.01em; }
    .grid { display:grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap:16px; }
    .card { background:#f9fafb; border:1px solid #e5e7eb; border-radius:16px; padding:18px; }
    .card h3 { margin:0 0 8px; font-size:18px; }
    .card p { margin:0; color:#4b5563; }
    .about { background:#f9fafb; border:1px solid #e5e7eb; border-radius:20px; padding:22px; color:#374151; }
    .cta { margin-top: 34px; background: #0f172a; color:#fff; border-radius:24px; padding:28px 22px; text-align:center; }
    .cta h2 { margin:0 0 10px; color:#fff; }
    .cta p { margin:0 0 18px; color:#cbd5e1; }
    .faq-item { background:#fff; border:1px solid #e5e7eb; border-radius:14px; padding:14px 16px; margin-bottom:10px; }
    .faq-item summary { cursor:pointer; font-weight:700; }
    .faq-item p { margin:10px 0 0; color:#4b5563; }
    .footer { margin-top:34px; padding-top:18px; border-top:1px solid #e5e7eb; color:#6b7280; font-size:14px; text-align:center; }
    @media (max-width: 800px) {
      .hero { grid-template-columns: 1fr; padding-top: 10px; }
      .grid { grid-template-columns: 1fr; }
      .sub { font-size: 17px; }
    }
  </style>
</head>
<body>
  <main class="wrap">
    <section class="hero">
      <div>
        ${s.hero?.badge ? `<div class="badge">${esc(s.hero.badge)}</div>` : ""}
        <h1>${esc(s.hero?.headline || "")}</h1>
        <p class="sub">${esc(s.hero?.subheadline || "")}</p>
        <a class="btn" href="${safeUrl(s.hero?.buttonUrl)}" data-pb-track="telegram-join">${esc(s.hero?.buttonText || "Join Telegram")}</a>
        ${s.hero?.note ? `<div class="note">${esc(s.hero.note)}</div>` : ""}
      </div>
      ${heroImage}
    </section>

    <section class="section">
      <h2>${esc(s.benefits?.title || "Benefits")}</h2>
      <div class="grid">${benefits}</div>
    </section>

    <section class="section">
      <h2>${esc(s.about?.title || "About")}</h2>
      <div class="about">${esc(s.about?.text || "")}</div>
    </section>

    <section class="cta">
      <h2>${esc(s.cta?.title || "Ready?")}</h2>
      <p>${esc(s.cta?.text || "")}</p>
      <a class="btn" href="${safeUrl(s.cta?.buttonUrl)}" data-pb-track="telegram-join">${esc(s.cta?.buttonText || "Join Now")}</a>
    </section>

    <section class="section">
      <h2>${esc(s.faq?.title || "FAQ")}</h2>
      ${faqs}
    </section>

    <footer class="footer">${esc(s.footer?.text || "")}</footer>
  </main>
</body>
</html>`;
}
