# FOLIO — Build Handoff

Built by LONERXONE. Repo: https://github.com/LONERXONE-ops/folio
Logo file: public/brand/folio-logo.jpg (convert to SVG early and use it for the
favicon, nav logo, and OG images).

## 0. Instructions for the building agent
- Read this whole file before writing code. Build in the order in section 10.
- Finish and verify one milestone before starting the next. Commit after each.
- Keep the code simple and typed (TypeScript strict). No dead code, no placeholder
  features that do nothing.
- Never store secrets in the repo. Use .env.local and keep a .env.example.
- Mobile-first everywhere. Most buyers open portfolio links on phones.
- If something here is ambiguous, pick the simplest option and note it in DECISIONS.md.

## 1. What Folio is
Folio is a hosted portfolio platform for freelancers (designers, developers, editors,
writers, photographers, anyone). A freelancer signs up, uploads their work,
customizes the page to reflect their skills and experience, and shares one link with
buyers. Folio also gives every freelancer an MCP connection so their AI assistant can
manage the portfolio for them.
Folio is NOT a social network and NOT a marketplace. No feed, no job board, no
payments between users in v1. It is the best place to SHOW work.

Positioning: free customization (competitors lock it behind paid plans), an MCP that
can actually edit the portfolio, and sharing that looks great on WhatsApp and X.

## 2. Users
- Freelancer (owner): signs up, builds and manages the portfolio
- Buyer (visitor): opens the link, browses work, contacts the freelancer. No account.
- AI assistant (via MCP): acts on behalf of a freelancer using their token

## 3. Stack
- Next.js (App Router) + TypeScript (strict) + Tailwind
- Supabase: Postgres, Auth, Storage. Row Level Security on EVERY table.
- MCP server in TypeScript, Streamable HTTP, served from the same Next.js app
  (route: /api/mcp), sharing the same service layer as the dashboard
- Deploy: Vercel. Image optimization on upload.
- Email notifications: Resend (or Supabase SMTP)

## 4. Brand and style direction (derived from the logo)
The logo is a chunky, solid black rounded block with a soft inset face panel and a
small smile. Folio should feel like that: confident, friendly, tactile.

- Palette: ink black #0A0A0A, soft grey background #DADADA (page canvas), off-white
  #F5F5F2 (cards and panels), plus ONE accent color used sparingly (default: a warm
  electric tone, e.g. #FF5A36). Dark mode inverts: near-black canvas, off-white ink.
