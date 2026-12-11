# 10 — Phase 2A Brief (Templates + Simple Visual Editor)

> **Brand:** PagePakka  
> **Phase:** 2A (after 1A-1D core tracking)  
> **Goal:** Non-coder users ko bina HTML likhe landing page banana ho.  
> 
> **Important:** Full drag-drop abhi nahi. Pehle simple template + form editor banao. HTML mode "Advanced mode" me rehna chahiye.

---

## 0) Gemini ko kaise dena hai (credit save)

Pehle `PROMPT 0` do (agar naya session hai), phir:

```text
Build Phase 2A only. Follow this file strictly:
- pagebanao-project/10-PHASE-2-TEMPLATES-SIMPLE-EDITOR-BRIEF.md

Also follow stack/rules from:
- pagebanao-project/03-PRD-SPEC.md
- pagebanao-project/04-TECH-STACK.md
- pagebanao-project/05-DATABASE-SCHEMA.md

Do only Phase 2A. Do not build drag-drop, billing, custom domain, A/B testing, or WhatsApp integration.
Keep existing HTML mode and existing tracking (1B/1C/1D) working.
After implementation give: files changed, DB migration commands (if any), manual test checklist.
```

---

## 1) Scope

### Build now
- Template library (5-10 templates)
- "Create Page" flow: choose template or HTML mode
- Simple form-based editor for template pages (no drag-drop)
- Live/mobile preview
- Public rendering for template/block pages
- Keep HTML mode as Advanced option
- Existing tracking script must work on template pages too

### Do NOT build now
- Drag-drop block reorder canvas
- Billing/plans
- Custom domain
- A/B testing
- Lead forms/CRM export
- WhatsApp integration
- Full theme builder

---

## 2) User flow

1. User clicks **Create Page**.
2. User sees options:
   - **Use Template** (recommended)
   - **HTML Advanced Mode**
3. If template chosen:
   - template card select karo
   - page name/slug set karo
   - editor opens with prefilled fields
4. User edits fields (text, image URLs, button text, Telegram link, colors)
5. User sees preview (mobile/desktop toggle)
6. Save draft / Publish
7. Public page renders at `/p/[slug]`
8. Telegram links/buttons on template page are tracked by existing tracking script

---

## 3) Templates (start with 5)

Create 5 built-in templates:

1. **Telegram Community** (generic)
2. **Stock Market / Trading Channel**
3. **Course / Coaching**
4. **Webinar / Event**
5. **Lead Magnet / Free Guide**

Each template should have:
- `key`
- `name`
- `category`
- `thumbnail` (simple image or generated preview card)
- `description`
- `content` JSON (default values)

Store in code seed or `templates` table (either is fine for MVP; code seed is simplest).

---

## 4) Content model

Use `Page.mode = "BLOCKS"` for template pages.
Use `Page.mode = "HTML"` for existing/advanced pages.

`content` JSON shape for BLOCKS mode:

```json
{
  "version": 1,
  "templateKey": "telegram-community",
  "theme": {
    "primaryColor": "#16a34a",
    "backgroundColor": "#ffffff",
    "textColor": "#111827",
    "fontFamily": "Inter"
  },
  "sections": {
    "hero": {
      "badge": "Join Free Telegram Channel",
      "headline": "Daily Market Updates",
      "subheadline": "Get simple, clear updates...",
      "imageUrl": "",
      "buttonText": "Join Telegram",
      "buttonUrl": "https://t.me/yourchannel",
      "note": "Free to join"
    },
    "benefits": {
      "title": "What you get",
      "items": [
        {"title": "Daily updates", "text": "..."},
        {"title": "Simple guidance", "text": "..."},
        {"title": "Fast alerts", "text": "..."}
      ]
    },
    "about": {
      "title": "About this channel",
      "text": "..."
    },
    "cta": {
      "title": "Ready to join?",
      "buttonText": "Join Now",
      "buttonUrl": "https://t.me/yourchannel"
    },
    "faq": {
      "title": "FAQ",
      "items": [
        {"q": "Is this free?", "a": "Yes."}
      ]
    },
    "footer": {
      "text": "© 2026 Your Brand"
    }
  }
}
```

**Note:** Keep schema simple. Fixed sections per template are OK in Phase 2A. Do not build dynamic block drag-drop yet.

---

## 5) Editor UI (simple)

### Left: Form editor
Tabs or sections:
- Theme (primary color, background, text)
- Hero
- Benefits
- About
- CTA
- FAQ
- Footer
- SEO (title, description)

Each field should be a normal input/textarea/color picker.
For lists (benefits/FAQ): add/remove item buttons.

### Right: Live preview
- Preview renders the template using current form values
- Toggle: Mobile / Desktop
- Preview should look like public page

### Top bar
- Page name
- Slug
- Save Draft
- Publish
- Open public page
- Switch to Advanced HTML mode (optional; be careful not to break content)

---

## 6) Public rendering

Update `/p/[slug]` renderer:
- if `page.mode === "HTML"`: existing HTML render (keep as-is)
- if `page.mode === "BLOCKS"`: render template sections from JSON

### Block/template renderer
Create components like:
- `TemplateHero`
- `TemplateBenefits`
- `TemplateAbout`
- `TemplateCta`
- `TemplateFaq`
- `TemplateFooter`

All must be mobile-first and fast.

### Tracking
- Existing tracking script must be injected/active on BLOCKS pages too.
- Telegram button/link must use normal `<a href="https://t.me/...">` so existing click tracking works.
- Add `data-pb-track="telegram-join"` on main CTA buttons.

---

## 7) Advanced HTML mode

Keep current HTML editor working.
In create page flow:
- "Use Template" = BLOCKS mode
- "Advanced HTML" = HTML mode

Do not force old HTML pages to migrate.

---

## 8) DB changes

Minimal preferred:
- `pages.mode` already exists (or add if missing): `HTML | BLOCKS`
- `pages.content` JSON already exists
- optional: `pages.template_key` string

If templates are stored in DB, use existing `templates` table. If not, code-based templates are fine.

No tracking schema change needed.

---

## 9) Acceptance criteria

- [ ] User can create page from template
- [ ] User can edit template fields without coding
- [ ] Preview updates
- [ ] Save/publish works
- [ ] Public BLOCKS page renders correctly on mobile
- [ ] Telegram CTA click is tracked (existing tracking)
- [ ] Old HTML pages still work
- [ ] New template pages can be connected to Telegram/Meta tracking
- [ ] No regression in 1B/1C/1D tracking

---

## 10) Manual test checklist

1. Create page from "Telegram Community" template.
2. Edit headline/button/link/colors.
3. Save draft, reload, confirm data persists.
4. Publish and open `/p/[slug]` on mobile width.
5. Click Telegram button -> tracked click should fire.
6. Connect tracking on this page -> join matching should work as before.
7. Create HTML advanced page -> still works.
8. Existing old HTML pages still render.

---

## 11) Nice-to-have (only if easy)

- Duplicate template page
- Template thumbnail previews
- "Reset to template default"
- Basic color presets

Do not spend time on fancy animations.
