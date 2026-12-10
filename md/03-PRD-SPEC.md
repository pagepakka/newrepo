# 03 — PRD / Product Spec (Gemini ke liye Main Document)

> **How to use:** Ye file Gemini/Antigravity ko do. Bolo: "Is spec ko follow karke project banao. Pehle Phase 1 banao."
> 
> **Product working name:** `PageBanao+` (placeholder — baad mein badal dena)
> **Goal:** PageBanao.com jaisa platform, lekin better UX, clean code, aur phase-by-phase build.

---

## 1) Product Overview

### What we are building
A web platform where marketers can:
1. Create mobile-first landing pages (no code, block-based builder)
2. Publish them on a public link
3. Connect Telegram channel + Meta Pixel/CAPI
4. Track **real Telegram join requests** (not just button clicks)
5. Send verified conversions to Meta via Conversions API (CAPI)
6. See analytics in a dashboard

### Primary niche (MVP)
Telegram community owners running Meta ads (India-first).

### Why this product exists
Meta Pixel counts button clicks as conversions. Many people click "Join Telegram" but never actually join. This sends bad signals to Meta and wastes ad money. Our product sends conversion only when a real Telegram join request happens.

---

## 2) User Roles

| Role | Description |
|---|---|
| **Visitor** | Public user who opens landing page from ad/link and clicks Join |
| **User (Marketer)** | Logged-in customer who creates pages, connects Telegram/Meta, sees analytics |
| **Admin** | Platform owner (us). Manages users, plans, templates, support flags |

---

## 3) MVP Scope (updated as per confirmed decision)

### Phase 1A (must build first)
- Auth (signup/login/logout)
- Dashboard (list/create/edit/duplicate/delete pages)
- **HTML landing page creator** (paste/edit HTML code, page name, slug, SEO)
- Publish + public page hosting on slug (`/p/[slug]`)
- Basic analytics (views, clicks)

### Phase 1B (day-1 tracking, part 1)
- Telegram bot connect + webhook setup
- Join request webhook capture + logs

### Phase 1C (day-1 tracking, part 2)
- Click tracking + unique invite link generation
- Join-to-click matching
- Auto-approve (optional)

### Phase 1D (day-1 tracking, part 3)
- Meta CAPI event sending
- Event delivery logs + test event

### Phase 2 (later)
- Ready-made templates
- Drag-and-drop block builder
- Keep HTML mode as "advanced mode"

### Phase 3 (later)
- Razorpay billing + plan limits
- Custom domain
- Admin panel
- Tracking-only script mode

---

## 4) Pages / Screens (Web App)

### Public (no login)
- `/` — Marketing homepage (hero, how it works, features, pricing, FAQ, CTA)
- `/login` — Login
- `/signup` — Signup
- `/p/:slug` — Public landing page (visitor view)
- `/terms`, `/privacy` — basic legal pages

### App (login required)
- `/app` — Dashboard (pages list + stats summary)
- `/app/pages/new` — Choose template / start blank
- `/app/pages/:id/edit` — Builder
- `/app/pages/:id/analytics` — Page analytics
- `/app/pages/:id/tracking` — Telegram + Meta tracking setup
- `/app/settings` — Profile, plan info
- `/app/billing` — Plan upgrade (Phase 3)

### Admin (admin only)
- `/admin` — Overview
- `/admin/users` — Users list
- `/admin/pages` — Pages list
- `/admin/templates` — Template management (optional)

---

## 5) Functional Requirements

### 5.1 Authentication
- Signup with name, email, password
- Login with email, password
- Logout
- Session persistence
- Password reset (Phase 3, but keep DB field ready)
- Basic validation (email format, min password length)

**Acceptance criteria**
- User can create account and log in
- Protected routes redirect to login
- User sees only their own pages

### 5.2 Dashboard
- Show list of user's pages (name, slug, status, views, clicks, joins, updated date)
- Actions: Create, Edit, Duplicate, Delete, Copy public link
- Show plan usage (e.g. "2/3 pages used") — can be static in Phase 1
- Empty state when no pages

**Acceptance criteria**
- CRUD works
- Duplicate creates a new page copy with new slug
- Delete asks confirmation

### 5.3A Page Creator — HTML Mode (Phase 1A, PRIMARY for MVP)

This is the first version (fast to build, gives full control).

#### HTML mode fields
- Page name (internal)
- Slug
- SEO title / description
- **HTML content** (main field) — user pastes full HTML
- Optional: separate CSS/JS fields (or keep single HTML)
- Status: draft/published

