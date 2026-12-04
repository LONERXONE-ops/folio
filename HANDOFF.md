# FOLIO — Build Handoff (Current Architecture)

Built by LONERXONE. Repo: https://github.com/LONERXONE-ops/folio
Logo: `public/brand/folio-logo.jpg` -> traced to `public/brand/folio-logo.svg` & `src/app/icon.svg`.

## Locked Product Decisions
- **Single signature look:** **Studio Block** (`STUDIO_THEME`), Light and Dark modes, custom accent with automatic WCAG contrast ink, font pairings, and reorderable sections.
- **Email-first buyer contact:** Buyers contact freelancers by email (built-in contact form + optional direct `contact_email`). Freelancers can optionally add extra contact channels (`extra_contacts`: calendar, LinkedIn, X, Telegram, Discord, phone) in `/dashboard/settings`.
- **Share channels:** Copy link, QR code, Email link, and Share on X.
- **Toggleable public views section:** Freelancers can turn their public portfolio visit counter (`show_views`) on or off anytime.
- **VIXEN Accessibility Standard:** Maintain 5/5 contrast (primary `>= 6.38:1`, secondary `>= 6.68:1`, icons `>= 6.38:1`).

## Stack
- **Next.js (App Router)** + **TypeScript (strict)** + **Tailwind CSS v4**
- **Neon Postgres** via **Kysely** + `pg` (`DATABASE_URL` pooled for runtime, `DATABASE_URL_UNPOOLED` direct for migrations)
- **Better Auth** (Kysely adapter, email/password + optional Google OAuth when `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` are configured)
- **Cloudinary** signed server-side uploads (`node:crypto` SHA-1 signatures via `/api/media/signature`, per-user folders `folio/{profile_id}/...`, responsive transforms, asset destruction on delete)
- **Migrations:** Plain SQL in `migrations/*.sql`, tracked in `schema_migrations`, applied manually with `node --env-file=.env scripts/migrate.mjs`
- **Authorization:** Service-layer ownership enforcement strictly scoped by server-resolved `profile_id` (tested in `tests/authorization.test.mjs`)
- **MCP Server:** Streamable HTTP JSON-RPC 2.0 at `/api/mcp` sharing `src/lib/services/portfolio.ts`
- **Email:** Resend (`RESEND_API_KEY`, `MAIL_FROM`)
- **Hosting:** Vercel

## Routes
- `/` — landing page (Studio Block hero, interactive Studio Block showcase, feature bento, interactive MCP demo)
- `/signup`, `/login`, `/onboarding`
- `/dashboard` — overview & profile completeness checklist
- `/dashboard/profile` — bio, Cloudinary avatar, availability, links, reorderable skills, experience, services, testimonials
- `/dashboard/projects` — CRUD, drag-reorder, Cloudinary cover & gallery media, case studies, visibility (public / unlisted / password)
- `/dashboard/design` — Light/Dark Studio appearance, accent, font, section order/visibility, `show_views` toggle, live preview
- `/dashboard/inbox` — buyer messages, read/unread, delete, email reply
- `/dashboard/analytics` — 30d/7d views, unique visitors, 14-day chart, top projects, referrers, countries
- `/dashboard/integrations` — hashed MCP tokens & Claude/Cursor setup
- `/dashboard/activity` — chronological dashboard + MCP audit log
- `/dashboard/settings` — username, contact options, `show_views`, `llms.txt`, password change, full account + Cloudinary asset deletion
- `/[username]`, `/[username]/[slug]`, `/[username]/llms.txt`, `/api/og/[username]`, `/api/mcp`, `/demo`
