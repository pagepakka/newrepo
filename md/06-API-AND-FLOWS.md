# 06 — API & Flows (Kaise System Kaam Karega)

> Ye file system ke main flows samjhati hai. Gemini ko ye dene se logic clear rahega.

---

## 1) Main User Flows

### Flow A — Marketer page banata hai (Phase 1)
1. User signup/login karta hai.
2. Dashboard mein "Create Page" click karta hai.
3. Template choose karta hai (ya blank).
4. Builder khulta hai — blocks edit karta hai.
5. Save Draft karta hai.
6. Publish karta hai.
7. System slug generate/check karta hai.
8. Public URL milta hai: `https://app.com/p/my-page`
9. User link copy karke Meta ads mein use karta hai.

### Flow B — Visitor page dekhta hai aur click karta hai (Phase 1A/1C)
1. Visitor `/p/my-page` kholta hai.
2. Server page data fetch karta hai.
   - **HTML mode (Phase 1A):** saved HTML render hota hai + tracking script inject hota hai.
   - **Block mode (Phase 2):** page JSON se blocks render hote hain.
3. View event record hota hai (1 per session/page load — basic dedup).
4. Visitor "Join Telegram" button/link click karta hai.
5. Click event record hota hai.
6. (Phase 1A) Direct Telegram link khulta hai.
7. (Phase 1C) Server unique invite link banata hai aur wahi khulta hai (real join matching ke liye).

### Flow C — Real Telegram Join Tracking (Phase 2, CORE FLOW)

**Setup (one time per channel/page):**
1. Marketer Telegram par bot banata hai (@BotFather se).
2. App mein bot token paste karta hai.
3. App `getMe` call karke bot verify karta hai.
4. Marketer bot ko apne channel ka admin banata hai (join request approve permission ke saath).
5. App webhook set karta hai:
   - `setWebhook` URL = `https://<app-domain>/api/telegram/webhook/<connectionId>?secret=<webhook_secret>`
6. Marketer page ko is connection se link karta hai.
7. Meta Pixel ID + CAPI Access Token dalta hai.
8. Event name select karta hai (Subscribe/Lead/CompleteRegistration).

**Runtime (har visitor):**
1. Visitor landing page par "Join Telegram" click karta hai.
2. Frontend `POST /api/track/click` bhejta hai:
   ```json
   {
     "pageId": "...",
     "slug": "my-page",
     "visitorId": "anon_xxx",
     "fbp": "...",
     "fbc": "...",
     "fbclid": "...",
     "utmSource": "...",
     "ref": "..."
   }
   ```
3. Server:
   - page + tracking config validate karta hai
   - `click_token` banata hai
   - Telegram `createChatInviteLink` call karta hai:
     - `chat_id` = channel id
     - `creates_join_request` = true
     - `name` = short tracking name (e.g. `pb_<clickTokenPrefix>`)
   - `click_events` row save karta hai (invite_link + click_token + fb data)
   - response deta hai: `{ "inviteLink": "https://t.me/+..." }`
4. Frontend us invite link ko open karta hai.
5. Visitor Telegram mein "Request to Join" karta hai.
6. Telegram Bot API webhook hit karta hai:
   - update type: `chat_join_request`
   - payload mein `chat`, `from`, `invite_link`, `date` hota hai
7. Server webhook handler:
   - secret verify karta hai
   - `invite_link` se matching `click_event` dhoondta hai
   - `join_events` row banata hai (status MATCHED)
   - duplicate/repeat check karta hai
   - agar `auto_approve_join` on hai to `approveChatJoinRequest` call karta hai
   - agar Meta config hai to CAPI event bhejta hai
   - `conversion_logs` row save karta hai
   - page counters update karta hai
8. Dashboard mein "Real Joins" badhta hai.

### Flow D — Meta CAPI Event Send (Phase 2)
Trigger: confirmed join event.

Server Meta Graph API ko POST karta hai:
`https://graph.facebook.com/v20.0/<PIXEL_ID>/events?access_token=<TOKEN>`

Payload (conceptual):
```json
{
  "data": [
    {
      "event_name": "Subscribe",
      "event_time": 1733836200,
      "event_id": "join_<joinEventId>",
      "action_source": "website",
      "event_source_url": "https://app.com/p/my-page",
      "user_data": {
        "client_ip_address": "...",
        "client_user_agent": "...",
        "fbp": "...",
        "fbc": "..."
      },
      "custom_data": {
        "page_slug": "my-page",
        "channel": "telegram"
      }
    }
  ],
  "test_event_code": "TEST12345" 
}
```

**Notes:**
- `test_event_code` sirf testing mein bhejna. Production mein hata dena.
- `event_id` unique hona chahiye (dedup ke liye). Join event id use karo.
- Meta ke latest CAPI docs follow karna (Gemini se bolo: "Meta CAPI latest format follow karo, event_id dedup zaroori hai").
- Agar token/pixel galat ho to error log karo, app crash mat karo.