#### How rendering works
- Public route `/p/[slug]` loads page from DB.
- Server renders the saved HTML as the page body/content.
- System auto-injects a small tracking script before `</body>` (for view/click tracking and Telegram smart-link flow).
- If user HTML already includes `<html>/<head>/<body>`, handle gracefully (render as full document or extract body; pick one simple approach and be consistent).

#### Tracking compatibility (important)
- Any Telegram link/button (`https://t.me/...`, `tg://...`) should be trackable.
- Recommended: tracking script listens for clicks on Telegram links and routes them through `/api/track/click` to get a unique invite link.
- Also support `data-pb-track="telegram-join"` attribute for explicit tracking.

#### Acceptance criteria
- User can paste HTML, save, publish, and open public URL.
- Mobile viewport works.
- Telegram links on the page are tracked.

### 5.3B Page Builder — Block/Drag-Drop (Phase 2, LATER)

#### Builder layout
- Left: block list / add block
- Center: live canvas preview (mobile-first)
- Right: selected block settings

#### MVP blocks
1. **Hero** — headline, subtext, image, CTA button
2. **Heading** — text, size, align
3. **Text/Paragraph** — rich-ish plain text
4. **Image** — image URL/upload, alt, link
5. **Telegram Join Button** — button text, Telegram link (or connected channel), style
6. **Button** — text, URL, style
7. **Video** — YouTube/embed URL
8. **FAQ** — list of Q&A
9. **Testimonials** — list of name + text
10. **Social Links** — Telegram/WhatsApp/Instagram/YouTube
11. **Spacer/Divider**
12. **Footer** — small text/links

#### Builder actions
- Add block
- Select block
- Edit block settings
- Reorder blocks (up/down; drag-drop nice-to-have)
- Delete block
- Save draft (auto-save nice-to-have)
- Preview
- Publish / Unpublish
- Set slug
- Set SEO (title, description, OG image)

#### Page data model (important)
Store page content as JSON:
```json
{
  "version": 1,
  "theme": { "primaryColor": "#16a34a", "font": "Inter", "background": "#ffffff" },
  "blocks": [
    { "id": "b1", "type": "hero", "props": { "headline": "...", "subtext": "...", "buttonText": "Join Telegram", "buttonUrl": "https://t.me/...", "imageUrl": "..." } },
    { "id": "b2", "type": "faq", "props": { "items": [{"q":"...","a":"..."}] } }
  ]
}
```
This makes templates, rendering, and AI generation easy later.

**Acceptance criteria**
- User can build a page with at least hero + telegram button + FAQ
- Save and reload keeps data
- Publish makes page available at public URL

### 5.4 Templates
- 5 built-in templates:
  1. Telegram Community
  2. Stock/Trading Channel
  3. Online Course / Coaching
  4. Webinar / Event
  5. Lead Magnet / Free Guide
- Template = pre-filled page JSON + thumbnail + category
- "Use template" creates a new page in user's account

**Acceptance criteria**
- User can pick template and land in builder with content pre-filled

### 5.5 Public Page Rendering
- Public URL: `/p/:slug` (MVP). (Later: subdomain/custom domain)
- **Phase 1A (HTML mode):** render saved HTML; auto-inject tracking script.
- **Phase 2 (builder mode):** render page JSON blocks as fast static-feeling HTML.
- Mobile-first responsive
- SEO meta tags from page settings
- Loads fast (minimal JS)
- Telegram join button/link works
- View event recorded on page load (server-side or lightweight API)
- Click event recorded on join button click

**Acceptance criteria**
- Page looks good on mobile
- Unpublished page returns 404
- Views/clicks increment (with basic bot/double-count protection)

### 5.6 Basic Analytics (Phase 1)
Per page:
- Total views
- Total button clicks
- CTR (clicks/views)
- Last 7/30 days daily counts (simple chart or table)

**Acceptance criteria**
- Dashboard and analytics page show correct counts after real visits

### 5.7 Telegram Tracking (Phase 2)

#### Setup
- User enters Bot Token
- User enters Channel ID / channel username / invite link
- App verifies bot with Telegram `getMe`
- App instructs user to make bot admin in channel (with approve join requests permission)
- App sets webhook to `https://<app-domain>/api/telegram/webhook/<connectionId>`
- "Test connection" button

#### Tracking logic (recommended design)
When visitor clicks "Join Telegram" button on a tracked page:
1. Frontend calls `/api/track/click` with `{ pageId, slug, fbclid/fbp/fbc if present, visitorId }`
2. Server creates a **Click Event** record with unique `click_token`
3. Server creates a **unique Telegram invite link** via Bot API `createChatInviteLink` with:
   - `creates_join_request=true`
   - `name` containing/correlated to `click_token` (or store mapping)
