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