---

## 2) API Endpoints (MVP)

### Auth
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/signup` | Create account |
| POST | `/api/auth/[...nextauth]` | NextAuth handlers |
| POST | `/api/auth/logout` | Logout (optional, NextAuth handles) |

### Pages
| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| GET | `/api/pages` | List my pages | Yes |
| POST | `/api/pages` | Create page (blank or from template) | Yes |
| GET | `/api/pages/:id` | Get one page | Yes |
| PUT | `/api/pages/:id` | Update page (content, slug, seo, status) | Yes |
| DELETE | `/api/pages/:id` | Delete page | Yes |
| POST | `/api/pages/:id/duplicate` | Duplicate page | Yes |

### Public
| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| GET | `/p/:slug` | Public page render (SSR) | No |
| POST | `/api/track/view` | Record page view | No (public) |
| POST | `/api/track/click` | Record click + create invite link | No (public) |

### Templates
| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| GET | `/api/templates` | List active templates | Optional |

### Telegram / Tracking (Phase 2)
| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| POST | `/api/telegram/connect` | Save bot token + verify + set webhook | Yes |
| POST | `/api/telegram/test` | Test bot/channel connection | Yes |
| POST | `/api/telegram/webhook/:connectionId` | Telegram webhook receiver | No (Telegram calls it) |
| GET | `/api/tracking/:pageId` | Get tracking config for page | Yes |
| PUT | `/api/tracking/:pageId` | Save tracking config | Yes |
| POST | `/api/tracking/:pageId/test-meta` | Send Meta test event | Yes |

### Analytics
| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| GET | `/api/analytics/:pageId` | Get page stats + recent events | Yes |

---

## 3) Public Page Render Strategy

**Recommended:** Server-side render (Next.js server component) using page JSON from DB.

- Fast first load
- SEO friendly
- No builder JS shipped to visitor
- Only small JS for: view ping + join button click tracking

**Block renderer:**
- `BlockRenderer` component maps `block.type` to a React component.
- Each block component is simple and mobile-first.

Example:
```ts
switch(block.type) {
  case 'hero': return <HeroBlock {...block.props} />;
  case 'telegram_button': return <TelegramButtonBlock {...block.props} pageId={page.id} />;
  case 'faq': return <FaqBlock {...block.props} />;
  ...
}
```

---

## 4) Telegram Webhook — Important Details

### Webhook security
- Use a secret in URL: `/api/telegram/webhook/:connectionId?secret=...`
- Verify secret matches DB.
- Optionally also verify Telegram secret token header if used.

### Updates to handle
- `chat_join_request` — main one (real join request)

### Idempotency
Telegram can send retries. Use unique constraint / check:
- same `update_id` (if stored) OR
- same (`telegram_user_id` + `chat_id` + recent time window / invite link) => treat as duplicate.

### Matching join request to click
Primary method:
- `chat_join_request.invite_link.invite_link` matches `click_events.invite_link`
- Also check `invite_link.name` if needed

Fallback:
- mark as UNMATCHED and show in dashboard ("Join request received but not matched to a click")

### Auto-approve
If `auto_approve_join` is true:
- call `approveChatJoinRequest` after recording event
- if it fails, still keep join record and log error

---

## 5) Meta CAPI — Important Details

- Send from server only.
- Never expose access token to browser.
- Use `event_id` = stable unique ID (e.g. `join_${joinEvent.id}`) for dedup.
- Include `action_source: "website"`.
- Include `event_source_url` = public landing page URL.
- Include `client_user_agent` and `client_ip_address` when available (helps match quality).
- Include `fbp` / `fbc` when captured.
- Log full response for debugging.
- Handle errors gracefully (do not break join flow if Meta fails).

---

## 6) Basic Security Rules

- Auth required for all `/api/pages*`, `/api/tracking*`, `/api/analytics*` (except public track endpoints).
- Every DB query must be scoped to logged-in `user_id`.
- Public track endpoints must validate page exists + is published.
- Rate limit `/api/track/*` (basic).
- Sanitize/validate slug (lowercase, letters/numbers/hyphen).
- Do not return secrets in API responses.
- Use HTTPS in production (Vercel gives this).

---

## 7) Analytics Counting Rules (MVP)

- **View:** count when public page loads (basic). Optional: dedupe by visitorId+page+time window (e.g. 30 min).
- **Click:** count when join button click is tracked.
- **Join request:** count when Telegram webhook receives `chat_join_request`.
- **Confirmed join:** matched join request (and/or approved). For MVP, treat matched join request as confirmed.
- **Meta sent:** CAPI call returned success.

Dashboard should clearly show:
`Views -> Clicks -> Join Requests -> Confirmed Joins -> Meta Events Sent`
Ye funnel hi product ka main value dikhata hai.
