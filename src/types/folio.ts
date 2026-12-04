export type AvailabilityStatus = "open" | "busy";
export type ThemeMode = "light" | "dark";
export type ProjectStatus = "draft" | "published";
export type ProjectVisibility = "public" | "unlisted" | "password";
export type MediaType = "image" | "video" | "pdf" | "link";
export type SkillLevel = "beginner" | "intermediate" | "proficient" | "expert";
export type ActivitySource = "dashboard" | "mcp";

export type SectionType =
  | "hero"
  | "about"
  | "work_grid"
  | "featured_project"
  | "skills"
  | "experience"
  | "services"
  | "testimonials"
  | "contact";

export type WorkGridLayout = "grid" | "masonry" | "list";

export type ThemeId = "studio";

export type FontPairingId =
  | "bricolage-inter"
  | "space-inter"
  | "serif-sans"
  | "mono-sans";

export type ProfessionId =
  | "designer"
  | "developer"
  | "writer"
  | "photographer"
  | "video-editor"
  | "general";

export interface SocialLink {
  label: string;
  url: string;
}

export interface ExtraContact {
  label: string;
  value: string;
  url?: string;
}

export interface Profile {
  id: string;
  user_id?: string;
  username: string | null;
  display_name: string;
  headline: string;
  bio: string;
  avatar_url: string | null;
  avatar_public_id?: string | null;
  cv_url?: string | null;
  cv_public_id?: string | null;
  cv_filename?: string;
  location: string;
  profession: ProfessionId | string;
  availability: AvailabilityStatus;
  contact_email: string;
  contact_form_enabled: boolean;
  extra_contacts: ExtraContact[];
  show_views: boolean;
  links: SocialLink[];
  theme: ThemeId | string;
  accent: string;
  font: FontPairingId | string;
  mode: ThemeMode;
  public_mcp_enabled: boolean;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface SectionConfig {
  layout?: WorkGridLayout;
  title?: string;
  subtitle?: string;
}

export interface Section {
  id: string;
  profile_id: string;
  type: SectionType;
  position: number;
  visible: boolean;
  config: SectionConfig;
  created_at: string;
}

export interface CaseStudy {
  enabled?: boolean;
  problem?: string;
  process?: string;
  solution?: string;
  result?: string;
}

export interface ProjectMedia {
  id: string;
  project_id: string;
  type: MediaType;
  url: string;
  public_id?: string | null;
  width?: number | null;
  height?: number | null;
  position: number;
  alt_text: string;
  caption: string;
  created_at: string;
}

export interface Project {
  id: string;
  profile_id: string;
  slug: string;
  title: string;
  description: string;
  role: string;
  client: string | null;
  year: string;
  tags: string[];
  cover_url: string | null;
  cover_public_id?: string | null;
  cover_alt: string;
  outcome: string;
  external_url: string | null;
  status: ProjectStatus;
  featured: boolean;
  position: number;
  visibility: ProjectVisibility;
  case_study: CaseStudy;
  created_at: string;
  updated_at: string;
  media?: ProjectMedia[];
}

export interface Skill {
  id: string;
  profile_id: string;
  name: string;
  level: SkillLevel;
  category: string;
  position: number;
  created_at: string;
}

export interface Experience {
  id: string;
  profile_id: string;
  role: string;
  company: string;
  location: string;
  start_date: string;
  end_date: string | null;
  current: boolean;
  description: string;
  position: number;
  created_at: string;
}

export interface Service {
  id: string;
  profile_id: string;
  title: string;
  description: string;
  starting_price: string;
  delivery_time: string;
  position: number;
  created_at: string;
}

export interface Testimonial {
  id: string;
  profile_id: string;
  author_name: string;
  author_role: string;
  company: string;
  quote: string;
  avatar_url: string | null;
  position: number;
  created_at: string;
}

export interface Message {
  id: string;
  profile_id: string;
  sender_name: string;
  sender_email: string;
  body: string;
  read: boolean;
  created_at: string;
}

export interface PageView {
  id: string;
  profile_id: string;
  project_id: string | null;
  visitor_hash: string;
  referrer: string;
  country: string;
  created_at: string;
}

export interface ApiToken {
  id: string;
  profile_id: string;
  name: string;
  token_prefix: string;
  last_used_at: string | null;
  revoked: boolean;
  created_at: string;
}

export interface ActivityLogEntry {
  id: string;
  profile_id: string;
  source: ActivitySource;
  action: string;
  meta: Record<string, unknown>;
  created_at: string;
}

export interface PortfolioBundle {
  profile: Profile;
  sections: Section[];
  projects: Project[];
  skills: Skill[];
  experiences: Experience[];
  services: Service[];
  testimonials: Testimonial[];
  totalViews?: number;
}

export interface AnalyticsSummary {
  totalViews: number;
  uniqueVisitors: number;
  viewsLast7Days: number;
  viewsLast30Days: number;
  dailySeries: Array<{ date: string; views: number }>;
  topProjects: Array<{ projectId: string; title: string; slug: string; views: number }>;
  topReferrers: Array<{ referrer: string; views: number }>;
  topCountries: Array<{ country: string; views: number }>;
}
