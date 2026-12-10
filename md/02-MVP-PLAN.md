# 02 — MVP Plan (Step-by-Step Banane Ka Plan)

> **CONFIRMED DECISION (user):**
> - Pehle **HTML code** se landing page banayenge (ready templates / drag-drop baad mein).
> - **Smart Tracking day-1 se chahiye** (Telegram real join + Meta CAPI).
>
> **Rule #1:** Ek time par ek hi phase banao. Jab ek phase chal jaye, tab agla.
> **Rule #2:** "Perfect" ke chakkar mein mat phaso. Pehle kaam chalna chahiye.

---

## Phase 0 — Taiyari (1 din)

### Aapko decide karna hai
- [ ] **Product ka naam** (suggestion: **PagePakka** — see chat)
- [ ] **Tagline** (example: "Pakka Page. Pakka Tracking.")
- [ ] **Domain** (baad mein le sakte ho)
- [ ] **Gemini/Antigravity project setup**

---

## Phase 1A — HTML Landing Page + Publish (pehle ye)

**Goal:** User login kare, HTML landing page banaye/paste kare, publish kare, public link chale.

### Features
1. **Auth**
   - Email/password signup & login
   - Logout, protected dashboard

2. **Dashboard**
   - Pages list
   - Create new page
   - Edit / Duplicate / Delete
   - Copy public link
   - Status: draft/published

3. **Simple page creator (HTML mode)**
   - Page name
   - Slug (URL)
   - HTML content (big code editor/textarea)
   - Optional CSS/JS fields (or single HTML field)
   - Optional: "basic info" form that generates simple HTML (later)
   - Save draft / Publish / Unpublish
   - SEO: title, description

4. **Public page hosting**
   - URL: `/p/[slug]`
   - Render saved HTML safely inside a full page
   - Mobile-friendly viewport
   - Our tracking script auto-injected (for click tracking)

5. **Basic analytics**
   - Views count
   - Button/link clicks count
   - Simple per-page stats

### "Done" kab manenge
- [ ] User login kar sakta hai
- [ ] HTML paste karke page publish kar sakta hai
- [ ] Public link mobile pe khulta hai
- [ ] Views/clicks count hote hain

---

## Phase 1B — Telegram Bot Connect + Webhook (day-1 tracking part 1)

**Goal:** Telegram bot connect ho aur join request webhook se capture ho.

### Features
- Tracking setup page per landing page
- Bot token input + verify (`getMe`)
- Channel/chat info save
- Webhook set (`setWebhook`)
- Webhook endpoint receive kare `chat_join_request`
- Join events DB mein save ho
- Recent join events dashboard mein dikhein

### "Done" kab manenge
- [ ] Bot test pass
- [ ] Webhook set
- [ ] Real join request DB mein dikhe

---

## Phase 1C — Click Tracking + Unique Invite Link + Join Matching (day-1 tracking part 2)

**Goal:** Button click aur real join request ko match karna.

### Features
- Public page par Telegram button click intercept karo
- Server `click_event` banaye + unique Telegram invite link generate kare
- Visitor ko wahi unique invite link khule
- Webhook aane par invite link se click match ho
- Matched join = confirmed join
- Auto-approve join request (optional setting)
- Duplicate/repeat handling

### "Done" kab manenge
- [ ] Click -> unique invite link open hota hai
- [ ] Join request aane par click se match hota hai
- [ ] Dashboard mein Click vs Confirmed Join alag dikhta hai
- [ ] Duplicate count nahi hota (setting ke hisaab se)

---

## Phase 1D — Meta CAPI (day-1 tracking part 3)

**Goal:** Confirmed join Meta ko bhejna.

### Features
- Meta Pixel ID + Access Token + event name settings
- Confirmed join par CAPI event send
- Event log (sent/failed)
- Test event button
- Error handling (Meta fail ho to join tracking na toote)

### "Done" kab manenge
- [ ] Meta Events Manager mein test event dikhe
- [ ] Real join par event SENT log dikhe
- [ ] Failed event ka error dikhe

---

## Phase 2 — Templates + Drag-Drop Builder (baad mein)

**Goal:** HTML paste ki jagah easy no-code builder.

### Features
- 5-10 ready templates
- Block-based drag-drop builder
- Template picker
- Theme/colors/fonts
- HTML mode bhi rahe (advanced users ke liye)

---

## Phase 3 — Business Ready

- Razorpay plans + limits
- Custom domain
- Admin panel
- Tracking-only mode (script for external pages)
- SEO polish, password reset

## Phase 4 — Better than PageBanao

- AI page generator
- WhatsApp/Google integrations
- Lead form + export
- A/B testing
- Team access
- UTM/funnel analytics

---

## New Recommended Order

```
Phase 1A: HTML page + publish + basic analytics
  -> Phase 1B: Telegram connect + webhook
    -> Phase 1C: Click tracking + join matching
      -> Phase 1D: Meta CAPI
        -> Phase 2: Templates + drag-drop builder
          -> Phase 3: Billing/custom domain
            -> Phase 4: Advanced features
```

**Sabse important:** Phase 1A-1D milke aapka real MVP banega. Yehi aapka core product hai. Phase 2 (drag-drop) baad mein aayega.
