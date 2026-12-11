# 04 — Tech Stack (Kaunsi Technology Use Karein)

> **Goal:** Aisa stack choose karna jo (1) Gemini ko achhe se aata ho, (2) single project mein rahe, (3) deploy karna easy ho, (4) free/cheap start ho.

---

## Recommended Stack (MVP ke liye best)

| Layer | Choice | Kyun |
|---|---|---|
| **Frontend + Backend** | **Next.js (App Router) + TypeScript** | Ek hi project mein UI + API. Gemini ko bahut achhe se aata hai. |
| **Styling** | **Tailwind CSS** | Fast UI building, mobile-first easy. |
| **UI components** | **shadcn/ui** (optional but helpful) | Ready buttons, forms, modals, tables. |
| **Database** | **PostgreSQL** (Supabase hosted) | Free tier, reliable, SQL. |
| **ORM** | **Prisma** (`engineType = "client"` + `@prisma/adapter-pg`) | DB schema + queries easy. Native engine binary download nahi hota — build fast aur reliable. |
| **Auth** | **Auth.js (NextAuth)** (credentials) | Simple email/password login. |
| **File/Image upload** | **Supabase Storage** or **Cloudinary** (later) | Template/page images. MVP mein image URL paste bhi chalega. |
| **Hosting/Deploy** | **Vercel** | Next.js ke liye best, free tier, public URL milta hai (webhook ke liye zaroori). |
| **Payments (Phase 3)** | **Razorpay** | India ke liye best (UPI/cards/netbanking). |
| **Telegram** | **Telegram Bot API** (direct HTTP calls) | Koi heavy library zaroori nahi, simple fetch/axios se ho jayega. |
| **Meta tracking** | **Meta Graph API (CAPI)** (direct HTTP calls) | Server-side fetch se event bhejna. |

---

## Kyun ye stack?

- **Ek hi repo/project:** Non-coder ke liye easy. Frontend aur backend alag-alag nahi.
- **Gemini-friendly:** Next.js + Prisma + Tailwind bahut common stack hai, AI kam galti karta hai.
- **Public URL free:** Vercel deploy se turant HTTPS URL milta hai — Telegram webhook ko public URL chahiye.
- **Scale later:** Jab users badhein, tab same stack scale ho sakta hai.

---

## Folder Structure (suggested)

```
pagebanao-plus/
  prisma/
    schema.prisma
    seed.ts
  public/
    templates/          # template thumbnails
  src/
    app/
      (marketing)/      # public marketing pages
        page.tsx        # homepage
        pricing/page.tsx
        login/page.tsx
        signup/page.tsx
      p/
        [slug]/page.tsx # public landing page renderer
      app/              # logged-in dashboard
        page.tsx        # dashboard
        pages/
          new/page.tsx
          [id]/edit/page.tsx
          [id]/analytics/page.tsx
          [id]/tracking/page.tsx
        settings/page.tsx
      api/
        auth/[...nextauth]/route.ts
        pages/route.ts
        pages/[id]/route.ts
        track/click/route.ts
        track/view/route.ts
        telegram/webhook/[connectionId]/route.ts
        telegram/test/route.ts
        meta/send-event/route.ts
      layout.tsx
      globals.css
    components/
      builder/          # builder UI blocks
      blocks/           # public page block renderers
      dashboard/
      ui/               # shared UI
    lib/
      db.ts             # prisma client
      auth.ts
      telegram.ts       # telegram API helpers
      meta-capi.ts      # meta CAPI helper
      slug.ts
      analytics.ts
      validators.ts
    types/
      page.ts           # Page JSON types
  .env.example
  package.json
  README.md
```

---

## Environment Variables (.env)

```env
# App
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
NEXTAUTH_URL=https://your-app.vercel.app
NEXTAUTH_SECRET=your-random-secret

# Database (Supabase Postgres)
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."

# (Optional later) Supabase storage
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# (Phase 3) Razorpay
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=

# (Optional) App-level encryption key for secrets
APP_ENCRYPTION_KEY=
```

**Rule:** Bot tokens aur Meta access tokens kabhi frontend pe expose mat karo. Sirf server pe use karo.

---

## Local Run (Gemini ko ye commands follow karne bolna)

```bash
npm install
npx prisma generate
npx prisma db push
npm run dev
```

Deploy:
```bash
# push to GitHub, connect repo on Vercel, add env vars, deploy
```

---

## Important Tech Decisions (Gemini ko confuse hone se bachane ke liye)

1. **Use Next.js App Router** (not Pages Router).
2. **Use TypeScript**.
3. **Use Prisma** for DB access (no raw SQL unless needed).
4. **Store page builder content as JSON** in `pages.content` field.
5. **Public pages rendered server-side** from DB JSON (fast, SEO-friendly).
6. **Telegram + Meta calls are server-side only** (API routes / server actions).
7. **No heavy drag-drop library in MVP** — simple block list + up/down + settings form is enough.
8. **Keep MVP simple:** no microservices, no separate backend.

---

## What NOT to use in MVP

- No separate Express backend (Next.js API routes are enough)
- No MongoDB (relational data is better here)
- No Firebase (ok but Prisma+Postgres is cleaner for this data model)
- No complex state management (Redux etc.) unless needed
- No Kubernetes/Docker complexity for MVP

---

*Agla file dekho: `05-DATABASE-SCHEMA.md`*