// Tracking-only mode e2e (pagebanao style: existing page + our script).
// Setup + run: see md/12-E2E-VERIFY-GUIDE.md
const BASE = process.env.E2E_BASE || "http://localhost:3000";
const EMAIL = `to-${Date.now()}@test.dev`;
const PASSWORD = "Testpass123!";
const jar = new Map();
function cookieHeader() { return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; "); }
function storeCookies(res) {
  for (const c of (res.headers.getSetCookie?.() ?? [])) {
    const [pair] = c.split(";");
    const i = pair.indexOf("=");
    jar.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
  }
}
let pass = 0, fail = 0;
const check = (n, c, x = "") => { c ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${x}`)); };
async function req(method, path, { body, form } = {}) {
  const opts = { method, headers: {} };
  if (jar.size) opts.headers.Cookie = cookieHeader();
  if (form) { opts.headers["Content-Type"] = "application/x-www-form-urlencoded"; opts.body = new URLSearchParams(form).toString(); }
  else if (body !== undefined) { opts.headers["Content-Type"] = "application/json"; opts.body = JSON.stringify(body); }
  const res = await fetch(BASE + path, opts);
  storeCookies(res);
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}

async function main() {
  console.log("== Tracking-only mode ==");
  const su = await req("POST", "/api/auth/signup", { body: { name: "TO Tester", email: EMAIL, password: PASSWORD } });
  check("signup", su.status === 201 || su.status === 200, `status=${su.status}`);
  const csrf = await req("GET", "/api/auth/csrf");
  const login = await req("POST", "/api/auth/callback/credentials", { form: { csrfToken: csrf.data.csrfToken, email: EMAIL, password: PASSWORD, json: "true" } });
  check("login", login.status === 200 && jar.has("next-auth.session-token"), `status=${login.status}`);

  const to = await req("POST", "/api/tracking-only", {
    body: {
      name: "My existing page tracking",
      externalUrl: "https://myownsite.com/landing",
      botToken: "777000123:TEST-tracking-only-token",
      channelId: "-1009876543210",
      defaultInviteLink: "https://t.me/+tofallback",
      metaPixelId: "987654321098765",
      metaAccessToken: "TO_META_TOKEN",
      metaEventName: "Lead",
    },
  });
  check("tracking-only created", to.status === 200 || to.status === 201, `status=${to.status} ${JSON.stringify(to.data).slice(0, 300)}`);
  const pageId = to.data?.page?.id ?? to.data?.id;
  check("page id", Boolean(pageId));

  const cfg = await req("GET", `/api/tracking/${pageId}`);
  check("mode=TRACKING_ONLY", cfg.data?.trackingConfig?.mode === "TRACKING_ONLY", JSON.stringify(cfg.data?.trackingConfig));
  check("connection linked", Boolean(cfg.data?.telegramConnection?.id));
  check("meta event=Lead", cfg.data?.trackingConfig?.metaEventName === "Lead", JSON.stringify(cfg.data?.trackingConfig));

  // snippet must point at /track.js with page id
  const client = await (await fetch(`${BASE}/app/pages/${pageId}/tracking`)).text();
  // page is auth-gated, so check snippet via tracking client JS served? Instead verify track.js accepts pageId param
  const tj = await fetch(`${BASE}/track.js`);
  const js = await tj.text();
  check("track.js mentions data-page-id", js.includes("data-page-id") || js.includes("pageId"), "snippet attr missing");

  // webhook set for tracking-only page
  const wh = await req("POST", "/api/telegram/set-webhook", { body: { pageId } });
  check("webhook set (tracking-only)", wh.status === 200 && wh.data?.telegramConnection?.status === "ACTIVE",
    `status=${wh.status} ${JSON.stringify(wh.data).slice(0, 200)}`);

  // external page view/click endpoints work for tracking-only (CORS with origin)
  const view = await fetch(`${BASE}/api/track/view`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://myownsite.com" },
    body: JSON.stringify({ pageId }),
  });
  check("view from external origin (CORS ok)", view.status === 200, `status=${view.status}`);

  const viewBad = await fetch(`${BASE}/api/track/view`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://evil.com" },
    body: JSON.stringify({ pageId }),
  });
  check("view from wrong origin blocked", viewBad.status === 403, `status=${viewBad.status}`);

  console.log(`\n===== RESULT: ${pass} passed, ${fail} failed =====`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error("crashed:", e); process.exit(2); });
