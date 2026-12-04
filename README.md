# Folio

The best place for freelancers to show their work — built around Folio's signature **Studio Block** design, email-first buyer contact with optional extra contact channels, a toggleable public views counter, privacy-friendly analytics, signed Cloudinary media uploads, and a Streamable HTTP MCP server (`/api/mcp`).

Built by **LONERXONE**.

## Stack

- **Framework:** Next.js 15 (App Router) + TypeScript (strict) + Tailwind CSS v4
- **Database:** Neon Postgres (`DATABASE_URL` pooled for runtime, `DATABASE_URL_UNPOOLED` direct for migrations) accessed via **Kysely** + `pg`
- **Auth:** **Better Auth** (Kysely adapter, email/password + optional Google OAuth at `/api/auth/callback/google`)
- **Media:** **Cloudinary** signed server-side uploads (`node:crypto` SHA-1, per-user folders `folio/{profile_id}/...`, responsive transforms, automatic remote cleanup on delete)
- **MCP Server:** Streamable HTTP JSON-RPC 2.0 at `/api/mcp` sharing the exact same Kysely service layer (`src/lib/services/portfolio.ts`)
- **Email:** Resend (`RESEND_API_KEY`, `MAIL_FROM`) for buyer inquiry notifications
- **OG Images:** Dynamic 1200×630 PNG previews via `next/og` at `/api/og/[username]`

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` (or `.env`) and fill in your Neon, Better Auth, Cloudinary, Resend, and optional Google OAuth values.
3. Apply SQL migrations using your unpooled Neon connection string:
   ```bash
   node --env-file=.env.local scripts/migrate.mjs
   ```
4. Start the dev server:
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000` (or `http://localhost:3000/demo` for an instant interactive portfolio preview).

## Quality & Security Checks

```bash
npm run typecheck
npm run lint
npm run test:authz
npm run build
```
