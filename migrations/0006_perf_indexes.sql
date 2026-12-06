-- 0006_perf_indexes.sql
-- Composite & lookup indexes for Neon Postgres (Frankfurt) + Vercel fra1 hot paths.
-- Do NOT auto-apply; run via: npm run db:migrate

CREATE INDEX IF NOT EXISTS idx_profiles_username_lower
  ON profiles (lower(username));

CREATE INDEX IF NOT EXISTS idx_sections_profile_position
  ON sections (profile_id, position);

CREATE INDEX IF NOT EXISTS idx_projects_profile_status_vis_pos
  ON projects (profile_id, status, visibility, position);

CREATE INDEX IF NOT EXISTS idx_projects_profile_slug
  ON projects (profile_id, slug);

CREATE INDEX IF NOT EXISTS idx_project_media_project_position
  ON project_media (project_id, position);

CREATE INDEX IF NOT EXISTS idx_page_views_profile_created_desc
  ON page_views (profile_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_messages_profile_created_desc
  ON messages (profile_id, created_at DESC);
