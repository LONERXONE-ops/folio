# Folio — Architecture & Product Decisions

This document logs design and implementation decisions made whenever the handoff spec leaves room for choice.

## 1. Brand Logo SVG (`public/brand/folio-logo.svg`)
- Saved the original `public/brand/folio-logo.jpg` and traced its exact chunky 3D extruded black rounded block, tilted inset face panel, and wide crescent smile with inner tongue highlight into `public/brand/folio-logo.svg`, `src/app/icon.svg`, `FolioLogo.tsx`, and `SmileMotif.tsx`.

## 1b. VIXEN Contrast & UI Discipline
- Applied VIXEN evidence-based contrast laws from token zero:
  - Coral accent `#FF5A36` pairs with `#0A0A0A` ink (`5.55:1` AA pass) rather than white (`3.57:1` fail).
  - Muted text uses `#474742` (`>= 6.4:1` on `#DADADA` canvas and `8.4:1` on `#F5F5F2` cards), and placeholders use `#595954` (`6.9:1` on white).
  - Custom user portfolio accents dynamically compute WCAG luminance (`getContrastInk()`) so every button/badge stays readable on any accent color.
  - One dominant CTA per view, persistent navigation labels, two-channel active state indicators, and `tabular-nums` on all metrics.

## 2. Password & Token Hashing (Node `crypto`)
- MCP API tokens are generated with `crypto.randomBytes(32)` prefixed with `fl_live_`, shown once on creation, and stored as HMAC-SHA256 hashes keyed with `MCP_TOKEN_SALT` (`token_hash`) plus a short non-secret `token_prefix` for UI identification.
- NDA project passwords are hashed using Node's built-in `crypto.scryptSync` with per-project random salts and verified with `crypto.timingSafeEqual`. No native binary dependencies required.

## 3. Supabase Schema & RLS Isolation
- Every table has Row Level Security enabled (`ENABLE ROW LEVEL SECURITY`).
- `profiles.id` references `auth.users(id)` directly so `auth.uid() = id` enforces ownership without an extra lookup.
- A database trigger (`handle_new_user`) automatically creates a starter `profiles` row on signup so auth and onboarding stay atomic.
- `projects.password_hash` is revoked from `anon` SELECT (`REVOKE SELECT (password_hash) ON public.projects FROM anon`) and verified server-side only, preventing hash leaks on public pages.
- `page_views` stores a daily salted `visitor_hash` (SHA-256 of IP + User-Agent + UTC date + salt) instead of raw IPs or cookies so unique visitor metrics stay privacy-friendly with zero third-party trackers.

## 4. Service Layer Architecture (Shared by Dashboard, Public Routes, and MCP)
- All portfolio reads and writes flow through `src/lib/services/*`.
- Dashboard server actions, API routes, public pages, `llms.txt`, and the `/api/mcp` Streamable HTTP endpoint share the same typed service layer, keeping validation, RLS/scoping, and `activity_log` recording consistent across both `"dashboard"` and `"mcp"` sources.

## 5. MCP Protocol Implementation (`/api/mcp`)
- Implemented as a clean, standards-compliant Streamable HTTP JSON-RPC 2.0 MCP endpoint (`POST /api/mcp`, `GET /api/mcp` health/metadata, `DELETE /api/mcp`) supporting `initialize`, `notifications/initialized`, `ping`, `tools/list`, and `tools/call` without fragile transport dependencies, making it directly compatible with Vercel Functions, Claude Desktop/Code, Cursor, and any Streamable HTTP MCP client.
- Per-token rate limiting uses a sliding-window limiter with clear `429` JSON-RPC errors.
- Destructive tools (`delete_project`, `unpublish_project`) require `confirm: true`.

## 6. Image Compression & Uploads
- Uploaded images are validated for MIME type (`image/jpeg`, `image/png`, `image/webp`, `image/avif`) and file size (max 5 MB). Client-side canvas compression optimizes large images to WebP/JPEG before upload to Supabase Storage (`portfolio-media` bucket), keeping bandwidth and Vercel function payloads light.

