-- 0005_design_controls.sql
-- Adds structured, versioned Studio Block style controls (profiles.design jsonb)
-- Safe to run on existing databases; backfills defaults from existing mode/accent/font/show_views.
-- Do NOT auto-apply; run via: npm run db:migrate

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS design jsonb NOT NULL DEFAULT '{"version":1}'::jsonb;

UPDATE profiles
SET design = jsonb_build_object(
  'version', 1,
  'appearance', COALESCE(mode, 'light'),
  'visitorThemeToggle', false,
  'accent', COALESCE(NULLIF(accent, ''), '#FF5A36'),
  'fontPairing', COALESCE(NULLIF(font, ''), 'bricolage-inter'),
  'corners', 'soft',
  'outlines', 'bold',
  'shadow', 'hard',
  'density', 'comfortable',
  'headerStyle', 'floating',
  'heroVariant', 'light',
  'coverMode', 'image',
  'coverFocal', 'center',
  'coverColor', '#141412',
  'cardStyle', 'expandable',
  'gridLayout', '2-col',
  'ctaLabel', 'Get in touch',
  'ctaTarget', 'contact_form',
  'showViews', COALESCE(show_views, false),
  'showMadeWithFolio', true
)
WHERE design IS NULL OR design = '{}'::jsonb OR NOT (design ? 'corners');
