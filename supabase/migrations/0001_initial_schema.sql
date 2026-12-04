-- =============================================================================
-- FOLIO — Initial Postgres Schema & Row Level Security (RLS)
-- =============================================================================
-- Run in Supabase SQL Editor or via `supabase db push`.
-- Every table has RLS enabled. Users can only modify their own rows.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. PROFILES
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text not null default '',
  headline text not null default '',
  bio text not null default '',
  avatar_url text,
  location text not null default '',
  profession text not null default 'general',
  availability text not null default 'open' check (availability in ('open', 'busy')),
  contact_email text not null default '',
  contact_form_enabled boolean not null default true,
  extra_contacts jsonb not null default '[]'::jsonb,
  show_views boolean not null default true,
  links jsonb not null default '[]'::jsonb,
  theme text not null default 'studio',
  accent text not null default '#FF5A36',
  font text not null default 'bricolage-inter',
  mode text not null default 'light' check (mode in ('light', 'dark')),
  public_mcp_enabled boolean not null default true,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (
    username is null
    or (
      username ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$'
      and username not in (
        'admin', 'api', 'login', 'signup', 'dashboard', 'onboarding',
        'settings', 'folio', 'support', 'about', 'pricing', 'terms',
        'privacy', 'auth', 'mcp', 'og'
      )
    )
  )
);

create index if not exists idx_profiles_username on public.profiles (username);

-- -----------------------------------------------------------------------------
-- 2. SECTIONS
-- -----------------------------------------------------------------------------
create table if not exists public.sections (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (
    type in (
      'hero', 'about', 'work_grid', 'featured_project', 'skills',
      'experience', 'services', 'testimonials', 'contact'
    )
  ),
  position integer not null default 0,
  visible boolean not null default true,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (profile_id, type)
);

create index if not exists idx_sections_profile_pos on public.sections (profile_id, position);

-- -----------------------------------------------------------------------------
-- 3. PROJECTS
-- -----------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null,
  title text not null,
  description text not null default '',
  role text not null default '',
  client text,
  year text not null default '',
  tags text[] not null default '{}'::text[],
  cover_url text,
  cover_alt text not null default '',
  outcome text not null default '',
  external_url text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  featured boolean not null default false,
  position integer not null default 0,
  visibility text not null default 'public' check (visibility in ('public', 'unlisted', 'password')),
  password_hash text,
  case_study jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, slug)
);

create index if not exists idx_projects_profile_pos on public.projects (profile_id, position);
create index if not exists idx_projects_profile_status on public.projects (profile_id, status);

-- -----------------------------------------------------------------------------
-- 4. PROJECT MEDIA
-- -----------------------------------------------------------------------------
create table if not exists public.project_media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  type text not null check (type in ('image', 'video', 'pdf', 'link')),
  url text not null,
  position integer not null default 0,
  alt_text text not null default '',
  caption text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_project_media_project_pos on public.project_media (project_id, position);

-- -----------------------------------------------------------------------------
-- 5. SKILLS
-- -----------------------------------------------------------------------------
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  level text not null default 'proficient' check (level in ('beginner', 'intermediate', 'proficient', 'expert')),
  category text not null default 'General',
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_skills_profile on public.skills (profile_id, position);

-- -----------------------------------------------------------------------------
-- 6. EXPERIENCES
-- -----------------------------------------------------------------------------
create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role text not null,
  company text not null,
  location text not null default '',
  start_date text not null,
  end_date text,
  current boolean not null default false,
  description text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_experiences_profile on public.experiences (profile_id, position);

-- -----------------------------------------------------------------------------
-- 7. SERVICES
-- -----------------------------------------------------------------------------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null default '',
  starting_price text not null default '',
  delivery_time text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_services_profile on public.services (profile_id, position);

-- -----------------------------------------------------------------------------
-- 8. TESTIMONIALS
-- -----------------------------------------------------------------------------
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  author_name text not null,
  author_role text not null default '',
  company text not null default '',
  quote text not null,
  avatar_url text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_testimonials_profile on public.testimonials (profile_id, position);

