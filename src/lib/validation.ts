import { z } from "zod";
import { RESERVED_USERNAMES } from "@/lib/constants";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be at most 30 characters")
  .regex(
    /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/,
    "Use lowercase letters, numbers, and hyphens only (no leading or trailing hyphens)"
  )
  .refine((val) => !val.includes("--"), "Username cannot contain consecutive hyphens")
  .refine((val) => !RESERVED_USERNAMES.has(val), "That username is reserved");

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Accent must be a valid hex color like #FF5A36");

export const socialLinkSchema = z.object({
  label: z.string().trim().min(1).max(40),
  url: z
    .string()
    .trim()
    .url("Must be a valid URL starting with https://")
    .refine((val) => val.startsWith("https://") || val.startsWith("http://"), {
      message: "URL must start with http:// or https://",
    }),
});

export const extraContactSchema = z.object({
  label: z.string().trim().min(1, "Contact label is required").max(40),
  value: z.string().trim().min(1, "Contact handle or detail is required").max(160),
  url: z
    .string()
    .trim()
    .url("Must be a valid URL starting with https:// or mailto:")
    .optional()
    .or(z.literal("")),
});

export const onboardingSchema = z.object({
  username: usernameSchema,
  display_name: z.string().trim().min(1, "Name is required").max(80),
  profession: z.enum([
    "designer",
    "developer",
    "writer",
    "photographer",
    "video-editor",
    "general",
  ]),
  mode: z.enum(["light", "dark"]).default("light"),
});

export const profileUpdateSchema = z.object({
  display_name: z.string().trim().min(1).max(80).optional(),
  headline: z.string().trim().max(160).optional(),
  bio: z.string().trim().max(2000).optional(),
  avatar_url: z.string().trim().url().nullable().optional(),
  avatar_public_id: z.string().trim().max(300).nullable().optional(),
  cv_url: z.string().trim().url().nullable().optional(),
  cv_public_id: z.string().trim().max(300).nullable().optional(),
  cv_filename: z.string().trim().max(180).optional(),
  location: z.string().trim().max(100).optional(),
  profession: z.string().trim().max(40).optional(),
  availability: z.enum(["open", "busy"]).optional(),
  contact_email: z.string().trim().email("Enter a valid contact email").or(z.literal("")).optional(),
  contact_form_enabled: z.boolean().optional(),
  extra_contacts: z.array(extraContactSchema).max(8).optional(),
  show_views: z.boolean().optional(),
  links: z.array(socialLinkSchema).max(12).optional(),
  accent: hexColorSchema.optional(),
  font: z
    .enum(["bricolage-inter", "space-inter", "serif-sans", "mono-sans"])
    .optional(),
  mode: z.enum(["light", "dark"]).optional(),
  public_mcp_enabled: z.boolean().optional(),
});

export const projectInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase letters, numbers, and hyphens")
    .max(80)
    .optional(),
  description: z.string().trim().max(4000).default(""),
  role: z.string().trim().max(100).default(""),
  client: z.string().trim().max(100).nullable().optional(),
  year: z.string().trim().max(20).default(""),
  tags: z.array(z.string().trim().min(1).max(32)).max(12).default([]),
  cover_url: z.string().trim().url().nullable().optional(),
  cover_public_id: z.string().trim().max(300).nullable().optional(),
  cover_alt: z.string().trim().max(200).default(""),
  outcome: z.string().trim().max(500).default(""),
  external_url: z.string().trim().url().nullable().optional(),
  status: z.enum(["draft", "published"]).default("draft"),
  featured: z.boolean().default(false),
  visibility: z.enum(["public", "unlisted", "password"]).default("public"),
  password: z.string().min(4).max(100).optional(),
  case_study: z
    .object({
      enabled: z.boolean().optional(),
      problem: z.string().max(3000).optional(),
      process: z.string().max(3000).optional(),
      solution: z.string().max(3000).optional(),
      result: z.string().max(3000).optional(),
    })
    .default({}),
});

export const contactMessageSchema = z.object({
  username: usernameSchema,
  sender_name: z.string().trim().min(2, "Please enter your name").max(100),
  sender_email: z.string().trim().email("Please enter a valid email").max(160),
  body: z
    .string()
    .trim()
    .min(10, "Please share a few details about your project")
    .max(3000),
  website: z.string().max(200).optional(), // Honeypot field — must stay empty
});

export const mediaKindSchema = z.enum([
  "image",
  "video",
  "audio",
  "pdf",
  "model3d",
  "lottie",
  "embed",
  "code",
  "link",
  "file",
]);

export const mediaProviderSchema = z.enum([
  "youtube",
  "vimeo",
  "loom",
  "spotify",
  "soundcloud",
  "figma",
  "codepen",
  "behance",
  "googleslides",
  "cloudinary",
  "other",
]);

export const projectMediaInputSchema = z
  .object({
    kind: mediaKindSchema.optional(),
    type: mediaKindSchema.optional(),
    provider: mediaProviderSchema.optional(),
    url: z
      .string()
      .trim()
      .max(2000)
      .refine(
        (val) =>
          val === "" ||
          val.startsWith("https://") ||
          val.startsWith("http://") ||
          val.startsWith("/"),
        "Media URL must start with https://, http://, or /"
      )
      .refine((val) => !val.includes("<") && !val.includes(">"), "Raw HTML is not allowed in media URLs"),
    public_id: z.string().trim().max(300).nullable().optional(),
    embed_id: z.string().trim().max(240).nullable().optional(),
    poster_url: z
      .string()
      .trim()
      .max(2000)
      .refine(
        (val) => val.startsWith("https://") || val.startsWith("/"),
        "Poster URL must start with https:// or /"
      )
      .nullable()
      .optional()
      .or(z.literal("")),
    poster_public_id: z.string().trim().max(300).nullable().optional(),
    duration_seconds: z.number().int().min(0).max(86400).nullable().optional(),
    width: z.number().int().positive().max(20000).nullable().optional(),
    height: z.number().int().positive().max(20000).nullable().optional(),
    size_bytes: z
      .number()
      .int()
      .min(0)
      .max(50 * 1024 * 1024, "File exceeds 50 MB upload limit")
      .nullable()
      .optional(),
    mime_type: z.string().trim().max(120).nullable().optional(),
    alt_text: z.string().trim().max(300).optional(),
    caption: z.string().trim().max(500).optional(),
    transcript: z.string().trim().max(8000).optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  })
  .refine(
    (data) => {
      const kind = data.kind ?? data.type ?? "image";
      if (kind === "code") return true;
      return data.url.length > 0;
    },
    { message: "Media URL is required", path: ["url"] }
  )
  .refine(
    (data) => {
      const kind = data.kind ?? data.type ?? "image";
      if (kind === "image") {
        return Boolean(data.alt_text && data.alt_text.trim().length > 0);
      }
      return true;
    },
    { message: "Alt text is required for images", path: ["alt_text"] }
  );

export const projectMediaUpdateSchema = z.object({
  alt_text: z.string().trim().max(300).optional(),
  caption: z.string().trim().max(500).optional(),
  transcript: z.string().trim().max(8000).optional(),
  poster_url: z
    .string()
    .trim()
    .max(2000)
    .refine(
      (val) => val.startsWith("https://") || val.startsWith("/"),
      "Poster URL must start with https:// or /"
    )
    .nullable()
    .optional()
    .or(z.literal("")),
  poster_public_id: z.string().trim().max(300).nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return base || `project-${Date.now().toString(36)}`;
}
