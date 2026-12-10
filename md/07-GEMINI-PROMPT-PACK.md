# 07 — Gemini Prompt Pack (Credit Bachane Ke Liye Ready Prompts)

> **Is file ka kaam:** Aap Antigravity/Gemini mein project banate waqt ye prompts copy-paste karoge.
> Isse Gemini ko baar-baar samjhana nahi padega = **credit kam lagega**.
>
> **UPDATED PLAN (confirmed):**
> - Pehle **HTML code landing page** banayenge (drag-drop baad mein).
> - **Smart tracking day-1 se** chahiye.
> - Suggested product name: **PagePakka** (aap change kar sakte ho).
>
> **Sabse important rule:** Ek time par **sirf ek phase** ka prompt do. Poora project ek saath mat bolna.

---

## 0) Kaise use karein (simple)

1. Apne project folder mein is `pagebanao-project/` folder ki saari files rakh do.
2. Antigravity/Gemini mein project open karo.
3. Sabse pehle **PROMPT 0 (Master Setup)** paste karo.
4. Phir **PROMPT 1A** do. Jab complete ho, tab **PROMPT 1B**, phir **1C**, phir **1D**.
5. Agar Gemini galti kare, to chota correction do (neeche "Correction Prompt" dekho).

---

## PROMPT 0 — Master Setup (sabse pehle ye do)

Copy-paste this:

```text
You are building a web app called "PagePakka" (working name; I may rename later).
Before writing code, read these spec files in the workspace and treat them as the source of truth:
- pagebanao-project/03-PRD-SPEC.md
- pagebanao-project/04-TECH-STACK.md
- pagebanao-project/05-DATABASE-SCHEMA.md
- pagebanao-project/06-API-AND-FLOWS.md
- pagebanao-project/02-MVP-PLAN.md

Important rules (follow strictly):
1. Build in phases. Do ONLY the phase I ask for. Do not build future phases.
2. Use the recommended stack: Next.js (App Router) + TypeScript + Tailwind CSS + Prisma + PostgreSQL + NextAuth (credentials). Deploy target: Vercel.
3. Keep code simple and readable. No over-engineering.
4. Phase 1A uses HTML-mode landing pages (user pastes HTML). Do NOT build drag-drop builder now.
5. Smart tracking is required in MVP: Telegram real join request tracking + Meta CAPI (Phases 1B-1D).
6. Never expose secrets (bot tokens, Meta access tokens) to frontend.
7. After each phase, give me: (a) what was built, (b) env vars needed, (c) commands to run, (d) manual test checklist.
8. Do not refactor unrelated files.
9. If something is unclear, make the simplest reasonable assumption and mention it.

First, read the spec files and reply with a short implementation plan for Phase 1A only (max 15 bullets). Do not write code yet.
```

---

## PROMPT 1A — HTML Landing Page + Publish + Basic Analytics

Use after Prompt 0:

```text
Build Phase 1A only as defined in pagebanao-project/02-MVP-PLAN.md and 03-PRD-SPEC.md.

Scope for this phase:
- Next.js project setup (App Router, TypeScript, Tailwind)
- Prisma + PostgreSQL schema for Phase 1A tables: users, pages, click_events (daily_stats optional)
- Auth: signup, login, logout with NextAuth credentials
- Protected /app routes
- Dashboard: list pages, create page, edit, duplicate, delete, copy public link, show status and basic stats
- HTML page creator/editor:
  - fields: page name, slug, SEO title, SEO description, HTML content
  - save draft, publish/unpublish
  - simple HTML textarea/code editor (no fancy drag-drop)
- Public page renderer at /p/[slug]:
  - load published page from DB
  - render saved HTML
  - mobile viewport meta
  - auto-inject a small tracking script (for view + click tracking)
- Basic analytics:
  - record page view (POST /api/track/view)
  - record click on Telegram links/buttons (POST /api/track/click) and count clicks
  - show views/clicks on dashboard and page analytics screen
- Simple marketing homepage with CTA to signup/login

Do NOT build in this phase:
- Telegram webhook / real join request capture
- Meta CAPI
- Drag-drop builder / templates
- Razorpay billing
- Custom domains

Implementation notes:
- Use Prisma schema direction from pagebanao-project/05-DATABASE-SCHEMA.md.
- Public pages must be mobile-first and fast.
- Tracking script should detect clicks on links containing t.me / telegram.me / tg:// or elements with data-pb-track="telegram-join".
- For now, track/click can return the original Telegram URL (unique invite link comes in Phase 1C).
- Keep the HTML mode safe and simple.

When done, tell me:
1. Files created/changed
2. .env variables needed
3. Commands to run locally
4. Manual test checklist
```

---

## PROMPT 1B — Telegram Bot Connect + Webhook (Real Join Capture)

Use only after Phase 1A works.

**Best option (credit save):** Give Gemini this one file and tell it to follow it:
`pagebanao-project/08-PHASE-1B-TELEGRAM-WEBHOOK-BRIEF.md`

Copy-paste prompt:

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

---

## PROMPT 1C — Click Tracking + Unique Invite Link + Join Matching

Use after Phase 1B works.

**Best option (credit save):** Give Gemini this one file and tell it to follow it:
`pagebanao-project/09-PHASE-1C-CLICK-MATCHING-BRIEF.md`

Copy-paste prompt:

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

## PROMPT 1D — Meta CAPI Integration + Event Logs

Use after Phase 1C works:

