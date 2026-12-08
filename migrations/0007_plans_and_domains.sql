-- Migration 0007: Free & Pro plan tiers + freelancer custom domains
-- Safe, additive, backward compatible (all existing profiles default to 'free').
-- Do NOT auto-apply; run via: npm run db:migrate

alter table public.profiles
  add column if not exists plan text not null default 'free'
    check (plan in ('free', 'pro')),
  add column if not exists custom_domain text,
  add column if not exists custom_domain_verified boolean not null default false,
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text;

create unique index if not exists idx_profiles_custom_domain_unique
  on public.profiles (lower(custom_domain))
  where custom_domain is not null and custom_domain <> '';