- Shape language: thick rounded rectangles, generous radii (16 to 28px), solid fills.
- Depth: hard offset shadows instead of blur, like the logo's 3D block
  (example: 6px 6px 0 #0A0A0A). Pressed state on buttons shifts the shadow in.
- Typography: a bold grotesk for headings (Bricolage Grotesque or Space Grotesk),
  Inter for body. Big headings, tight tracking, lots of whitespace.
- Personality: playful but premium. Small smile motif (the logo mouth) can appear in
  empty states, loading states and the 404 page. Microcopy is casual and warm.
- Motion: snappy and springy (150 to 250ms), block "press" interactions, no heavy
  parallax. Respect prefers-reduced-motion.
- The platform chrome (landing page, dashboard) uses this style. Individual freelancer
  portfolios use the selectable portfolio themes in section 6.5 so they can look
  different from Folio itself.

## 5. Routes
- /                      landing page (pitch, theme showcase, MCP demo, signup CTA)
- /signup, /login
- /onboarding            username, profession, starter theme
- /dashboard             overview and view stats
- /dashboard/projects    list, add, edit, reorder
- /dashboard/profile     bio, skills, experience, services, testimonials, links
- /dashboard/design      theme, colors, fonts, section order and visibility, live preview
- /dashboard/inbox       buyer messages
- /dashboard/integrations  MCP token management and setup instructions
- /dashboard/activity    activity log (dashboard + MCP actions)
- /dashboard/settings    username, account, delete account
- /[username]            public portfolio
- /[username]/[project-slug]   public project or case study page
- /api/mcp               MCP endpoint
- /api/og/[username]     generated Open Graph images
- /[username]/llms.txt   machine-readable summary of the portfolio

## 6. Features

### 6.1 Auth and onboarding
- Email + password and Google login (Supabase Auth)
- Onboarding: pick unique username (reserved words blocked), pick profession,
  pick starter theme. Target: signup to live page in under 5 minutes.
- Username becomes the public link: folio domain + /username

### 6.2 Public portfolio (section based)
A portfolio is an ordered list of sections the owner can reorder, show or hide:
Hero, About, Work Grid, Featured Project, Skills, Experience Timeline,
Services and Pricing, Testimonials, Contact.
- Fully responsive, fast, lazy-loaded media
- Availability badge (Open to work / Busy)
- "Hire me" button opens the contact form; optional WhatsApp contact button
- Footer badge "Made with Folio" (removable on a paid plan later)

### 6.3 Projects
- Fields: title, slug, description, role, client (optional), year, tags, cover image,
  gallery (images, video embeds, PDFs, external links), outcome or results
- Optional case study layout: Problem, Process, Solution, Result
- Draft or published, featured flag, drag-to-reorder
- Per-project visibility: public, unlisted (link only), or password protected
  (for NDA work)

### 6.4 Profile data
- Name, headline, bio, avatar, location, availability
- Skills with level, experience entries, services with starting price,
  testimonials (manual entry), social and external links

### 6.5 Customization (free for everyone)
- 6 to 8 starter themes mapped to professions (designer, developer, writer,
  photographer, video editor, general)
- Accent color picker, font pairing presets, light and dark mode
- Layout variants per section (Work Grid: masonry, grid, list)
- Live preview inside the dashboard while editing

### 6.6 Sharing
- Clean link, copy button, QR code
- Open Graph and Twitter preview images per portfolio and per project, so links look
  great when shared on WhatsApp and X
- WhatsApp share button

### 6.7 Buyer contact
- Contact form delivers to the dashboard inbox and sends an email notification
- Spam protection: rate limiting plus honeypot (add captcha only if needed)

### 6.8 Analytics (basic, privacy friendly)
- Views, unique visitors, top projects, referrers, country
- No invasive tracking, no third-party trackers on public portfolios

### 6.9 MCP server (owner-side, read and write)
Auth: per-user API token created at /dashboard/integrations. Tokens are shown once,
stored hashed, revocable, and scoped to that user's data only.
Tools:
- get_portfolio (full current state)
- add_project, update_project, delete_project, reorder_projects
- publish_project, unpublish_project
- upload_media_from_url
- update_profile (bio, headline, availability)
- add_skill, remove_skill, add_experience, update_experience, add_testimonial
- set_section_visibility, reorder_sections, set_theme
- get_analytics, list_messages (read only)
Rules:
- Destructive actions (delete, unpublish) need an explicit confirm parameter
- Rate limit per token
- Every MCP action is written to the activity log with source "mcp"
- Integrations page shows copy-paste setup instructions for Claude and other MCP clients

### 6.10 Public read-only portfolio MCP and llms.txt (v2, design for it now)
Each published portfolio exposes a read-only, anonymous endpoint so a buyer's AI
agent can ask questions about the freelancer and get cited answers grounded in the
portfolio data (projects, skills, experience, services). Also serve /[username]/llms.txt.
Owner can toggle this on or off. Keep the service layer clean so this is easy to add.

## 7. Data model (Postgres, all tables have RLS)
- profiles: id, username (unique), display_name, headline, bio, avatar_url, location,
  availability, theme, accent, font, mode, public_mcp_enabled, created_at
- sections: id, profile_id, type, position, visible, config (jsonb)
- projects: id, profile_id, slug, title, description, role, client, year, tags (text[]),
  cover_url, status, featured, position, visibility, password_hash, case_study (jsonb)
- project_media: id, project_id, type, url, position, alt_text
- skills, experiences, services, testimonials: all linked to profile_id
- messages: id, profile_id, sender_name, sender_email, body, read, created_at
- page_views: id, profile_id, project_id, referrer, country, created_at
- api_tokens: id, profile_id, name, token_hash, last_used_at, revoked
- activity_log: id, profile_id, source (dashboard or mcp), action, meta, created_at

## 8. Non-functional requirements
- RLS on all tables. Users can only read and write their own rows.
- Hash MCP tokens and project passwords. Never log secrets.
- Upload limits, file type checks, image compression, alt text fields
- Reserved usernames: admin, api, login, signup, dashboard, onboarding, settings,
  folio, support, about, pricing, terms, privacy
- Lighthouse 90+ on public pages, per-portfolio SEO metadata
- Accessible: keyboard navigation, contrast-safe themes, reduced motion

## 9. Env vars (.env.example)
NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
NEXT_PUBLIC_SITE_URL, RESEND_API_KEY, MCP_TOKEN_SALT

## 10. Build order (finish and verify each before the next)
1. Repo setup, design tokens from section 4, auth, DB schema and RLS
2. Onboarding, profile editor, one theme, public page at /username
3. Projects, media upload, project pages
4. Section system (reorder, hide, layouts) and theme customization with live preview
5. Sharing polish: OG images, QR, copy link, WhatsApp share
6. Contact form, inbox, email notifications
7. Analytics
8. MCP server, integrations page, activity log
9. Landing page, empty states with the smile motif, 404, polish, launch
10. Later: public read-only MCP and llms.txt, custom domains, paid tiers,
    private and password links, AI case study writer, resume PDF export

## 11. Out of scope for v1
Social feed, in-platform payments or escrow, marketplace or job board, message threads,
team or agency accounts, native mobile app.

## 12. Definition of done per milestone
Works on mobile width (375px) and desktop, no console errors, RLS verified with a
second test account, committed with a clear message.
