-- =============================================================================
-- FOLIO — Migration 0002: Public Views Toggle & Settings Contact Options
-- =============================================================================

alter table public.profiles
  add column if not exists contact_email text not null default '',
  add column if not exists contact_form_enabled boolean not null default true,
  add column if not exists extra_contacts jsonb not null default '[]'::jsonb,
  add column if not exists show_views boolean not null default true;

-- Standardize existing profiles on Folio's signature Studio Block aesthetic
update public.profiles set theme = 'studio' where theme is distinct from 'studio';
