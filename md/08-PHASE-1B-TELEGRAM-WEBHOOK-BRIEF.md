# 08 — Phase 1B Brief (Telegram Bot Connect + Webhook / Real Join Capture)

> **Brand:** PagePakka  
> **Phase:** 1B (Smart Tracking part 1)  
> **Goal:** Telegram bot connect ho, webhook set ho, aur `chat_join_request` updates hamare system mein capture ho jayein.
> 
> **Is phase ke baad kya hoga:** Real join request DB mein dikhegi.  
> **Is phase mein kya NAHI hoga:** Click-to-join matching (1C) aur Meta CAPI (1D) abhi nahi.

---

## 0) Gemini ko kaise dena hai (credit save)

Antigravity/Gemini mein pehle `PROMPT 0` (file `07-GEMINI-PROMPT-PACK.md` se) do, phir ye message do:

```text
Build Phase 1B only. Follow this file strictly:
- pagebanao-project/08-PHASE-1B-TELEGRAM-WEBHOOK-BRIEF.md

Also follow stack/rules from:
- pagebanao-project/04-TECH-STACK.md
- pagebanao-project/05-DATABASE-SCHEMA.md
- pagebanao-project/06-API-AND-FLOWS.md

Do only Phase 1B. Do not build click-to-join matching (1C) and do not build Meta CAPI (1D).
After implementation give: files changed, env vars, migration commands, deploy/webhook test steps, manual test checklist.
```

Agar Gemini plan maange to theek hai, lekin code likhne se pehle use isi file ko source of truth maanna chahiye.

---

## 1) Prerequisites (Phase 1A already done)

Phase 1A se ye cheezein already honi chahiye:
- Next.js app running
- Auth working
- `users` and `pages` tables exist
- Dashboard + HTML page create/publish working
- Public page `/p/[slug]` working

Agar Phase 1A stable nahi hai, to pehle 1A fix karo.

---

## 2) Scope

### Build now (Phase 1B)
- DB tables: `telegram_connections`, `tracking_configs`, `join_events` (and `conversion_logs` table can be created now as empty/future-ready, optional)
- Tracking settings UI: `/app/pages/[id]/tracking`
- Save Telegram bot token + channel info
- Test bot (`getMe`)
- Set webhook (`setWebhook`)
- Webhook receiver: `/api/telegram/webhook/[connectionId]`
- Parse + store `chat_join_request` updates
- Show recent join events in tracking page
- Basic error/status display

### Do NOT build now
- Unique invite link creation per click (Phase 1C)
- Click-to-join matching (Phase 1C)
- Auto-approve logic (Phase 1C; can add field now, but do not wire full flow)
- Meta CAPI sending (Phase 1D)
- Billing/custom domain/templates/drag-drop

---

## 3) Database (Prisma) — add these models

> Use UUID ids, createdAt/updatedAt. Keep names consistent.

### `telegram_connections`
```prisma
model TelegramConnection {
  id                  String   @id @default(uuid())
  userId              String
  user                User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  label               String?
  botTokenEncrypted   String   // NEVER return to frontend
  botUsername         String?
  botId               String?
  channelId           String?  // e.g. -1001234567890
  channelUsername     String?  // optional @username
  channelTitle        String?
  defaultInviteLink   String?  // fallback invite link

  webhookSecret       String   @unique
  webhookUrl          String?
  webhookSet          Boolean  @default(false)
  status              TelegramConnectionStatus @default(PENDING)
  lastError           String?
  lastCheckedAt       DateTime?

  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt

  trackingConfigs     TrackingConfig[]

  @@index([userId])
}

enum TelegramConnectionStatus {
  PENDING
  ACTIVE
  ERROR
}
```

