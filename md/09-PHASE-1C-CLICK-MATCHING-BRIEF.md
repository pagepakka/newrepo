# 09 — Phase 1C Brief (Click Tracking + Unique Invite Link + Join Matching)

> **Brand:** PagePakka  
> **Phase:** 1C (Smart Tracking part 2)  
> **Goal:** Visitor ke Telegram button click ko track karo, unique invite link banao, aur Telegram join request ko usi click se match karo.
> 
> **Is phase ke baad kya hoga:** Dashboard mein **Click vs Confirmed Join** alag dikhega (real tracking ka core).
> **Is phase mein kya NAHI hoga:** Meta CAPI event send (Phase 1D).

---

## 0) Gemini ko kaise dena hai (credit save)

Pehle `PROMPT 0` do (agar naya session hai), phir ye prompt do:

```text
Build Phase 1C only. Follow this file strictly:
- pagebanao-project/09-PHASE-1C-CLICK-MATCHING-BRIEF.md

Also follow stack/rules from:
- pagebanao-project/04-TECH-STACK.md
- pagebanao-project/05-DATABASE-SCHEMA.md
- pagebanao-project/06-API-AND-FLOWS.md

Do only Phase 1C. Do not build Meta CAPI sending (1D).
After implementation give: files changed, env vars, migration/DB commands, manual test checklist, and any assumptions.
```

---

## 1) Prerequisites (1A + 1B done)

Phase 1A:
- Public page `/p/[slug]` works
- Basic view/click counting exists
- Tracking script is injected on public pages

Phase 1B:
- `telegram_connections`, `tracking_configs`, `join_events` tables exist
- Bot test + webhook set works
- Webhook receives `chat_join_request` and stores `join_events` (RECEIVED)

If 1A/1B not stable, fix them first.

---

## 2) Scope

### Build now (Phase 1C)
- Extend/confirm `click_events` table
- Public click endpoint: create click record + generate unique Telegram invite link
- Update tracking script to use tracked invite link flow
- Match Telegram `chat_join_request` webhook to `click_event` using invite link
- Update join event status (`MATCHED`, `UNMATCHED`, `DUPLICATE`)
- Optional auto-approve join request (`approveChatJoinRequest`)
- Update page counters safely (clicks, joins)
- Show matched/unmatched status in tracking/analytics UI

### Do NOT build now
- Meta CAPI send/test (Phase 1D)
- Drag-drop builder/templates
- Billing/custom domain

---

## 3) Database — `click_events` (full model for 1C)

> Agar 1A mein simple `click_events` bana tha, to usko is structure tak extend karo.

```prisma
model ClickEvent {
  id                String   @id @default(uuid())
  pageId            String
  page              Page     @relation(fields: [pageId], references: [id], onDelete: Cascade)

  trackingConfigId  String?
  trackingConfig    TrackingConfig? @relation(fields: [trackingConfigId], references: [id], onDelete: SetNull)

  clickToken        String   @unique   // our internal tracking id
  visitorId         String?            // anonymous browser id (cookie/localStorage)
  originalUrl       String?            // original telegram link from page

  // Telegram invite link generated for this click
  inviteLink        String?  @unique
  inviteLinkName    String?

  // Meta/fb attribution (needed in 1D)
  fbclid            String?
  fbp               String?
  fbc               String?

  // basic context
  ipAddress         String?
  userAgent         String?
  referrer          String?
  utmSource         String?
  utmMedium         String?
  utmCampaign       String?

  status            ClickEventStatus @default(CREATED)
  matchedJoinEventId String? @unique

  createdAt         DateTime @default(now())

  joinEvent         JoinEvent? @relation("ClickJoinMatch")

  @@index([pageId])
  @@index([trackingConfigId])
  @@index([createdAt])
  @@index([inviteLinkName])
}

enum ClickEventStatus {
  CREATED
  INVITE_CREATED
  OPENED
  MATCHED
  FAILED
}
```

### Update `join_events` relation (for 1C matching)

Make sure `join_events` has:
```prisma
clickEventId  String? @unique
clickEvent    ClickEvent? @relation("ClickJoinMatch", fields: [clickEventId], references: [id], onDelete: SetNull)
```

Also add `joinEvent JoinEvent?` reverse relation in `ClickEvent` as shown above.

### Update `tracking_configs`
Add relation:
```prisma
clickEvents ClickEvent[]
```

### Update `pages`
Add relation:
```prisma
clickEvents ClickEvent[]
```

