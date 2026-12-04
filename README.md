# Folio

The best place for freelancers to show their work — built around Folio's signature Studio Block design, email-first buyer contact with optional extra contact channels, a toggleable public views counter, privacy-friendly analytics, and a Streamable HTTP MCP server (`/api/mcp`).

Built by **LONERXONE**.

## Stack

- **Framework:** Next.js 15 (App Router) + TypeScript (strict) + Tailwind CSS v4
- **Backend:** Supabase (Postgres + Row Level Security on every table, Auth, Storage)
- **MCP Server:** Streamable HTTP JSON-RPC 2.0 at `/api/mcp` sharing the same typed service layer (`src/lib/services/portfolio.ts`)
- **Email:** Resend notifications for buyer contact inquiries
- **OG Images:** Dynamic 1200×630 PNG previews via `next/og` at `/api/og/[username]`

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Supabase, Resend, and `MCP_TOKEN_SALT` values.
3. Run the database schema & RLS migration in your Supabase SQL Editor:
   - `supabase/migrations/0001_initial_schema.sql`
4. Verify Row Level Security isolation between two test accounts:
   - Run `supabase/tests/rls_verification.sql` in the Supabase SQL Editor (wrapped in a `BEGIN ... ROLLBACK` transaction).
5. Start the dev server:
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000` (or `http://localhost:3000/demo` for an instant interactive portfolio preview).

## Quality Checks

```bash
npm run typecheck
npm run lint
npm run build
```