### `tracking_configs`
```prisma
model TrackingConfig {
  id                    String   @id @default(uuid())
  userId                String
  user                  User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  pageId                String   @unique
  page                  Page     @relation(fields: [pageId], references: [id], onDelete: Cascade)

  telegramConnectionId  String?
  telegramConnection    TelegramConnection? @relation(fields: [telegramConnectionId], references: [id], onDelete: SetNull)

  isTrackingEnabled     Boolean  @default(false)
  mode                  TrackingMode @default(PAGE_AND_TRACKING)

  // Phase 1D fields (can exist now, but not used in 1B)
  metaPixelId               String?
  metaAccessTokenEncrypted  String?
  metaTestEventCode         String?
  metaEventName             MetaEventName @default(Subscribe)
  countRepeatJoins          Boolean @default(false)
  autoApproveJoin           Boolean @default(true)

  createdAt             DateTime @default(now())
  updatedAt             DateTime @updatedAt

  joinEvents            JoinEvent[]

  @@index([userId])
  @@index([telegramConnectionId])
}

enum TrackingMode {
  PAGE_AND_TRACKING
  TRACKING_ONLY
}

enum MetaEventName {
  Subscribe
  Lead
  CompleteRegistration
}
```

### `join_events`
```prisma
model JoinEvent {
  id                 String   @id @default(uuid())
  userId             String?
  user               User?    @relation(fields: [userId], references: [id], onDelete: SetNull)

  pageId             String?
  page               Page?    @relation(fields: [pageId], references: [id], onDelete: SetNull)

  trackingConfigId   String?
  trackingConfig     TrackingConfig? @relation(fields: [trackingConfigId], references: [id], onDelete: SetNull)

  telegramConnectionId String?
  telegramConnection   TelegramConnection? @relation(fields: [telegramConnectionId], references: [id], onDelete: SetNull)

  // Phase 1C will fill this:
  clickEventId       String?

  telegramUpdateId   String?  @unique  // for idempotency (if present)
  telegramUserId     String?
  telegramUsername   String?
  telegramFirstName  String?
  telegramLastName   String?

  chatId             String?
  chatTitle          String?
  chatUsername       String?

  inviteLink         String?
  inviteLinkName     String?

  status             JoinEventStatus @default(RECEIVED)
  isRepeat           Boolean @default(false)
  rawPayload         Json?

  createdAt          DateTime @default(now())

  @@index([pageId])
  @@index([trackingConfigId])
  @@index([telegramConnectionId])
  @@index([telegramUserId])
  @@index([createdAt])
}

enum JoinEventStatus {
  RECEIVED
  MATCHED
  APPROVED
  UNMATCHED
  DUPLICATE
  FAILED
}
```

### Also update existing models (relations)
Add relations in `User`, `Page`:
- `User`: `telegramConnections TelegramConnection[]`, `trackingConfigs TrackingConfig[]`, `joinEvents JoinEvent[]`
- `Page`: `trackingConfig TrackingConfig?`, `joinEvents JoinEvent[]`

> **Note:** `clickEventId` matching will be used in Phase 1C. Keep field now.

---

## 4) Environment Variables

Add to `.env`:

```env
# existing
NEXT_PUBLIC_APP_URL=https://your-deployed-app.vercel.app
DATABASE_URL=...
NEXTAUTH_URL=...
NEXTAUTH_SECRET=...

# NEW (Phase 1B)
APP_ENCRYPTION_KEY=replace-with-32-byte-random-secret
```

**Use `APP_ENCRYPTION_KEY`** to encrypt/decrypt bot token before saving in DB.
- If crypto setup is too complex for MVP, minimum acceptable: store token server-side only and NEVER return it in any API response. But prefer encryption.

---

## 5) Telegram API calls needed (server-side only)

Base URL: `https://api.telegram.org/bot<BOT_TOKEN>/<METHOD>`

### A) Test bot
`GET getMe`
- Use when user clicks "Test Bot"
- Success means token is valid
- Save `botUsername`, `botId`

### B) Set webhook
`POST setWebhook`
Body (JSON):
```json
{
  "url": "https://YOUR_DOMAIN/api/telegram/webhook/<connectionId>?secret=<webhookSecret>",
  "allowed_updates": ["chat_join_request"],
  "drop_pending_updates": false
}
```
- Save `webhookSet=true`, `webhookUrl`
- On failure, save `status=ERROR`, `lastError`

