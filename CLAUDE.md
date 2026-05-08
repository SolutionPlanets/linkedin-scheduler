@AGENTS.md

# LinkedIn Scheduler — Project Notes

## What this is
LinkedIn post-generation app for 5 internal users. Each user onboards once
(industry, role, expertise, voice, audience, goals, frequency, timezone).
The app suggests topics, generates full posts + images, and provides a
"Copy + Open LinkedIn" flow for manual publishing.

## Tech stack
| Concern             | Choice                                                |
|---------------------|--------------------------------------------------------|
| Framework           | Next.js 16.2.4 App Router (Turbopack default, React 19.2) |
| Auth + DB + Storage | Supabase (Postgres + Auth + Storage), RLS on          |
| Auth helper         | @supabase/ssr                                          |
| AI text — posts     | Anthropic claude-sonnet-4-6                            |
| AI text — topics    | Anthropic claude-haiku-4-5                             |
| Prompt caching      | Per-user system prompt as ephemeral cache block        |
| AI image            | Google Imagen 4 Fast via Gemini API                    |
| Image storage       | Supabase Storage bucket `post-images` (public)         |
| Publishing          | Manual: Copy + Open LinkedIn share dialog              |
| Hosting             | Vercel Hobby                                           |
| Validation          | zod                                                    |
| Date/time           | date-fns + date-fns-tz                                 |
| Toasts              | sonner                                                 |

## Architecture (data flow)
```
signup (magic link) → onboarding wizard (4 steps, ~10 questions)
  → profiles row + knowledge_base JSONB
  → /topics: "Suggest topics" → Haiku → topics rows
  → user picks topic → "Generate post" → Sonnet (text) + Flux Schnell (image)
  → posts row (status='draft') + image rehosted in Supabase Storage
  → /posts/[id]: edit text/image, regenerate
  → "Copy + Open LinkedIn" → clipboard + image download + LinkedIn share dialog
  → marks status='published'
```

## Next.js 16 quirks (READ BEFORE EDITING)
- File at root is **`proxy.ts`** — NOT `middleware.ts`. Export `proxy` (named) or default. Runtime is Node.js (no Edge).
- Do NOT do real auth in `proxy.ts` — only refresh Supabase tokens. Auth lives in `app/(app)/layout.tsx`.
- **Async Request APIs are mandatory.** `cookies()`, `headers()`, `params`, `searchParams` all return Promises — `await` them.
- Cache Components is **OFF** for this app (default in Next 16). Every page is per-user dynamic. Do NOT add `'use cache'` to anything that reads session/cookies — it would poison the cache.
- Mutations use **Server Actions** (`'use server'`) in `actions.ts` files. Only Route Handler is `app/auth/callback/route.ts`.
- **Server Actions are public POST endpoints** — re-validate `auth.uid()` and ownership inside every action. Never trust a `postId` in the form payload alone.
- Turbopack is default. No custom webpack config; use `turbopack` key in `next.config.ts` if needed.
- Node 20.9+, TS 5.1+ required.
- `revalidateTag` now takes a second arg (cacheLife profile). For Server Actions that need read-your-writes, prefer `updateTag` or `refresh` from `next/cache`.
- Always read `node_modules/next/dist/docs/01-app/...` before changing routing/data-fetching/caching code.

## File map
```
proxy.ts                         Supabase token refresh (NOT middleware.ts)
supabase/schema.sql              full DB + RLS + storage bucket policies
app/
  (auth)/login                   magic-link login form
  auth/callback/route.ts         Supabase code exchange
  (app)/                         authenticated app group
    layout.tsx                   session guard + onboarding redirect + sidebar
    onboarding/                  4-step wizard
    dashboard/                   reminders + recent drafts
    topics/                      generate + list + dismiss
    posts/                       drafts + published
    posts/[id]/                  editor (text + image + Copy button)
lib/
  supabase/{server,client,admin}.ts   Supabase clients (admin = service-role, server-only)
  anthropic.ts                   Claude wrapper with prompt caching
  gemini-image.ts                Imagen 4 Fast + Storage upload
  prompts/                       reusable prompt builders
  types.ts                       KB + DB row types
components/                      shared UI
```

## Local setup
1. `cp .env.example .env.local` and fill in keys.
2. Create Supabase project at supabase.com.
3. In Supabase SQL editor, paste and run `supabase/schema.sql` (creates tables, RLS, storage bucket, signup trigger).
4. Verify Storage bucket `post-images` exists and is public.
5. Get Anthropic API key (https://console.anthropic.com).
6. Get Gemini API key (https://aistudio.google.com/apikey).
7. `npm install && npm run dev`.

## Deploy (Vercel)
- Push to GitHub → import to Vercel.
- Set env vars in Vercel project settings (mirror `.env.local`); set `NEXT_PUBLIC_APP_URL` to the production URL.
- In Supabase → Auth → URL Configuration: add the production URL to "Site URL" and "Redirect URLs".

## Cost estimate (5 users, ~60 posts/month)
- Supabase free: $0
- Vercel Hobby: $0
- Anthropic: ~$1–3/mo (with prompt caching)
- Gemini Imagen 4 Fast: ~$1.20/mo (60 images × $0.02)
- **Total: under $5/mo**

## Don'ts
- Don't reintroduce `next-auth` (incompatible with Next 16 — we use Supabase Auth).
- Don't add `'use cache'` to anything that reads session/cookies.
- Don't put `SUPABASE_SERVICE_ROLE_KEY` behind `NEXT_PUBLIC_`.
- Don't call Replicate from a client component — always Server Action.
- Don't trust IDs in form payloads — re-check ownership in every Server Action with `auth.uid()`.
- Don't store Replicate-returned image URLs directly — they expire; rehost to Supabase Storage immediately.
- Don't do auth checks in `proxy.ts` — Server Functions can bypass proxy matchers; do auth in layouts and actions.

## Phase 2 (post-MVP, not in scope)
- LinkedIn OAuth + auto-publish via UGC Posts API (waiting on `w_member_social` review).
- Real scheduling via Upstash QStash (free 500 msgs/day).
- Encrypt LinkedIn access tokens at rest.
- Analytics (impressions, reactions) once `r_organization_social` is approved.