```text
Build Phase 1D: Meta Conversions API (CAPI) integration.

Read Flow D in pagebanao-project/06-API-AND-FLOWS.md.

Scope:
- Extend tracking config UI: Meta Pixel ID, Meta Access Token, event name (Subscribe/Lead/CompleteRegistration), test_event_code, count_repeat_joins toggle
- Save Meta token securely (server-only/encrypted), never return to frontend
- On confirmed/matched join event, send Meta CAPI event server-side
- Build payload with: event_name, event_time, event_id (unique, dedup), action_source=website, event_source_url, user_data (client_ip_address, client_user_agent, fbp, fbc when available)
- Include test_event_code only when provided
- Save conversion_logs with request/response/error
- Add "Send test event" button in tracking UI
- Show event delivery status/logs in tracking/analytics page
- Analytics page should clearly show funnel: Views -> Clicks -> Join Requests -> Confirmed Joins -> Meta Events Sent

Rules:
- If Meta fails, do not break join tracking. Just log failure.
- event_id must be stable/unique per join event.
- Do not send duplicate conversion when repeat joins are disabled.

When done, give me:
1. How to get Pixel ID and CAPI access token
2. How to test in Meta Events Manager (Test Events)
3. Manual test checklist
```

---

## PROMPT 2 — Templates + Drag-Drop Builder (later)

Use only after Phase 1A-1D are stable:

```text
Build Phase 2: ready-made templates + block-based drag-drop page builder.

Scope:
- Add templates (5 starter templates) with JSON content
- Template picker on "Create Page"
- Block-based builder (hero, heading, text, image, telegram button, button, video, FAQ, testimonials, social links, spacer/divider, footer)
- Add/edit/reorder/delete blocks
- Mobile preview
- Keep HTML mode as "Advanced mode" for existing pages
- Public renderer should support both modes: HTML mode and block-json mode

Do not break existing HTML pages or tracking.
```

---

## PROMPT 3 — Billing + Limits + Polish (later)

```text
Build Phase 3: plans, Razorpay billing, limits, and polish.

Scope:
- Add plan limits (FREE/STARTER/GROWTH/PRO) as defined in 03-PRD-SPEC.md
- Enforce limits: max pages, max tracked pages
- Razorpay subscription/checkout flow for plan upgrade
- Billing page in /app/billing
- Basic admin panel (/admin) for user/page overview (admin role only)
- SEO settings, better empty/loading/error states

Do NOT build agency ad account system.
```

---

## Correction Prompt (jab kuch galat ho)

Jab Gemini se koi cheez galat bane, ye format use karo:

```text
Issue:
[exact problem, e.g. "When I click Publish, I get error 500"]

Where:
[page/url/file if known]

Expected:
[what should happen]

Actual:
[what is happening]

Please fix only this issue. Do not refactor unrelated code. After fix, tell me what changed and how to test.
```

---

## Credit Bachane Ke Tips (bahut important)

1. **Ek prompt = ek kaam.** "Pura app bana do" mat likho.
2. **Spec files ka reference do.** Baar-baar same cheez explain mat karo.
3. **Error chota paste karo.** Pura terminal dump mat daalo; sirf important error lines.
4. **Galat direction turant roko.** Agar Gemini galat stack use kar raha hai, turant bolo: "Stop. Use Next.js App Router + Prisma as per 04-TECH-STACK.md."
5. **UI polish baad mein.** Pehle kaam chalna chahiye.
6. **Naya chat/session tab lo jab phase complete ho.** Purana context lamba ho jaye to naya session + PROMPT 0 + "Phase X continue karo" bolo.
7. **Test har step pe.** 10 features banake baad mein test mat karo.
8. **Telegram webhook ke liye public URL chahiye.** Localhost par webhook nahi aayega. Vercel deploy ya tunnel (ngrok etc.) use karo.

---

## Agar Gemini bhatak jaye (reset prompt)

```text
Stop. Re-read pagebanao-project/03-PRD-SPEC.md and pagebanao-project/04-TECH-STACK.md.
We are building only Phase [1A/1B/1C/1D]. Do not add features from other phases.
Use Next.js App Router + TypeScript + Tailwind + Prisma + PostgreSQL + NextAuth.
Current decision: HTML-mode landing pages first, smart tracking required in MVP, drag-drop builder later.
Continue from the current issue only: [issue].
```

---

## Phase 1A Manual Test Checklist

- [ ] Signup hota hai
- [ ] Login hota hai
- [ ] Dashboard dikhta hai
- [ ] Naya page banta hai (HTML paste)
- [ ] Save ke baad reload par data rehta hai
- [ ] Publish karne par public link khulta hai
- [ ] Public page mobile pe sahi dikhta hai
- [ ] Page view count badhta hai
- [ ] Telegram link click count badhta hai
- [ ] Dusre user ka page main nahi dekh sakta

## Phase 1B-1D Manual Test Checklist (Smart Tracking)

- [ ] Bot token test pass hota hai
- [ ] Webhook set hota hai
- [ ] Telegram join request webhook mein aati hai aur DB mein dikhti hai
- [ ] Join button click se unique invite link banta hai
- [ ] Join request click se match hoti hai
- [ ] Dashboard mein Click vs Confirmed Join alag dikhta hai
- [ ] Meta test event Events Manager mein dikhta hai
- [ ] Duplicate join galat count nahi hota
- [ ] Meta fail hone par bhi join tracking record safe rehta hai