**Important:** Run Prisma migration/db push after schema changes.

---

## 4) Core Flow (exact)

### Step A — Visitor clicks Telegram button/link on `/p/[slug]`
Tracking script should:
1. Detect click on Telegram link (`t.me`, `telegram.me`, `tg://`) or `data-pb-track="telegram-join"`
2. `preventDefault()`
3. Read/create anonymous `visitorId` (localStorage/cookie)
4. Collect `fbp`, `fbc`, `fbclid` from cookie/query if available
5. Call `POST /api/track/click`
6. If response has `inviteLink`, redirect browser to it
7. If API fails, fallback to original Telegram URL (do not break user experience)

### Step B — `POST /api/track/click`
Request:
```json
{
  "pageId": "uuid",
  "slug": "my-page",
  "visitorId": "anon_...",
  "originalUrl": "https://t.me/+abc...",
  "fbclid": "...",
  "fbp": "...",
  "fbc": "...",
  "utmSource": "...",
  "utmMedium": "...",
  "utmCampaign": "...",
  "referrer": "..."
}
```

Server logic:
1. Validate page exists, is published.
2. Load tracking config + telegram connection.
3. Create `clickToken` (random safe token, e.g. `pb_<nanoid>`).
4. Save `click_events` row (status=CREATED).
5. Increment page `clicks_count` (and daily stat if used) **once per click event**.
6. If tracking config is active and telegram connection is ready:
   - decrypt bot token
   - call Telegram `createChatInviteLink`:
     ```json
     {
       "chat_id": "<channelId>",
       "creates_join_request": true,
       "name": "pb_<shortToken>"
     }
     ```
   - get returned `invite_link`
   - update click_event: `inviteLink`, `inviteLinkName`, status=`INVITE_CREATED`
   - return `{ "ok": true, "inviteLink": "<unique invite link>", "clickToken": "..." }`
7. If invite link creation fails:
   - mark click_event status=`FAILED` with log/error (store in logs if you have)
   - fallback to `trackingConfig.defaultInviteLink` or `originalUrl`
   - return `{ "ok": true, "inviteLink": "<fallback>", "fallback": true }`

**Response must always give a usable link** when possible (do not break user flow).

### Step C — Telegram sends `chat_join_request` to webhook
Webhook payload includes (important fields):
- `update_id`
- `chat_join_request.chat.id`
- `chat_join_request.from.id / username / first_name / last_name`
- `chat_join_request.invite_link.invite_link`
- `chat_join_request.invite_link.name`
- `chat_join_request.date`

### Step D — Webhook matching logic (update 1B handler)

Inside webhook handler, when `chat_join_request` is present:
1. Verify secret (already in 1B).
2. Idempotency check by `telegramUpdateId` (already in 1B).
3. Extract invite link URL and invite link name.
4. Try to find matching `click_event`:
   - first by exact `inviteLink` URL match
   - optional fallback by `inviteLinkName`
5. Load related tracking config/page.
6. Determine if duplicate/repeat:
   - If `countRepeatJoins` is OFF and there is already a matched/approved join for same `trackingConfigId + telegramUserId` (or same click/page rule), mark as `DUPLICATE`.
7. Create `join_event` row:
   - status = `MATCHED` if click found, else `UNMATCHED`
   - link `clickEventId`, `pageId`, `trackingConfigId`, `telegramConnectionId`
   - store telegram user/chat/invite info + raw payload
8. If matched:
   - update click_event status = `MATCHED`, `matchedJoinEventId`
   - increment page `joins_count` only for non-duplicate matched joins
9. If `autoApproveJoin` is ON and event is not duplicate:
   - call Telegram `approveChatJoinRequest`
   - on success set join_event status = `APPROVED` (or keep MATCHED but store approved flag/log; simplest: APPROVED)
   - on failure keep join record and store `lastError`/log
10. Return 200 OK.

**Never crash webhook.** Always return 200 for valid Telegram requests after handling.

---

## 5) Telegram API calls (server-side only)

### A) `createChatInviteLink` (NEW in 1C)
`POST https://api.telegram.org/bot<BOT_TOKEN>/createChatInviteLink`

Body:
```json
{
  "chat_id": "-1001234567890",
  "name": "pb_ab12cd34",
  "creates_join_request": true
}
```

Notes:
- `name` max length is limited (keep short, <= 32 chars).
- Bot must be admin with invite rights.
- Response includes `result.invite_link`.