### C) (Optional but useful) Get webhook info
`GET getWebhookInfo`
- Useful for debug/status display

### D) Phase 1C later (not now)
- `createChatInviteLink`
- `approveChatJoinRequest`

---

## 6) API Routes (Phase 1B)

All routes must be server-side. Auth required except webhook.

### 1. `GET /api/tracking/[pageId]`
**Auth:** required (owner only)
**Returns:** tracking config + telegram connection (safe fields only) + recent join events

Response example:
```json
{
  "trackingConfig": {
    "id": "...",
    "pageId": "...",
    "isTrackingEnabled": true,
    "mode": "PAGE_AND_TRACKING",
    "metaPixelId": null,
    "metaEventName": "Subscribe",
    "countRepeatJoins": false,
    "autoApproveJoin": true
  },
  "telegramConnection": {
    "id": "...",
    "label": "My Channel Bot",
    "botUsername": "mybot",
    "channelId": "-1001234567890",
    "channelUsername": "mychannel",
    "defaultInviteLink": "https://t.me/+abc...",
    "webhookSet": true,
    "status": "ACTIVE",
    "lastError": null,
    "hasToken": true
  },
  "recentJoinEvents": [
    {
      "id": "...",
      "telegramUserId": "123",
      "telegramUsername": "user1",
      "status": "RECEIVED",
      "createdAt": "..."
    }
  ]
}
```

**Never return:** `botTokenEncrypted`, raw bot token, Meta access token.

### 2. `POST /api/tracking/[pageId]`
**Auth:** required (owner only)
**Purpose:** create/update tracking config and telegram connection

Request example:
```json
{
  "isTrackingEnabled": true,
  "label": "Main Channel Bot",
  "botToken": "123456:ABC... (optional when updating existing)",
  "channelId": "-1001234567890",
  "channelUsername": "@mychannel",
  "defaultInviteLink": "https://t.me/+abc...",
  "autoApproveJoin": true,
  "countRepeatJoins": false
}
```

Rules:
- If `botToken` provided: encrypt and save.
- If no token provided on update: keep existing encrypted token.
- Create `webhookSecret` if missing.
- Upsert tracking config for page.

### 3. `POST /api/telegram/test`
**Auth:** required
**Purpose:** test bot token / connection

Request:
```json
{
  "botToken": "123456:ABC...", 
  "channelId": "-1001234567890"
}
```
(allow using saved token if `connectionId`/`pageId` passed and botToken omitted)

Response:
```json
{
  "ok": true,
  "bot": { "id": "123", "username": "my_bot", "name": "My Bot" }
}
```

### 4. `POST /api/telegram/set-webhook`
**Auth:** required
Request:
```json
{ "pageId": "..." }
```
Server behavior:
- load tracking config + telegram connection
- decrypt token
- compute webhook URL: `${NEXT_PUBLIC_APP_URL}/api/telegram/webhook/${connectionId}?secret=${webhookSecret}`
- call Telegram `setWebhook`
- update DB status

Response:
```json
{ "ok": true, "webhookUrl": "https://.../api/telegram/webhook/... ?secret=..." }
```
(UI can hide secret in display; show masked URL)

### 5. `POST /api/telegram/webhook/[connectionId]`
**Auth:** NO (Telegram calls this)
**Purpose:** receive Telegram updates

Validation:
- find connection by `connectionId`
- verify `secret` query param matches `webhookSecret`
- if invalid: return 401

Handler logic:
```text
1. Parse JSON body
2. Read update_id
3. If update has chat_join_request:
   - extract: chat.id/title/username, from.id/username/first_name/last_name, invite_link.invite_link, invite_link.name, date
   - find tracking config linked to this telegram connection
   - create join_event (status=RECEIVED)
   - store rawPayload
4. If no chat_join_request: ignore safely
5. Return 200 OK quickly
```

Idempotency:
- if `telegramUpdateId` already exists, do not create duplicate row (return 200)
- also consider safe fallback unique check if needed

**Important:** Always return 200 to Telegram after processing/ignoring valid request, otherwise Telegram retries repeatedly.

