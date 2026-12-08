import type { ColumnType, Generated } from "kysely";
import type {
  ActivitySource,
  AvailabilityStatus,
  CaseStudy,
  ExtraContact,
  MediaKind,
  MediaProvider,
  MediaType,
  ProjectMediaMetadata,
  ProjectStatus,
  ProjectVisibility,
  SectionConfig,
  SectionType,
  SkillLevel,
  SocialLink,
  ThemeMode,
} from "@/types/folio";

type Timestamp = ColumnType<Date | string, Date | string | undefined, Date | string>;

export interface UserTable {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface SessionTable {
  id: string;
  expiresAt: Timestamp;
  token: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  ipAddress: string | null;
  userAgent: string | null;
  userId: string;
}

export interface AccountTable {
  id: string;
  accountId: string;
  providerId: string;
  userId: string;
  accessToken: string | null;
  refreshToken: string | null;
  idToken: string | null;
  accessTokenExpiresAt: Timestamp | null;
  refreshTokenExpiresAt: Timestamp | null;
  scope: string | null;
  password: string | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface VerificationTable {
  id: string;
  identifier: string;
  value: string;
  expiresAt: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ProfilesTable {
  id: Generated<string>;
  user_id: string;
  username: string | null;
  display_name: Generated<string>;
  headline: Generated<string>;
  bio: Generated<string>;
  avatar_url: string | null;
  avatar_public_id: string | null;
  cv_url: string | null;
  cv_public_id: string | null;
  cv_filename: Generated<string>;
  location: Generated<string>;
  profession: Generated<string>;
  availability: Generated<AvailabilityStatus>;
  contact_email: Generated<string>;
  contact_form_enabled: Generated<boolean>;
  extra_contacts: ColumnType<ExtraContact[], string | ExtraContact[] | undefined, string | ExtraContact[]>;
  show_views: Generated<boolean>;
  links: ColumnType<SocialLink[], string | SocialLink[] | undefined, string | SocialLink[]>;
  theme: Generated<string>;
  accent: Generated<string>;
  font: Generated<string>;
  mode: Generated<ThemeMode>;
  design?: ColumnType<
    Record<string, unknown> | null,
    string | Record<string, unknown> | null | undefined,
    string | Record<string, unknown> | null
  >;
  plan?: Generated<"free" | "pro">;
  custom_domain?: string | null;
  custom_domain_verified?: Generated<boolean>;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
  public_mcp_enabled: Generated<boolean>;
  onboarding_completed: Generated<boolean>;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface SectionsTable {
  id: Generated<string>;
  profile_id: string;
  type: SectionType;
  position: Generated<number>;
  visible: Generated<boolean>;
  config: ColumnType<SectionConfig, string | SectionConfig | undefined, string | SectionConfig>;
  created_at: Timestamp;
}

export interface ProjectsTable {
  id: Generated<string>;
  profile_id: string;
  slug: string;
  title: string;
  description: Generated<string>;
  role: Generated<string>;
  client: string | null;
  year: Generated<string>;
  tags: Generated<string[]>;
  cover_url: string | null;
  cover_public_id: string | null;
  cover_alt: Generated<string>;
  outcome: Generated<string>;
  external_url: string | null;
  status: Generated<ProjectStatus>;
  featured: Generated<boolean>;
  position: Generated<number>;
  visibility: Generated<ProjectVisibility>;
  password_hash: string | null;
  case_study: ColumnType<CaseStudy, string | CaseStudy | undefined, string | CaseStudy>;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface ProjectMediaTable {
  id: Generated<string>;
  project_id: string;
  kind: Generated<MediaKind>;
  type: MediaType;
  provider: Generated<MediaProvider>;
  url: string;
  public_id: string | null;
  embed_id: string | null;
  poster_url: string | null;
  poster_public_id: string | null;
  duration_seconds: number | null;
  width: number | null;
  height: number | null;
  size_bytes: number | null;
  mime_type: string | null;
  position: Generated<number>;
  alt_text: Generated<string>;
  caption: Generated<string>;
  transcript: Generated<string>;
  metadata: ColumnType<
    ProjectMediaMetadata,
    string | ProjectMediaMetadata | undefined,
    string | ProjectMediaMetadata
  >;
  created_at: Timestamp;
}

export interface SkillsTable {
  id: Generated<string>;
  profile_id: string;
  name: string;
  level: Generated<SkillLevel>;
  category: Generated<string>;
  position: Generated<number>;
  created_at: Timestamp;
}

export interface ExperiencesTable {
  id: Generated<string>;
  profile_id: string;
  role: string;
  company: string;
  location: Generated<string>;
  start_date: string;
  end_date: string | null;
  current: Generated<boolean>;
  description: Generated<string>;
  position: Generated<number>;
  created_at: Timestamp;
}

export interface ServicesTable {
  id: Generated<string>;
  profile_id: string;
  title: string;
  description: Generated<string>;
  starting_price: Generated<string>;
  delivery_time: Generated<string>;
  position: Generated<number>;
  created_at: Timestamp;
}

export interface TestimonialsTable {
  id: Generated<string>;
  profile_id: string;
  author_name: string;
  author_role: Generated<string>;
  company: Generated<string>;
  quote: string;
  avatar_url: string | null;
  position: Generated<number>;
  created_at: Timestamp;
}

export interface MessagesTable {
  id: Generated<string>;
  profile_id: string;
  sender_name: string;
  sender_email: string;
  body: string;
  read: Generated<boolean>;
  created_at: Timestamp;
}

export interface PageViewsTable {
  id: Generated<string>;
  profile_id: string;
  project_id: string | null;
  visitor_hash: Generated<string>;
  referrer: Generated<string>;
  country: Generated<string>;
  created_at: Timestamp;
}

export interface ApiTokensTable {
  id: Generated<string>;
  profile_id: string;
  name: string;
  token_prefix: string;
  token_hash: string;
  last_used_at: ColumnType<Date | string | null, Date | string | null | undefined, Date | string | null>;
  revoked: Generated<boolean>;
  created_at: Timestamp;
}

export interface ActivityLogTable {
  id: Generated<string>;
  profile_id: string;
  source: ActivitySource;
  action: string;
  meta: ColumnType<Record<string, unknown>, string | Record<string, unknown> | undefined, string | Record<string, unknown>>;
  created_at: Timestamp;
}

export interface Database {
  user: UserTable;
  session: SessionTable;
  account: AccountTable;
  verification: VerificationTable;
  profiles: ProfilesTable;
  sections: SectionsTable;
  projects: ProjectsTable;
  project_media: ProjectMediaTable;
  skills: SkillsTable;
  experiences: ExperiencesTable;
  services: ServicesTable;
  testimonials: TestimonialsTable;
  messages: MessagesTable;
  page_views: PageViewsTable;
  api_tokens: ApiTokensTable;
  activity_log: ActivityLogTable;
}