### B) `approveChatJoinRequest` (NEW in 1C)
`POST https://api.telegram.org/bot<BOT_TOKEN>/approveChatJoinRequest`

Body:
```json
{
  "chat_id": "-1001234567890",
  "user_id": 123456789
}
```

Only call when `autoApproveJoin` is true.

### Existing from 1B
- `getMe`
- `setWebhook`
- (optional) `getWebhookInfo`

---

## 6) API/Code changes

### Update: `POST /api/track/click`
Implement full logic above.

### Update: `POST /api/telegram/webhook/[connectionId]`
Add matching + optional auto-approve.

### Update: `GET /api/analytics/[pageId]`
Return:
```json
{
  "views": 0,
  "clicks": 0,
  "joinRequests": 0,
  "confirmedJoins": 0,
  "matchedJoins": 0,
  "unmatchedJoins": 0,
  "duplicateJoins": 0,
  "recentJoinEvents": [ ... ]
}
```

### Update: Tracking UI (`/app/pages/[id]/tracking`)
Add:
- `autoApproveJoin` toggle
- `countRepeatJoins` toggle
- Recent join events table columns: time, user, status, matched click token (short), invite link name
- Simple funnel summary: Views -> Clicks -> Join Requests -> Confirmed Joins

---

## 7) Frontend Tracking Script (important)

The script injected on public pages should work for HTML-mode pages.

Minimum behavior:
```js
// pseudo
document.addEventListener('click', async (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  const href = a.getAttribute('href') || '';
  const isTelegram = /t\.me\/|telegram\.me\/|tg:\/\//i.test(href) || a.dataset.pbTrack === 'telegram-join';
  if (!isTelegram) return;

  e.preventDefault();
  try {
    const res = await fetch('/api/track/click', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({...}) });
    const data = await res.json();
    window.location.href = data.inviteLink || href;
  } catch (err) {
    window.location.href = href; // fallback
  }
});
```

Also keep view tracking (1A) working.

**Do not break normal non-Telegram links.**

---

## 8) Security & Reliability Rules

- Bot token decrypted server-side only.
- Validate page ownership for all settings APIs.
- Public click endpoint: validate page exists + published; rate-limit basic if possible.
- Webhook secret required.
- Idempotent webhook handling.
- If Telegram API fails, do not crash request; use fallback link.
- Do not count duplicate joins in `joins_count` when repeat is disabled.

---

## 9) Manual Test Checklist (Phase 1C)

### Pre-check
- [ ] 1A and 1B working
- [ ] Bot is admin in channel
- [ ] Channel has "Approve new members" ON
- [ ] App deployed on public HTTPS URL

### Click flow
- [ ] Open published landing page
- [ ] Click Telegram button/link
- [ ] Browser goes to Telegram invite link (unique link)
- [ ] `click_events` row created
- [ ] `inviteLink` saved in click event

### Join matching
- [ ] Send join request in Telegram
- [ ] Webhook receives `chat_join_request`
- [ ] `join_events` row created with status MATCHED/APPROVED
- [ ] `join_event.clickEventId` is filled
- [ ] click_event marked MATCHED

### Counters/UI
- [ ] Dashboard clicks increase
- [ ] Dashboard confirmed joins increase
- [ ] Tracking page shows recent join with MATCHED status
- [ ] Unmatched join (if any) shows UNMATCHED, not crash

### Repeat/duplicate
- [ ] Same Telegram user joins again (test scenario) -> behavior follows `countRepeatJoins` setting
- [ ] Duplicate webhook update does not create duplicate DB row

### Auto-approve
- [ ] If autoApproveJoin ON, join request gets approved
- [ ] If OFF, request stays pending (but event still recorded)

### Fallback
- [ ] If invite creation fails, user still gets fallback Telegram link (no broken button)

---

## 10) Common mistakes to avoid

1. **Matching by time only** — unreliable. Use invite link match.
2. **No fallback link** — user click breaks. Always fallback.
3. **Double-counting clicks** — count once per track/click API call (define rule clearly).
4. **Double-counting joins** — use idempotency + repeat setting.
5. **Webhook not returning 200** — Telegram retries.
6. **Leaking bot token** — never.
7. **Building Meta CAPI now** — don't (Phase 1D).

---

## 11) Output expected from Gemini after Phase 1C

Gemini should report:
1. Files changed
2. DB migration/prisma commands
3. Any env vars added
4. How to test click -> unique invite -> join request -> matched
5. Known limitations
