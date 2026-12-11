# 12 — E2E Verify Guide (Tracking Setup Ka Poora Test)

> **Kya hai ye?** Ek command chalao aur poora Telegram tracking flow khud test ho jayega —
> signup se lekar Meta CAPI event tak. Pagebanao jaisa setup sahi kaam kar raha hai ya nahi,
> ek ek step check hota hai. **40 checks** hote hain, sab PASS hona chahiye.

---

## 1) Ye test kya-kya verify karta hai

| Step | Kya check hota hai |
|---|---|
| 1-2 | Signup, login, published page banna |
| 3 | Tracking settings save (bot token + channel + Meta Pixel + access token) |
| 4-5 | Telegram webhook set hona (status → ACTIVE) + bot test (getMe) |
| 6 | View tracking + click par **unique invite link** banna |
| 7 | Meta **test event** button (CAPI SENT) |
| 8 | Telegram se join request aana → click se **match** → **auto-approve** → **Meta CAPI SENT** → daily stats + page counters update |
| 9 | Repeat join (same telegram user) → **DUPLICATE**, doosra CAPI event **nahi** jaata |
| 10 | Telegram ka duplicate webhook delivery → **idempotent** (ek hi DB row) |
| 11 | Galat webhook secret → **reject** |
| 12 | Funnel numbers: views → clicks → join requests → confirmed joins → Meta events |
| 13 | Public page render + `/track.js` script serve |
| 14 | Analytics API |
| — | Tracking-only mode: external page + script + CORS (origin allow/deny) |

---

## 2) Pehli baar setup (2 minute)

Sandbox me Telegram/Meta ki real API internet par blocked hoti hain, isliye
**mock APIs** use hoti hain (local fake Telegram + Meta server).

### Step A — PostgreSQL chalu karo
```bash
# kisi bhi Postgres ka DATABASE_URL .env me daalo (embedded-postgres bhi chalega)
```

### Step B — .env ready karo
`.env.example` copy karke `DATABASE_URL`, `NEXTAUTH_SECRET`, `APP_ENCRYPTION_KEY` bharo.
`NEXT_PUBLIC_APP_URL` **https://** se start hona chahiye (Telegram webhook requirement).

### Step C — mock certs + /etc/hosts
```bash
openssl req -x509 -newkey rsa:2048 -keyout scripts/e2e/mock-key.pem \
  -out scripts/e2e/mock-cert.pem -days 365 -nodes -subj "/CN=api.telegram.org"

echo "127.0.0.1 api.telegram.org graph.facebook.com" | sudo tee -a /etc/hosts
sudo node scripts/e2e/mock-apis.mjs &   # port 443 (root chahiye)
```

### Step D — app chalu karo
```bash
# mock ka self-signed cert accept karne ke liye:
NODE_TLS_REJECT_UNAUTHORIZED=0 npx next dev
```

### Step E — tests chalao
```bash
node scripts/e2e/run.mjs           # main tracking flow (29 checks)
node scripts/e2e/tracking-only.mjs # tracking-only mode (11 checks)
```

**Expected output:**
```
===== RESULT: 29 passed, 0 failed =====
===== RESULT: 11 passed, 0 failed =====
```

---

## 3) Important notes

- **`engineType = "client"` + `@prisma/adapter-pg`**: Prisma ab native engine binary
  download nahi karta — sab kuch WASM + pg driver se chalta hai. Build me
  `binaries.prisma.sh` ki zaroorat nahi (Vercel par bhi fast).
- Agar machine par normal internet ho to `prisma db push` / `prisma migrate` phir bhi
  chalte hain (unhe schema-engine chahiye hoti hai — wo pehle jaisa hai).
- Mock server band karna mat bhoolna: `sudo pkill -f mock-apis.mjs`
  aur `/etc/hosts` ki line bhi hata dena.
- Real Telegram/Meta testing: sirf `NODE_TLS_REJECT_UNAUTHORIZED=0` hatado,
  `/etc/hosts` entries hata do, aur real bot token se webhook set karo —
  baaki same flow chalega.

---

## 4) Kya ye "pagebanao jaisa" hai?

| Pagebanao feature | Hamare repo me | Test status |
|---|---|---|
| Unique invite per click + join match | ✅ | e2e step 6, 8 |
| Auto-approve join requests | ✅ (`autoApproveJoin`) | e2e step 8 |
| Meta CAPI (Subscribe/Lead/CompleteRegistration) | ✅ | e2e step 7, 8 |
| Test event + delivery log + retry | ✅ | e2e step 7 |
| Repeat request counting setting | ✅ (`countRepeatJoins`) | e2e step 9 |
| Tracking-only mode (apni purani page par script) | ✅ `/track.js` | tracking-only suite |
| Funnel dashboard (views→clicks→joins→Meta) | ✅ | e2e step 12, 14 |
| Pricing / Razorpay / custom domain | ❌ abhi nahi | — (Phase 3) |
