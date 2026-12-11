// PagePakka end-to-end tracking verification (uses local mock Telegram/Meta APIs).
// Setup + run: see md/12-E2E-VERIFY-GUIDE.md
const BASE = process.env.E2E_BASE || "http://localhost:3000";
const EMAIL = `e2e-${Date.now()}@test.dev`;
const PASSWORD = "Testpass123!";
const CHANNEL_ID = "-1001234567890";

const jar = new Map();
function cookieHeader() {
  return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}
function storeCookies(res) {
  const raw = res.headers.getSetCookie?.() ?? [];
  for (const c of raw) {
    const [pair] = c.split(";");
    const idx = pair.indexOf("=");
    jar.set(pair.slice(0, idx).trim(), pair.slice(idx + 1).trim());
  }
}
let pass = 0, fail = 0;
function check(name, cond, extra = "") {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; console.log(`  FAIL  ${name} ${extra}`); }
}
async function req(method, path, { body, form, headers = {} } = {}) {
  const opts = { method, headers: { ...headers } };
  if (jar.size) opts.headers.Cookie = cookieHeader();
  if (form) {
    opts.headers["Content-Type"] = "application/x-www-form-urlencoded";
    opts.body = new URLSearchParams(form).toString();
  } else if (body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(BASE + path, opts);
  storeCookies(res);
  let data = null;
  const text = await res.text();
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, headers: res.headers };
}