-- -----------------------------------------------------------------------------
-- 9. MESSAGES (Buyer Contact Inbox)
-- -----------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  sender_name text not null,
  sender_email text not null,
  body text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_profile_created on public.messages (profile_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 10. PAGE VIEWS (Privacy-friendly analytics)
-- -----------------------------------------------------------------------------
create table if not exists public.page_views (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  visitor_hash text not null default '',
  referrer text not null default 'direct',
  country text not null default 'Unknown',
  created_at timestamptz not null default now()
);

create index if not exists idx_page_views_profile_created on public.page_views (profile_id, created_at desc);
create index if not exists idx_page_views_project on public.page_views (project_id);

-- -----------------------------------------------------------------------------
-- 11. API TOKENS (MCP owner tokens — stored hashed)
-- -----------------------------------------------------------------------------
create table if not exists public.api_tokens (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  token_prefix text not null,
  token_hash text not null unique,
  last_used_at timestamptz,
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_api_tokens_profile on public.api_tokens (profile_id);
create index if not exists idx_api_tokens_hash on public.api_tokens (token_hash);

-- -----------------------------------------------------------------------------
-- 12. ACTIVITY LOG (Dashboard + MCP actions)
-- -----------------------------------------------------------------------------
create table if not exists public.activity_log (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  source text not null check (source in ('dashboard', 'mcp')),
  action text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_log_profile_created on public.activity_log (profile_id, created_at desc);

-- -----------------------------------------------------------------------------
-- TRIGGERS: updated_at + auto-create profile on signup
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) ON EVERY TABLE
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.sections enable row level security;
alter table public.projects enable row level security;
alter table public.project_media enable row level security;
alter table public.skills enable row level security;
alter table public.experiences enable row level security;
alter table public.services enable row level security;
alter table public.testimonials enable row level security;
alter table public.messages enable row level security;
alter table public.page_views enable row level security;
alter table public.api_tokens enable row level security;
alter table public.activity_log enable row level security;

-- Prevent anonymous role from ever selecting project password hashes
revoke select (password_hash) on public.projects from anon;

-- --- PROFILES ---
create policy "Public profiles are viewable by username"
  on public.profiles for select
  using (username is not null and onboarding_completed = true);

create policy "Owners can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Owners can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Owners can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Owners can delete own profile"
  on public.profiles for delete
  using (auth.uid() = id);

-- --- SECTIONS ---
create policy "Public can read visible sections of published profiles"
  on public.sections for select
  using (
    visible = true
    and exists (
      select 1 from public.profiles p
      where p.id = sections.profile_id
        and p.username is not null
        and p.onboarding_completed = true
    )
  );

create policy "Owners manage own sections"
  on public.sections for all
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

-- --- PROJECTS ---
create policy "Public can read published projects"
  on public.projects for select
  using (
    status = 'published'
    and exists (
      select 1 from public.profiles p
      where p.id = projects.profile_id
        and p.username is not null
        and p.onboarding_completed = true
    )
  );

create policy "Owners manage own projects"
  on public.projects for all
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

-- --- PROJECT MEDIA ---
create policy "Public can read media of published projects"
  on public.project_media for select
  using (
    exists (
      select 1 from public.projects pr
      join public.profiles p on p.id = pr.profile_id
      where pr.id = project_media.project_id
        and pr.status = 'published'
        and p.username is not null
        and p.onboarding_completed = true
    )
  );

create policy "Owners manage own project media"
  on public.project_media for all
  using (
    exists (
      select 1 from public.projects pr
      where pr.id = project_media.project_id
        and pr.profile_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.projects pr
      where pr.id = project_media.project_id
        and pr.profile_id = auth.uid()
    )
  );

-- --- SKILLS ---
create policy "Public can read skills of published profiles"
  on public.skills for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = skills.profile_id
        and p.username is not null
        and p.onboarding_completed = true
    )
  );

create policy "Owners manage own skills"
  on public.skills for all
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

-- --- EXPERIENCES ---
create policy "Public can read experiences of published profiles"
  on public.experiences for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = experiences.profile_id
        and p.username is not null
        and p.onboarding_completed = true
    )
  );

create policy "Owners manage own experiences"
  on public.experiences for all
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

-- --- SERVICES ---
create policy "Public can read services of published profiles"
  on public.services for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = services.profile_id
        and p.username is not null
        and p.onboarding_completed = true
    )
  );

create policy "Owners manage own services"
  on public.services for all
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

-- --- TESTIMONIALS ---
create policy "Public can read testimonials of published profiles"
  on public.testimonials for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = testimonials.profile_id
        and p.username is not null
        and p.onboarding_completed = true
    )
  );

create policy "Owners manage own testimonials"
  on public.testimonials for all
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

-- --- MESSAGES (Private to owner; public inserts go via server route / controlled policy) ---
create policy "Owners read and manage own messages"
  on public.messages for select
  using (auth.uid() = profile_id);

create policy "Owners update own messages"
  on public.messages for update
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

create policy "Owners delete own messages"
  on public.messages for delete
  using (auth.uid() = profile_id);

create policy "Public can submit contact message to published profile"
  on public.messages for insert
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = messages.profile_id
        and p.username is not null
        and p.onboarding_completed = true
    )
  );

-- --- PAGE VIEWS (Private to owner; public inserts via API route) ---
create policy "Owners read own page views"
  on public.page_views for select
  using (auth.uid() = profile_id);

create policy "Public can record page view for published profile"
  on public.page_views for insert
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = page_views.profile_id
        and p.username is not null
        and p.onboarding_completed = true
    )
  );

-- --- API TOKENS (Strictly owner-only) ---
create policy "Owners manage own api tokens"
  on public.api_tokens for all
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

-- --- ACTIVITY LOG (Strictly owner-only) ---
create policy "Owners read own activity log"
  on public.activity_log for select
  using (auth.uid() = profile_id);

create policy "Owners insert own activity log"
  on public.activity_log for insert
  with check (auth.uid() = profile_id);

-- =============================================================================
-- STORAGE BUCKET & POLICIES (portfolio-media)
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-media',
  'portfolio-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf']
)
on conflict (id) do nothing;

create policy "Public read access for portfolio media"
  on storage.objects for select
  using (bucket_id = 'portfolio-media');

create policy "Authenticated users upload into own folder"
  on storage.objects for insert
  with check (
    bucket_id = 'portfolio-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Authenticated users update own folder media"
  on storage.objects for update
  using (
    bucket_id = 'portfolio-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Authenticated users delete own folder media"
  on storage.objects for delete
  using (
    bucket_id = 'portfolio-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
