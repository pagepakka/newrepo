// Local HTTPS mock for api.telegram.org + graph.facebook.com (e2e testing only).
// Run with: sudo node scripts/e2e/mock-apis.mjs  (needs /etc/hosts -> 127.0.0.1 + mock cert).
// Full setup: see md/12-E2E-VERIFY-GUIDE.md
import https from "https";
import fs from "fs";
import crypto from "crypto";
import path from "path";
import { fileURLToPath } from "url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const CERT_DIR = process.env.MOCK_CERT_DIR || DIR;

const LOG = process.env.MOCK_LOG || path.join(DIR, "mock-requests.log");
function log(entry) {
  fs.appendFileSync(LOG, JSON.stringify(entry) + "\n");
}

const opts = {
  key: fs.readFileSync(path.join(CERT_DIR, "mock-key.pem")),
  cert: fs.readFileSync(path.join(CERT_DIR, "mock-cert.pem")),
};

const server = https.createServer(opts, (req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    let parsed = null;
    try {
      parsed = body ? JSON.parse(body) : null;
    } catch {}
    const url = new URL(req.url, "https://x");
    log({ host: req.headers.host, path: req.url, body: parsed, at: new Date().toISOString() });

    res.setHeader("content-type", "application/json");

    // ---- Meta Conversions API ----
    if (req.headers.host?.startsWith("graph.facebook.com")) {
      res.end(JSON.stringify({ ok: true, events_received: 1, messages: [], fbtrace_id: "MOCK" }));
      return;
    }

    // ---- Telegram ----
    const m = url.pathname.match(/^\/bot[^/]+\/([a-zA-Z]+)$/);
    const method = m ? m[1] : null;
    const chatId = parsed?.chat_id ?? parsed?.user_id ?? 0;

    switch (method) {
      case "getMe":
        res.end(JSON.stringify({ ok: true, result: { id: 777000123, is_bot: true, first_name: "TestBot", username: "test_tracker_bot" } }));
        return;
      case "setWebhook":
      case "deleteWebhook":
        res.end(JSON.stringify({ ok: true, result: true }));
        return;
      case "getChat":
        res.end(JSON.stringify({ ok: true, result: { id: chatId, type: "channel", title: "Test Trading Channel", username: null } }));
        return;
      case "getChatMember":
        // not a member yet -> app should proceed to approve
        res.end(JSON.stringify({ ok: true, result: { status: "left", user: { id: parsed?.user_id ?? 0, is_bot: false } } }));
        return;
      case "approveChatJoinRequest":
        res.end(JSON.stringify({ ok: true, result: true }));
        return;
      case "createChatInviteLink":
        res.end(JSON.stringify({ ok: true, result: {
          invite_link: `https://t.me/+pb${crypto.randomBytes(6).toString("hex")}`,
          name: parsed?.name ?? null,
          creates_join_request: true,
          member_limit: null,
        } }));
        return;
      default:
        res.statusCode = 404;
        res.end(JSON.stringify({ ok: false, error_code: 404, description: `mock: unknown method ${method}` }));
    }
  });
});

server.listen(443, "0.0.0.0", () => console.log("MOCK_APIS_READY on :443"));
