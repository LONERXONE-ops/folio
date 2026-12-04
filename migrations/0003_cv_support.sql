-- Folio migration 0003: Optional downloadable CV (PDF) on freelancer profiles

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cv_url text,
  ADD COLUMN IF NOT EXISTS cv_public_id text,
  ADD COLUMN IF NOT EXISTS cv_filename text NOT NULL DEFAULT '';