### 6. `GET /api/analytics/[pageId]` (update existing)
Include tracking stats:
- views, clicks
- joinRequests (count join_events)
- confirmedJoins (MATCHED/APPROVED; in 1B may be 0)
- recent join events

---

## 7) UI Spec — `/app/pages/[id]/tracking`

Simple page (no fancy design needed). Sections:

### Section A: Tracking Status
- Page name
- Tracking enabled toggle
- Public page URL

### Section B: Telegram Connection
Fields:
- Label (optional)
- Bot Token (password input)
- Channel ID (e.g. `-1001234567890`)
- Channel Username (optional)
- Default Invite Link (optional for now)

Buttons:
- **Save Settings**
- **Test Bot**
- **Set Webhook**

Status badges:
- Bot: Not tested / Connected / Error
- Webhook: Not set / Set / Error
- Last error message (small text)

### Section C: How to setup (helper text on same page)
Show simple instructions:
1. Telegram pe @BotFather se bot banao.
2. Bot token yahan paste karo.
3. Bot ko apne channel/group ka Admin banao.
4. Channel settings mein "Approve new members" ON ho.
5. Save karo → Test Bot → Set Webhook.

### Section D: Recent Join Events (table)
Columns:
- Time
- Telegram user (name/username/id)
- Chat
- Status (RECEIVED)
- Invite link name (if any)

Empty state: "No join requests yet."

### Section E: Meta CAPI (disabled/coming next)
Show fields but disabled with note: "Phase 1D me enable hoga" OR just hide. Better: hide in 1B to avoid confusion.

---

## 8) Security Rules (must follow)

- Bot token NEVER sent to browser after save.
- Meta token NEVER sent to browser.
- All `/api/tracking*`, `/api/telegram/test`, `/api/telegram/set-webhook` require login + page ownership check.
- Webhook endpoint validates secret.
- Do not log bot token in console.
- Use server-only env var for encryption key.
- Validate `pageId` belongs to current user.

---

## 9) Manual Test Checklist (Phase 1B)

### Setup
- [ ] App deployed on public HTTPS URL (Vercel) OR tunnel available
- [ ] Telegram bot created via @BotFather
- [ ] Bot added as admin in channel/group
- [ ] Channel has "Approve new members" enabled (for join request flow)

### App tests
- [ ] User can open `/app/pages/[id]/tracking`
- [ ] User can save bot token + channel info
- [ ] "Test Bot" returns bot username
- [ ] "Set Webhook" succeeds
- [ ] DB shows webhookSet=true

### Real Telegram test
- [ ] User sends join request to channel
- [ ] Telegram hits webhook endpoint (200 response)
- [ ] `join_events` row created in DB
- [ ] Recent Join Events table shows the request
- [ ] Repeated same update does NOT create duplicate row

### Security
- [ ] API responses do not contain bot token
- [ ] Wrong webhook secret returns 401
- [ ] Other logged-in user cannot access this page's tracking config

---

## 10) Common mistakes (Gemini ko in se bachao)

1. **Localhost webhook:** Telegram localhost ko call nahi kar sakta. Public HTTPS URL chahiye.
2. **Bot admin nahi hai:** join request updates nahi aayenge.
3. **Approve new members OFF:** `chat_join_request` nahi aayega (normal join ho jayega).
4. **Token frontend me leak:** kabhi mat karna.
5. **Webhook 500/timeout:** Telegram retry karega, duplicates aa sakte hain — idempotency zaroori hai.
6. **Secret check missing:** koi bhi fake request bhej sakta hai.
7. **Phase 1C/1D ka kaam abhi kar dena:** mat karna. Sirf 1B.

---

## 11) What Phase 1C will add (later, not now)

- On click, create unique invite link via `createChatInviteLink`
- Store `click_event`
- Match webhook `invite_link` to click_event
- Mark join as MATCHED
- Auto-approve via `approveChatJoinRequest`
- Update counters

Isliye 1B mein data structure aur webhook capture clean hona chahiye.