4. Server returns invite link to frontend
5. Frontend opens that invite link
6. Visitor sends join request in Telegram
7. Telegram sends `chat_join_request` update to webhook
8. Server matches request using `invite_link` -> click record
9. Server creates **Join Request** record (status=confirmed)
10. If enabled, server approves join request via Bot API
11. Server sends Meta CAPI event (if configured)
12. Server stores event delivery result

**Why unique invite link?** Reliable 1-to-1 match between click and join request. Avoids guessing.

**Fallback (if unique link fails):** log unmatched join request and show in dashboard.

#### Telegram webhook handler must handle
- `chat_join_request` updates
- Verification/secret token (recommended)
- Duplicate updates (idempotent)
- Bot not admin / permission errors
- Expired invite link

**Acceptance criteria**
- Test bot works
- Real join request creates a record
- Join is matched to the right page
- Auto-approve works (when enabled)

### 5.8 Meta CAPI Integration (Phase 2)

#### Setup per page/connection
- Meta Pixel ID
- Meta CAPI Access Token
- Event name: `Subscribe` (default) | `Lead` | `CompleteRegistration`
- Count repeat requests: on/off

#### Event sending
On confirmed join request:
- Send server-side event to Meta Graph API CAPI
- Include: `event_name`, `event_time`, `event_id` (dedup), `action_source=website`, `event_source_url` (landing page URL)
- Include user data when available: `fbp`, `fbc`, `client_ip_address`, `client_user_agent` (hash where required by Meta spec; follow current Meta CAPI rules)
- Store request/response in `event_logs`

**Dedup rules**
- `event_id` must be unique per real conversion
- If repeat-count is off, do not send again for same Telegram user + same page/connection (configurable)

**Acceptance criteria**
- Test event appears in Meta Events Manager (Test Events tool)
- Failed events are logged with error message
- Retry option (manual) nice-to-have

### 5.9 Tracking-Only Mode (Phase 3)
For users who already have a landing page:
- Create a "tracking connection" without builder page
- Provide small JS snippet to add to their page
- Snippet captures click and calls our track endpoint
- Rest of flow same

---

## 6) Non-Functional Requirements

- **Mobile-first:** public pages must look excellent on phones
- **Fast public pages:** minimal JS, no heavy builder libs on public page
- **Secure secrets:** bot tokens and CAPI tokens stored securely (encrypted at rest or at least never exposed to frontend/public)
- **Idempotent webhooks:** Telegram/Meta retries must not create duplicate conversions
- **Basic rate limiting:** on public track endpoints
- **Validation:** validate all inputs server-side
- **Logging:** webhook and CAPI delivery logs for debugging
- **India-friendly:** INR pricing, Razorpay later, simple English/Hindi-friendly UI copy

---

## 7) Suggested Tech Stack (see file 04 for details)

- Next.js (App Router) + TypeScript
- Tailwind CSS
- PostgreSQL (Supabase or Neon)
- Prisma ORM
- Auth.js (NextAuth) or Supabase Auth
- Deployed on Vercel
- Razorpay for payments (Phase 3)

---

## 8) Out of Scope (NOT in MVP)

- Agency ad account marketplace/service
- 100 templates
- Full drag-drop freeform canvas editor
- Multi-language builder
- Native mobile app
- WhatsApp/Google/TikTok integrations
- A/B testing
- Team seats
- Advanced CRM

---

## 9) Success Metrics (how we know it's working)

- User can publish a page in under 5 minutes
- Public page loads fast on mobile
- Real Telegram join request is captured correctly
- Meta receives CAPI event for confirmed join
- Dashboard clearly shows Clicks vs Real Joins

---

## 10) Build Order for Gemini (IMPORTANT — updated)

Build in this exact order:

1. Project setup + DB + Auth
2. Dashboard + page CRUD
3. **HTML page creator/editor** (HTML paste/save + slug + SEO)
4. Public page renderer (`/p/[slug]`) + auto-inject tracking script
5. Basic analytics (views/clicks)
6. Telegram bot connect + webhook
7. Click tracking + unique invite link
8. Join matching + auto-approve
9. Meta CAPI + event logs + tracking dashboard
10. Polish + deployment
11. (Phase 2 later) Templates + drag-drop block builder

**Do not jump to step 6 before steps 1-5 work. But do not stop at step 5 — tracking (6-9) is required for MVP.**
