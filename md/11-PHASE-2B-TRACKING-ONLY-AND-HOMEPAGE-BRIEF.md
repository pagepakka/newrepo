# 11 — Phase 2B Brief (Tracking-Only Mode + Homepage v2)

> **Brand:** PagePakka  
> **Goal:** Product ko aur useful banao (jo user ke paas pehle se page hai wo bhi tracking use kare) + homepage ko professional banao.

---

## Gemini prompt

```text
Build Phase 2B only. Follow this file strictly:
- pagebanao-project/11-PHASE-2B-TRACKING-ONLY-AND-HOMEPAGE-BRIEF.md

Do not build billing, custom domains, or drag-drop. Keep existing 1A-2A features working.
After implementation give: files changed, DB commands (if any), manual test checklist.
```

---

## Part A — Tracking-Only Mode (main feature)

### Problem
Abhi tracking hosted PagePakka page ke saath tightly linked hai. PageBanao jaisa option chahiye: "Mere paas page pehle se hai, mujhe sirf tracking chahiye."

### Build
1. Dashboard me button: **Create Tracking (External Page)**
2. User form:
   - Name/label
   - External landing page URL
   - Telegram bot token / existing connected bot
   - Channel ID / invite link
   - Meta Pixel ID / Access Token / Event name
3. System creates a tracking config (without BLOCKS/HTML page requirement) OR creates a lightweight "tracking-only" page record.
4. Provide user a small JS snippet:
   - user pastes snippet on their external page
   - snippet detects Telegram link clicks
   - calls PagePakka track/click endpoint
   - opens unique invite link
5. Webhook + join matching + Meta CAPI should work same as hosted pages.
6. Analytics page shows same funnel.

### Simple implementation approach
- Add `mode`/type support like `TRACKING_ONLY` in page or tracking config.
- Allow `externalUrl` field.
- Public track endpoints must allow tracking-only configs (careful CORS/rate-limit).
- Snippet example:

```html
<script src="https://YOUR_APP_URL/track.js" data-page-id="PAGE_ID"></script>
```

`/track.js` should be a small JS file served by app.

### Acceptance
- [ ] User can create tracking-only setup
- [ ] Snippet is shown with copy button
- [ ] External page click can be tracked (test page)
- [ ] Join request matches and Meta event fires

---

## Part B — Homepage v2 (marketing)

Update homepage with these sections:

1. **Hero**: "Pakka Page. Pakka Tracking." + CTA
2. **Problem/Solution**: normal click vs real Telegram join
3. **How it works** (3 steps): Create page/connect tracking -> share link -> real joins tracked to Meta
4. **Features**: HTML mode, templates, smart Telegram tracking, Meta CAPI, analytics
5. **Tracking-only mode** section: "Already have a page? Use tracking only"
6. **FAQ**
7. **Support/contact**: Telegram/WhatsApp/email placeholder
8. **Footer**

Also remove old text like "upcoming phases" if feature is already built.

## Manual test
- [ ] Homepage shows new sections
- [ ] Tracking-only config can be created
- [ ] Snippet copy works
- [ ] External test HTML page with snippet tracks click
- [ ] Join request gets matched
- [ ] Existing hosted pages still work