async function main() {
  console.log("== 1. Signup + Login ==");
  const su = await req("POST", "/api/auth/signup", { body: { name: "E2E Tester", email: EMAIL, password: PASSWORD } });
  check("signup created", su.status === 200 || su.status === 201, `status=${su.status} ${JSON.stringify(su.data)}`);

  const csrf = await req("GET", "/api/auth/csrf");
  const login = await req("POST", "/api/auth/callback/credentials", {
    form: { csrfToken: csrf.data.csrfToken, email: EMAIL, password: PASSWORD, json: "true" },
  });
  check("login session", login.status === 200 && jar.has("next-auth.session-token"), `status=${login.status}`);

  console.log("== 2. Create published page ==");
  const page = await req("POST", "/api/pages", {
    body: {
      name: "E2E Trading Page",
      slug: `e2e-${Date.now()}`,
      mode: "HTML",
      status: "PUBLISHED",
      html: "<!doctype html><html><body><h1>Join our trading channel</h1></body></html>",
    },
  });
  check("page created", page.status === 200 || page.status === 201, `status=${page.status} ${JSON.stringify(page.data).slice(0, 200)}`);
  const pageId = page.data?.page?.id ?? page.data?.id;
  const slug = page.data?.page?.slug ?? page.data?.slug;
  check("pageId returned", Boolean(pageId), JSON.stringify(page.data).slice(0, 300));

  console.log("== 3. Save tracking settings (bot + Meta) ==");
  const trk = await req("POST", `/api/tracking/${pageId}`, {
    body: {
      isTrackingEnabled: true,
      label: "E2E channel",
      botToken: "777000123:TEST-e2e-bot-token",
      channelId: CHANNEL_ID,
      defaultInviteLink: "https://t.me/+fallbacklink",
      autoApproveJoin: true,
      countRepeatJoins: false,
      metaPixelId: "123456789012345",
      metaAccessToken: "E2E_META_ACCESS_TOKEN",
      metaEventName: "Subscribe",
    },
  });
  check("tracking saved", trk.status === 200, `status=${trk.status} ${JSON.stringify(trk.data).slice(0, 300)}`);
  const connId = trk.data?.telegramConnection?.id ?? trk.data?.trackingConfig?.telegramConnectionId;
  check("telegram connection created", Boolean(connId), JSON.stringify(trk.data).slice(0, 300));

  console.log("== 4. Set webhook (calls mock Telegram API) ==");
  const wh = await req("POST", "/api/telegram/set-webhook", { body: { pageId } });
  check("webhook set -> ACTIVE", wh.status === 200 && wh.data?.telegramConnection?.status === "ACTIVE",
    `status=${wh.status} ${JSON.stringify(wh.data).slice(0, 300)}`);

  console.log("== 5. Test Telegram connection (getMe) ==");
  const tgTest = await req("POST", "/api/telegram/test", { body: { pageId } });
  check("telegram test ok", tgTest.status === 200, `status=${tgTest.status} ${JSON.stringify(tgTest.data).slice(0, 300)}`);

  console.log("== 6. View + Click tracking ==");
  const view = await req("POST", "/api/track/view", { body: { pageId } });
  check("view recorded", view.status === 200, `status=${view.status}`);
  const click = await req("POST", "/api/track/click", {
    body: { pageId, fbclid: "abc123", fbp: "fb.1.2.3", utmSource: "meta" },
  });
  check("click + invite link", click.status === 200 && click.data?.inviteLink?.startsWith("https://t.me/+"),
    `status=${click.status} ${JSON.stringify(click.data).slice(0, 300)}`);
  const inviteLink = click.data?.inviteLink;
  check("click not fallback", click.data?.fallback === false, JSON.stringify(click.data));

  console.log("== 7. Meta test event button ==");
  const metaTest = await req("POST", `/api/tracking/${pageId}/test-meta`, {});
  check("meta test SENT", metaTest.status === 200 && metaTest.data?.ok === true,
    `status=${metaTest.status} ${JSON.stringify(metaTest.data).slice(0, 300)}`);

  console.log("== 8. Simulated Telegram join request webhook ==");
  // webhookSecret is not exposed via API -> read from DB
  const { Client } = await import("pg");
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  const conn = (await db.query("SELECT id, webhook_secret FROM telegram_connections WHERE id = $1", [connId])).rows[0];
  check("webhook secret in DB", Boolean(conn?.webhook_secret));

  const joinPayload = {
    update_id: 900001,
    chat_join_request: {
      chat: { id: Number(CHANNEL_ID), title: "Test Trading Channel" },
      from: { id: 555444333, username: "e2e_newbie", first_name: "E2E", last_name: "Newbie" },
      invite_link: { invite_link: inviteLink, name: "pb_e2etest0001" },
      date: Math.floor(Date.now() / 1000),
    },
  };
  const hook = await req("POST", `/api/telegram/webhook/${connId}?secret=${conn.webhook_secret}`, { body: joinPayload });
  check("webhook accepted", hook.status === 200 && hook.data?.ok === true,
    `status=${hook.status} ${JSON.stringify(hook.data).slice(0, 300)}`);

  const je = (await db.query(
    "SELECT status, is_repeat, click_event_id, telegram_username FROM join_events WHERE telegram_update_id = '900001' AND telegram_connection_id = $1",
  [connId]
  )).rows[0];
  check("join event APPROVED (auto-approve)", je?.status === "APPROVED", JSON.stringify(je));
  check("join matched to click", Boolean(je?.click_event_id), JSON.stringify(je));

  const conv = (await db.query(
    "SELECT status, event_name FROM conversion_logs WHERE page_id = $1 ORDER BY created_at DESC", [pageId]
  )).rows;
  const joinConv = conv.find((c) => c.event_name === "Subscribe" && !String(c.event_name).includes("test"));
  check("Meta CAPI conversion SENT", conv.some((c) => c.status === "SENT"), JSON.stringify(conv));

  const stats = (await db.query(
    "SELECT views, clicks, join_requests, confirmed_joins, meta_events_sent FROM daily_stats WHERE page_id = $1", [pageId]
  )).rows[0];
  check("daily stats: 1 view/1 click/1 join", stats?.views === 1 && stats?.clicks === 1 && stats?.confirmed_joins === 1,
    JSON.stringify(stats));

  const pg1 = (await db.query("SELECT joins_count, clicks_count, views_count FROM pages WHERE id = $1", [pageId])).rows[0];
  check("page counters updated", pg1?.joins_count === 1 && pg1?.clicks_count === 1 && pg1?.views_count === 1,
    JSON.stringify(pg1));

  console.log("== 9. Repeat join (same telegram user, countRepeatJoins=false) ==");
  const dupPayload = {
    update_id: 900002,
    chat_join_request: {
      chat: { id: Number(CHANNEL_ID), title: "Test Trading Channel" },
      from: { id: 555444333, username: "e2e_newbie", first_name: "E2E", last_name: "Newbie" },
      invite_link: { invite_link: inviteLink, name: "pb_e2etest0001" },
      date: Math.floor(Date.now() / 1000),
    },
  };
  const hook2 = await req("POST", `/api/telegram/webhook/${connId}?secret=${conn.webhook_secret}`, { body: dupPayload });
  check("repeat webhook accepted", hook2.status === 200, `status=${hook2.status}`);
  const je2 = (await db.query(
    "SELECT status, is_repeat FROM join_events WHERE telegram_update_id = '900002' AND telegram_connection_id = $1",
  [connId]
  )).rows[0];
  check("repeat marked DUPLICATE", je2?.status === "DUPLICATE" && je2?.is_repeat === true, JSON.stringify(je2));

  const convCount = (await db.query(
    "SELECT count(*)::int AS n FROM conversion_logs WHERE page_id = $1 AND status = 'SENT'", [pageId]
  )).rows[0].n;
  check("no duplicate CAPI event (only test + 1 join)", convCount === 2, `SENT logs=${convCount}`);

  console.log("== 10. Duplicate webhook delivery (same update_id) ==");
  const hook3 = await req("POST", `/api/telegram/webhook/${connId}?secret=${conn.webhook_secret}`, { body: joinPayload });
  check("idempotent duplicate response", hook3.status === 200 && hook3.data?.duplicate === true,
    `status=${hook3.status} ${JSON.stringify(hook3.data)}`);
  const jeCount = (await db.query("SELECT count(*)::int AS n FROM join_events WHERE telegram_update_id = '900001' AND telegram_connection_id = $1", [connId])).rows[0].n;
  check("no double join row", jeCount === 1, `rows=${jeCount}`);

  console.log("== 11. Wrong secret rejected ==");
  const badHook = await req("POST", `/api/telegram/webhook/${connId}?secret=wrongsecret`, { body: joinPayload });
  check("wrong secret ignored", badHook.status === 200 && badHook.data?.ignored === true,
    `status=${badHook.status} ${JSON.stringify(badHook.data)}`);

  console.log("== 12. Tracking API funnel ==");
  const funnel = await req("GET", `/api/tracking/${pageId}`);
  const f = funnel.data?.funnel;
  check("funnel: views=1 clicks=1 requests=2 confirmed=1 sent=1",
    f?.views === 1 && f?.clicks === 1 && f?.joinRequests === 2 && f?.confirmedJoins === 1 && f?.metaEventsSent === 1,
    JSON.stringify(f));

  console.log("== 13. Public page + track.js ==");
  const pub = await fetch(`${BASE}/p/${slug}`);
  const pubHtml = await pub.text();
  check("published page renders", pub.status === 200 && pubHtml.includes("trading channel"), `status=${pub.status}`);
  const tj = await fetch(`${BASE}/track.js`);
  check("track.js served", tj.status === 200 && (tj.headers.get("content-type") || "").includes("javascript"),
    `status=${tj.status} ct=${tj.headers.get("content-type")}`);

  console.log("== 14. Analytics API ==");
  const an = await req("GET", `/api/analytics/${pageId}`);
  check("analytics ok", an.status === 200, `status=${an.status} ${JSON.stringify(an.data).slice(0, 200)}`);

  await db.end();
  console.log(`\n===== RESULT: ${pass} passed, ${fail} failed =====`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error("E2E crashed:", e); process.exit(2); });
