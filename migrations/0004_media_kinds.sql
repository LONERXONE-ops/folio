-- =============================================================================
-- FOLIO — Migration 0004: Unified Media Viewers & Extended Project Media
-- Do NOT auto-apply. Run manually via:
--   node --env-file=.env.local scripts/migrate.mjs
-- =============================================================================

-- 1. Add extended media columns to public.project_media (idempotent)
ALTER TABLE public.project_media
  ADD COLUMN IF NOT EXISTS kind text,
  ADD COLUMN IF NOT EXISTS provider text NOT NULL DEFAULT 'other',
  ADD COLUMN IF NOT EXISTS embed_id text,
  ADD COLUMN IF NOT EXISTS poster_url text,
  ADD COLUMN IF NOT EXISTS poster_public_id text,
  ADD COLUMN IF NOT EXISTS duration_seconds integer,
  ADD COLUMN IF NOT EXISTS size_bytes bigint,
  ADD COLUMN IF NOT EXISTS mime_type text,
  ADD COLUMN IF NOT EXISTS transcript text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

-- 2. Backfill kind from legacy type column so existing rows keep working seamlessly
UPDATE public.project_media
SET kind = CASE
  WHEN type IN ('image', 'video', 'pdf', 'link') THEN type
  ELSE 'image'
END
WHERE kind IS NULL;

-- Backfill provider for existing Cloudinary assets
UPDATE public.project_media
SET provider = 'cloudinary'
WHERE provider = 'other'
  AND url LIKE '%res.cloudinary.com%';

-- Enforce default and NOT NULL on kind
ALTER TABLE public.project_media
  ALTER COLUMN kind SET DEFAULT 'image',
  ALTER COLUMN kind SET NOT NULL;

-- 3. Update CHECK constraints to support all 10 media kinds and 11 providers
ALTER TABLE public.project_media
  DROP CONSTRAINT IF EXISTS project_media_type_check,
  DROP CONSTRAINT IF EXISTS project_media_kind_check,
  DROP CONSTRAINT IF EXISTS project_media_provider_check;

ALTER TABLE public.project_media
  ADD CONSTRAINT project_media_type_check CHECK (
    type IN (
      'image', 'video', 'audio', 'pdf', 'model3d',
      'lottie', 'embed', 'code', 'link', 'file'
    )
  ),
  ADD CONSTRAINT project_media_kind_check CHECK (
    kind IN (
      'image', 'video', 'audio', 'pdf', 'model3d',
      'lottie', 'embed', 'code', 'link', 'file'
    )
  ),
  ADD CONSTRAINT project_media_provider_check CHECK (
    provider IN (
      'youtube', 'vimeo', 'loom', 'spotify', 'soundcloud',
      'figma', 'codepen', 'behance', 'googleslides', 'cloudinary', 'other'
    )
  );

CREATE INDEX IF NOT EXISTS idx_project_media_kind
  ON public.project_media (project_id, kind);