## 7. Product Refinements (Post-Launch Review)
- **Single Signature Look (Studio Block):** Removed multi-theme selection and "free customization" framing so every Folio portfolio shares Folio's iconic Studio Block aesthetic (Light & Dark modes, custom accent with auto WCAG ink, font pairings, and reorderable sections).
- **Email-First Contact + Optional Settings Channels:** Removed all WhatsApp integrations. Buyers contact freelancers via email by default (built-in email contact form + optional direct email display), while `/dashboard/settings` lets freelancers toggle the contact form and optionally add any other contact channels (`extra_contacts`).
- **Optional Public Views Section:** Added `show_views` (toggleable in `/dashboard/settings` and `/dashboard/design`) so freelancers can choose whether to display their total portfolio visit counter publicly.

## 8. Phase A Audit — Supabase Removal & Neon + Kysely + Better Auth + Cloudinary Migration Plan

### 8.1 Complete Supabase Usage Inventory
- **Package dependencies (`package.json`):** `@supabase/supabase-js`, `@supabase/ssr`.
- **Environment variables (`.env.example`):** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (and `RESEND_FROM_EMAIL` -> standardized to `MAIL_FROM`).
- **Config (`next.config.ts`):** `images.remotePatterns` host `**.supabase.co` -> replace with `res.cloudinary.com`.
- **SQL & RLS folder (`supabase/`):**
  - `supabase/migrations/0001_initial_schema.sql`: `auth.users(id)` foreign key on `profiles.id`, `on_auth_user_created` trigger on `auth.users`, 12 tables with `ENABLE ROW LEVEL SECURITY` + RLS policies, `REVOKE SELECT (password_hash)`, and `storage.buckets` / `storage.objects` policies for `portfolio-media`.
  - `supabase/migrations/0002_studio_contact_views.sql`: `contact_email`, `contact_form_enabled`, `extra_contacts`, `show_views`.
  - `supabase/tests/rls_verification.sql`: Supabase RLS SQL test.
- **Client & middleware helpers (`src/lib/supabase/*` + `src/middleware.ts`):**
  - `env.ts`, `client.ts` (browser client), `server.ts` (SSR cookies client), `admin.ts` (service-role client), `middleware.ts` (`supabase.auth.getUser()` session refresh).
- **Auth layer & routes:**
  - `src/lib/auth-guard.ts` (`requireAuth`, `getApiAuth` using `supabase.auth.getUser()`).
  - `src/components/auth/AuthForm.tsx` (`supabase.auth.signUp`, `signInWithPassword`, `signInWithOAuth({ provider: "google" })`).
  - `src/app/login/page.tsx`, `src/app/signup/page.tsx` (`getSupabaseConfig()`).
  - `src/app/auth/callback/route.ts` (Supabase PKCE exchange), `src/app/auth/signout/route.ts` (`supabase.auth.signOut()`).
  - `src/components/dashboard/SetupRequiredBanner.tsx`.
- **Storage calls:**
  - `src/app/api/upload/route.ts` (`supabase.storage.from("portfolio-media").upload` + `getPublicUrl`).
  - `src/lib/mcp/tools.ts` (`upload_media_from_url` uploading to `portfolio-media` bucket).
- **Service layer & API/Page queries:**
  - `src/lib/services/activity.ts` & `src/lib/services/portfolio.ts` (every query took `SupabaseClient`).
  - API routes: `/api/analytics/view`, `/api/contact`, `/api/design`, `/api/mcp`, `/api/messages/[id]`, `/api/og/[username]`, `/api/onboarding`, `/api/profile`, `/api/profile/items`, `/api/projects`, `/api/projects/[id]`, `/api/projects/[id]/media`, `/api/projects/reorder`, `/api/projects/unlock`, `/api/settings`, `/api/tokens`, `/api/username/check`.
  - Server pages: `/dashboard/layout.tsx`, `/dashboard`, `/dashboard/profile`, `/dashboard/projects`, `/dashboard/design`, `/dashboard/inbox`, `/dashboard/integrations`, `/dashboard/activity`, `/dashboard/settings`, `/[username]`, `/[username]/[slug]`, `/[username]/llms.txt`.

