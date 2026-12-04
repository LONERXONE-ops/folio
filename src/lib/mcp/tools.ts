import type { SupabaseClient } from "@supabase/supabase-js";
import {
  addExperience,
  addProjectMedia,
  addSkill,
  addTestimonial,
  createProject,
  deleteProject,
  getAnalyticsSummary,
  getPortfolioBundleByProfileId,
  listMessages,
  removeSkill,
  reorderProjects,
  reorderSections,
  setSectionVisibility,
  updateExperience,
  updateProfile,
  updateProject,
} from "@/lib/services/portfolio";
import { logActivity } from "@/lib/services/activity";
import type {
  AvailabilityStatus,
  FontPairingId,
  MediaType,
  SectionType,
  SkillLevel,
  ThemeId,
  ThemeMode,
} from "@/types/folio";

export interface McpToolDef {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export const MCP_TOOLS: McpToolDef[] = [
  {
    name: "get_portfolio",
    description:
      "Return the freelancer's full portfolio state (profile, sections, projects, skills, experiences, services, testimonials).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "add_project",
    description: "Create a new portfolio project (draft or published).",
    inputSchema: {
      type: "object",
      required: ["title"],
      properties: {
        title: { type: "string" },
        slug: { type: "string" },
        description: { type: "string" },
        role: { type: "string" },
        client: { type: "string" },
        year: { type: "string" },
        tags: { type: "array", items: { type: "string" } },
        cover_url: { type: "string" },
        outcome: { type: "string" },
        external_url: { type: "string" },
        status: { type: "string", enum: ["draft", "published"] },
        featured: { type: "boolean" },
        visibility: { type: "string", enum: ["public", "unlisted", "password"] },
      },
    },
  },
  {
    name: "update_project",
    description: "Update fields on an existing project owned by the freelancer.",
    inputSchema: {
      type: "object",
      required: ["project_id"],
      properties: {
        project_id: { type: "string" },
        title: { type: "string" },
        description: { type: "string" },
        role: { type: "string" },
        client: { type: "string" },
        year: { type: "string" },
        tags: { type: "array", items: { type: "string" } },
        cover_url: { type: "string" },
        outcome: { type: "string" },
        external_url: { type: "string" },
        featured: { type: "boolean" },
        visibility: { type: "string", enum: ["public", "unlisted", "password"] },
      },
    },
  },
  {
    name: "delete_project",
    description:
      "Permanently delete a project. Destructive action: requires confirm=true.",
    inputSchema: {
      type: "object",
      required: ["project_id", "confirm"],
      properties: {
        project_id: { type: "string" },
        confirm: { type: "boolean" },
      },
    },
  },
  {
    name: "reorder_projects",
    description: "Reorder projects by providing their IDs in desired display order.",
    inputSchema: {
      type: "object",
      required: ["project_ids"],
      properties: {
        project_ids: { type: "array", items: { type: "string" } },
      },
    },
  },
  {
    name: "publish_project",
    description: "Publish a draft project so it appears on the live portfolio.",
    inputSchema: {
      type: "object",
      required: ["project_id"],
      properties: { project_id: { type: "string" } },
    },
  },
  {
    name: "unpublish_project",
    description:
      "Move a published project back to draft. Destructive visibility change: requires confirm=true.",
    inputSchema: {
      type: "object",
      required: ["project_id", "confirm"],
      properties: {
        project_id: { type: "string" },
        confirm: { type: "boolean" },
      },
    },
  },
  {
    name: "upload_media_from_url",
    description:
      "Fetch an image or PDF from a public HTTPS URL, store it in Folio Storage, and optionally attach it to a project.",
    inputSchema: {
      type: "object",
      required: ["url"],
      properties: {
        url: { type: "string" },
        project_id: { type: "string" },
        as_cover: { type: "boolean" },
        alt_text: { type: "string" },
        caption: { type: "string" },
      },
    },
  },
  {
    name: "update_profile",
    description:
      "Update the freelancer's bio, headline, availability, location, display_name, contact_email, contact_form_enabled, or show_views.",
    inputSchema: {
      type: "object",
      properties: {
        display_name: { type: "string" },
        headline: { type: "string" },
        bio: { type: "string" },
        location: { type: "string" },
        availability: { type: "string", enum: ["open", "busy"] },
        contact_email: { type: "string" },
        contact_form_enabled: { type: "boolean" },
        show_views: { type: "boolean" },
      },
    },
  },
  {
    name: "add_skill",
    description: "Add a skill to the freelancer's profile.",
    inputSchema: {
      type: "object",
      required: ["name"],
      properties: {
        name: { type: "string" },
        level: {
          type: "string",
          enum: ["beginner", "intermediate", "proficient", "expert"],
        },
        category: { type: "string" },
      },
    },
  },
  {
    name: "remove_skill",
    description: "Remove a skill by ID.",
    inputSchema: {
      type: "object",
      required: ["skill_id"],
      properties: { skill_id: { type: "string" } },
    },
  },
  {
    name: "add_experience",
    description: "Add a role to the freelancer's experience timeline.",
    inputSchema: {
      type: "object",
      required: ["role", "company", "start_date"],
      properties: {
        role: { type: "string" },
        company: { type: "string" },
        location: { type: "string" },
        start_date: { type: "string" },
        end_date: { type: "string" },
        current: { type: "boolean" },
        description: { type: "string" },
      },
    },
  },
  {
    name: "update_experience",
    description: "Update an existing experience entry by ID.",
    inputSchema: {
      type: "object",
      required: ["experience_id"],
      properties: {
        experience_id: { type: "string" },
        role: { type: "string" },
        company: { type: "string" },
        location: { type: "string" },
        start_date: { type: "string" },
        end_date: { type: "string" },
        current: { type: "boolean" },
        description: { type: "string" },
      },
    },
  },
  {
    name: "add_testimonial",
    description: "Add a client testimonial to the portfolio.",
    inputSchema: {
      type: "object",
      required: ["author_name", "quote"],
      properties: {
        author_name: { type: "string" },
        author_role: { type: "string" },
        company: { type: "string" },
        quote: { type: "string" },
      },
    },
  },
  {
    name: "set_section_visibility",
    description: "Show or hide a portfolio section.",
    inputSchema: {
      type: "object",
      required: ["section_type", "visible"],
      properties: {
        section_type: {
          type: "string",
          enum: [
            "hero",
            "about",
            "work_grid",
            "featured_project",
            "skills",
            "experience",
            "services",
            "testimonials",
            "contact",
          ],
        },
        visible: { type: "boolean" },
      },
    },
  },
  {
    name: "reorder_sections",
    description: "Reorder portfolio sections by passing the ordered array of section types.",
    inputSchema: {
      type: "object",
      required: ["section_types"],
      properties: {
        section_types: { type: "array", items: { type: "string" } },
      },
    },
  },
  {
    name: "set_theme",
    description: "Update portfolio Studio Block accent hex color, font pairing, or light/dark mode.",
    inputSchema: {
      type: "object",
      properties: {
        accent: { type: "string" },
        font: {
          type: "string",
          enum: ["bricolage-inter", "space-inter", "serif-sans", "mono-sans"],
        },
        mode: { type: "string", enum: ["light", "dark"] },
      },
    },
  },
  {
    name: "get_analytics",
    description: "Read-only: return 30-day portfolio views, unique visitors, top projects, referrers, and countries.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "list_messages",
    description: "Read-only: list buyer contact messages in the freelancer's inbox.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
];

export async function executeMcpTool(
  supabase: SupabaseClient,
  profileId: string,
  name: string,
  args: Record<string, unknown>
): Promise<{ ok: boolean; data?: unknown; error?: string }> {
  switch (name) {
    case "get_portfolio": {
      const bundle = await getPortfolioBundleByProfileId(supabase, profileId);
      await logActivity(supabase, profileId, "mcp", "mcp.get_portfolio");
      return { ok: true, data: bundle };
    }

    case "add_project": {
      const title = String(args.title ?? "").trim();
      if (!title) return { ok: false, error: "title is required" };
      const res = await createProject(
        supabase,
        profileId,
        {
          title,
          slug: args.slug ? String(args.slug) : undefined,
          description: args.description ? String(args.description) : "",
          role: args.role ? String(args.role) : "",
          client: args.client ? String(args.client) : null,
          year: args.year ? String(args.year) : undefined,
          tags: Array.isArray(args.tags) ? args.tags.map(String) : [],
          cover_url: args.cover_url ? String(args.cover_url) : null,
          outcome: args.outcome ? String(args.outcome) : "",
          external_url: args.external_url ? String(args.external_url) : null,
          status: args.status === "published" ? "published" : "draft",
          featured: Boolean(args.featured),
          visibility:
            args.visibility === "unlisted" || args.visibility === "password"
              ? args.visibility
              : "public",
        },
        "mcp"
      );
      return res.error
        ? { ok: false, error: res.error }
        : { ok: true, data: res.project };
    }

    case "update_project": {
      const projectId = String(args.project_id ?? "");
      if (!projectId) return { ok: false, error: "project_id is required" };
      const res = await updateProject(
        supabase,
        profileId,
        projectId,
        {
          title: args.title !== undefined ? String(args.title) : undefined,
          description:
            args.description !== undefined ? String(args.description) : undefined,
          role: args.role !== undefined ? String(args.role) : undefined,
          client: args.client !== undefined ? String(args.client) : undefined,
          year: args.year !== undefined ? String(args.year) : undefined,
          tags: Array.isArray(args.tags) ? args.tags.map(String) : undefined,
          cover_url:
            args.cover_url !== undefined ? String(args.cover_url) : undefined,
          outcome: args.outcome !== undefined ? String(args.outcome) : undefined,
          external_url:
            args.external_url !== undefined ? String(args.external_url) : undefined,
          featured:
            args.featured !== undefined ? Boolean(args.featured) : undefined,
        },
        "mcp"
      );
      return res.error
        ? { ok: false, error: res.error }
        : { ok: true, data: res.project };
    }

    case "delete_project": {
      if (args.confirm !== true) {
        return {
          ok: false,
          error:
            "Confirmation required: pass confirm=true to permanently delete this project.",
        };
      }
      const projectId = String(args.project_id ?? "");
      if (!projectId) return { ok: false, error: "project_id is required" };
      const res = await deleteProject(supabase, profileId, projectId, "mcp");
      return res.success
        ? { ok: true, data: { deleted: true, project_id: projectId } }
        : { ok: false, error: res.error ?? "Delete failed" };
    }

    case "reorder_projects": {
      const ids = Array.isArray(args.project_ids)
        ? args.project_ids.map(String)
        : [];
      if (ids.length === 0)
        return { ok: false, error: "project_ids array is required" };
      await reorderProjects(supabase, profileId, ids, "mcp");
      return { ok: true, data: { reordered: ids.length } };
    }

    case "publish_project": {
      const projectId = String(args.project_id ?? "");
      if (!projectId) return { ok: false, error: "project_id is required" };
      const res = await updateProject(
        supabase,
        profileId,
        projectId,
        { status: "published" },
        "mcp"
      );
      return res.error
        ? { ok: false, error: res.error }
        : { ok: true, data: res.project };
    }

    case "unpublish_project": {
      if (args.confirm !== true) {
        return {
          ok: false,
          error:
            "Confirmation required: pass confirm=true to unpublish this project.",
        };
      }
      const projectId = String(args.project_id ?? "");
      if (!projectId) return { ok: false, error: "project_id is required" };
      const res = await updateProject(
        supabase,
        profileId,
        projectId,
        { status: "draft" },
        "mcp"
      );
      return res.error
        ? { ok: false, error: res.error }
        : { ok: true, data: res.project };
    }

    case "upload_media_from_url": {
      const sourceUrl = String(args.url ?? "").trim();
      if (!sourceUrl.startsWith("https://")) {
        return { ok: false, error: "Only public https:// URLs are allowed." };
      }

      const fetched = await fetch(sourceUrl);
      if (!fetched.ok) {
        return { ok: false, error: `Could not fetch URL (${fetched.status})` };
      }

      const contentType = fetched.headers.get("content-type")?.split(";")[0] ?? "";
      const allowed = new Set([
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/avif",
        "application/pdf",
      ]);
      if (!allowed.has(contentType)) {
        return {
          ok: false,
          error: `Unsupported content type: ${contentType || "unknown"}`,
        };
      }

      const buffer = await fetched.arrayBuffer();
      if (buffer.byteLength > 5 * 1024 * 1024) {
        return { ok: false, error: "Remote file exceeds 5 MB limit." };
      }

      const ext =
        contentType === "application/pdf"
          ? "pdf"
          : contentType.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
      const path = `${profileId}/mcp/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("portfolio-media")
        .upload(path, buffer, { contentType, upsert: false });

      if (uploadError) {
        return { ok: false, error: uploadError.message };
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("portfolio-media").getPublicUrl(path);

      const projectId = args.project_id ? String(args.project_id) : null;
      if (projectId) {
        if (args.as_cover === true && contentType !== "application/pdf") {
          await updateProject(
            supabase,
            profileId,
            projectId,
            {
              cover_url: publicUrl,
              cover_alt: args.alt_text ? String(args.alt_text) : undefined,
            },
            "mcp"
          );
        } else {
          const mediaType: MediaType =
            contentType === "application/pdf" ? "pdf" : "image";
          await addProjectMedia(
            supabase,
            profileId,
            projectId,
            {
              type: mediaType,
              url: publicUrl,
              alt_text: args.alt_text ? String(args.alt_text) : "",
              caption: args.caption ? String(args.caption) : "",
            },
            "mcp"
          );
        }
      }

      await logActivity(supabase, profileId, "mcp", "media.uploaded_from_url", {
        url: publicUrl,
        projectId,
      });

      return { ok: true, data: { url: publicUrl, path } };
    }

    case "update_profile": {
      const patch: Record<string, unknown> = {};
      if (args.display_name !== undefined)
        patch.display_name = String(args.display_name);
      if (args.headline !== undefined) patch.headline = String(args.headline);
      if (args.bio !== undefined) patch.bio = String(args.bio);
      if (args.location !== undefined) patch.location = String(args.location);
      if (args.contact_email !== undefined)
        patch.contact_email = String(args.contact_email);
      if (args.contact_form_enabled !== undefined)
        patch.contact_form_enabled = Boolean(args.contact_form_enabled);
      if (args.show_views !== undefined)
        patch.show_views = Boolean(args.show_views);
      if (args.availability === "open" || args.availability === "busy") {
        patch.availability = args.availability as AvailabilityStatus;
      }

      const res = await updateProfile(supabase, profileId, patch, "mcp");
      return res.error
        ? { ok: false, error: res.error }
        : { ok: true, data: res.profile };
    }

    case "add_skill": {
      const skillName = String(args.name ?? "").trim();
      if (!skillName) return { ok: false, error: "name is required" };
      const res = await addSkill(
        supabase,
        profileId,
        {
          name: skillName,
          level: (args.level as SkillLevel | undefined) ?? "proficient",
          category: args.category ? String(args.category) : "General",
        },
        "mcp"
      );
      return res.error
        ? { ok: false, error: res.error }
        : { ok: true, data: res.skill };
    }

    case "remove_skill": {
      const skillId = String(args.skill_id ?? "");
      if (!skillId) return { ok: false, error: "skill_id is required" };
      const res = await removeSkill(supabase, profileId, skillId, "mcp");
      return res.success
        ? { ok: true, data: { removed: true } }
        : { ok: false, error: res.error ?? "Failed to remove skill" };
    }

    case "add_experience": {
      const role = String(args.role ?? "").trim();
      const company = String(args.company ?? "").trim();
      const startDate = String(args.start_date ?? "").trim();
      if (!role || !company || !startDate) {
        return {
          ok: false,
          error: "role, company, and start_date are required",
        };
      }
      const res = await addExperience(
        supabase,
        profileId,
        {
          role,
          company,
          location: args.location ? String(args.location) : "",
          start_date: startDate,
          end_date: args.end_date ? String(args.end_date) : null,
          current: Boolean(args.current),
          description: args.description ? String(args.description) : "",
        },
        "mcp"
      );
      return res.error
        ? { ok: false, error: res.error }
        : { ok: true, data: res.experience };
    }

    case "update_experience": {
      const expId = String(args.experience_id ?? "");
      if (!expId) return { ok: false, error: "experience_id is required" };
      const patch: Record<string, unknown> = {};
      if (args.role !== undefined) patch.role = String(args.role);
      if (args.company !== undefined) patch.company = String(args.company);
      if (args.location !== undefined) patch.location = String(args.location);
      if (args.start_date !== undefined) patch.start_date = String(args.start_date);
      if (args.end_date !== undefined) patch.end_date = String(args.end_date);
      if (args.current !== undefined) patch.current = Boolean(args.current);
      if (args.description !== undefined)
        patch.description = String(args.description);
      const res = await updateExperience(supabase, profileId, expId, patch, "mcp");
      return res.error
        ? { ok: false, error: res.error }
        : { ok: true, data: res.experience };
    }

    case "add_testimonial": {
      const author = String(args.author_name ?? "").trim();
      const quote = String(args.quote ?? "").trim();
      if (!author || !quote) {
        return { ok: false, error: "author_name and quote are required" };
      }
      const res = await addTestimonial(
        supabase,
        profileId,
        {
          author_name: author,
          author_role: args.author_role ? String(args.author_role) : "",
          company: args.company ? String(args.company) : "",
          quote,
        },
        "mcp"
      );
      return res.error
        ? { ok: false, error: res.error }
        : { ok: true, data: res.testimonial };
    }

    case "set_section_visibility": {
      const sectionType = String(args.section_type ?? "") as SectionType;
      const visible = Boolean(args.visible);
      const res = await setSectionVisibility(
        supabase,
        profileId,
        sectionType,
        visible,
        "mcp"
      );
      return res.error
        ? { ok: false, error: res.error }
        : { ok: true, data: res.section };
    }

    case "reorder_sections": {
      const types = Array.isArray(args.section_types)
        ? (args.section_types.map(String) as SectionType[])
        : [];
      if (types.length === 0)
        return { ok: false, error: "section_types array is required" };
      await reorderSections(supabase, profileId, types, "mcp");
      return { ok: true, data: { order: types } };
    }

    case "set_theme": {
      const patch: {
        theme: ThemeId;
        accent?: string;
        font?: FontPairingId;
        mode?: ThemeMode;
      } = { theme: "studio" };
      if (args.accent) patch.accent = String(args.accent);
      if (args.font) patch.font = String(args.font) as FontPairingId;
      if (args.mode === "light" || args.mode === "dark") patch.mode = args.mode;
      const res = await updateProfile(supabase, profileId, patch, "mcp");
      return res.error
        ? { ok: false, error: res.error }
        : { ok: true, data: res.profile };
    }

    case "get_analytics": {
      const summary = await getAnalyticsSummary(supabase, profileId);
      await logActivity(supabase, profileId, "mcp", "mcp.get_analytics");
      return { ok: true, data: summary };
    }

    case "list_messages": {
      const messages = await listMessages(supabase, profileId);
      await logActivity(supabase, profileId, "mcp", "mcp.list_messages", {
        count: messages.length,
      });
      return { ok: true, data: messages };
    }

    default:
      return { ok: false, error: `Unknown tool: ${name}` };
  }
}