### 8.2 Migration Plan (Phases B–E)
1. **Database & Migrations (Neon + Kysely + `pg`):**
   - Replace `supabase/` with plain SQL files in `migrations/`: `0001_better_auth.sql` (`user`, `session`, `account`, `verification`) and `0002_folio_schema.sql` (all 12 Folio tables with `profiles.user_id text not null unique references "user"(id) on delete cascade`, no RLS, plus Cloudinary `avatar_public_id`, `cover_public_id`, `project_media.public_id`, `width`, `height`).
   - Add `scripts/migrate.mjs` (`node --env-file=.env scripts/migrate.mjs`) using `DATABASE_URL_UNPOOLED` and tracking applied files in `schema_migrations` (no auto-apply on boot).
   - Runtime uses pooled `DATABASE_URL` via Kysely + `pg.Pool` (`src/lib/db/index.ts`, `src/lib/db/types.ts`).
2. **Auth (Better Auth + Kysely Adapter):**
   - Configure `src/lib/auth.ts` with `betterAuth`, Kysely `PostgresDialect`, email/password enabled, and Google OAuth enabled conditionally when `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` exist (callback `/api/auth/callback/google`, UI button hidden if unconfigured).
   - Mount `/api/auth/[...all]/route.ts` with rate limiting on sign-up and sign-in POSTs; add `getSession()` (`src/lib/auth-guard.ts`) and lightweight cookie-check middleware protecting `/dashboard/*` and `/onboarding`.
   - Ensure Google signups auto-provision an incomplete profile and funnel through `/onboarding` (claim username) before `/dashboard`.
3. **Service-Layer Authorization (Replacing RLS):**
   - Every user read/write in `src/lib/services/portfolio.ts` takes `profileId` resolved server-side from `getSession()` or a verified hashed MCP token — never from client payloads.
   - Add automated tests (`tests/authorization.test.mjs`) verifying User A cannot read, update, reorder, or delete User B's projects, media, messages, profile items, or MCP tokens.
4. **Media (Signed Cloudinary Uploads):**
   - Implement `src/lib/cloudinary.ts` using `node:crypto` SHA-1 signatures (`CLOUDINARY_API_SECRET` strictly server-side), per-user folder `folio/{profile_id}/...`, `/api/media/signature` (rate-limited, authenticated), server-side asset destruction on media/cover/avatar/account deletion, and responsive Cloudinary URL transforms for thumbnails, gallery, and OG images.
5. **Dashboard, Analytics & MCP:**
   - Wire every dashboard page (including dedicated `/dashboard/analytics`, password change & Cloudinary-cleaning account delete in `/dashboard/settings`, reorderable profile sections) and public route to Neon via Kysely.
   - Re-wire `/api/mcp` and `upload_media_from_url` onto Kysely + Cloudinary while preserving all 19 tools, `confirm: true` guards, per-token rate limiting, and `activity_log` tracking.

## 9. Phase B–E Migration Implementation Notes
- **Neon + Kysely:** Runtime uses a pooled `pg.Pool` (`DATABASE_URL`, cached on `globalThis` for Next.js HMR/serverless). Plain SQL migrations (`migrations/0001_better_auth.sql`, `migrations/0002_folio_schema.sql`) run manually via `node --env-file=.env scripts/migrate.mjs` using `DATABASE_URL_UNPOOLED`.
- **Better Auth + Conditional Google OAuth:** Better Auth owns `"user"`, `"session"`, `"account"`, and `"verification"`. Google OAuth (`/api/auth/callback/google`) activates only when both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are present; otherwise the UI cleanly hides the Google button. First-time Google signups auto-provision an incomplete `profiles` row and flow through `/onboarding` (claim username) before `/dashboard`.
- **Service-Layer Authorization:** Every private read and write in `src/lib/services/portfolio.ts` scopes queries by server-resolved `profileId` (from `getSession()` or hashed MCP bearer token) — no API route accepts `profile_id` from client input. Verified by `tests/authorization.test.mjs`.
- **Cloudinary Signed Uploads:** Browser requests a SHA-1 signature from `/api/media/signature` (authenticated + rate-limited) and uploads directly to `folio/{profileId}/{folder}`. `CLOUDINARY_API_SECRET` stays strictly server-side. Removing media, replacing avatars/covers, or deleting an account destroys the corresponding Cloudinary assets via `destroyCloudinaryAsset()`.
- **Rate Limiting:** Sliding-window rate limits protect `/api/auth/[...all]` (signup, login, change-password), `/api/contact`, `/api/mcp`, and `/api/media/signature`.
