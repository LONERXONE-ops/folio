import type { Kysely } from "kysely";
import type { Database } from "@/lib/db/types";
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
import { uploadBufferToCloudinary } from "@/lib/cloudinary";
import type {
  AvailabilityStatus,
  FontPairingId,
  MediaType,
  SectionType,
  SkillLevel,
  ThemeId,
  ThemeMode,
} from "@/types/folio";

export { MCP_TOOLS, type McpToolDef } from "./tool-defs";

export async function executeMcpTool(
  db: Kysely<Database>,
  profileId: string,
  name: string,
  args: Record<string, unknown>
): Promise<{ ok: boolean; data?: unknown; error?: string }> {
  switch (name) {
    case "get_portfolio": {
      const bundle = await getPortfolioBundleByProfileId(db, profileId);
      await logActivity(db, profileId, "mcp", "mcp.get_portfolio");
      return { ok: true, data: bundle };
    }

    case "add_project": {
      const title = String(args.title ?? "").trim();
      if (!title) return { ok: false, error: "title is required" };
      const res = await createProject(
        db,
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
        db,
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
      const res = await deleteProject(db, profileId, projectId, "mcp");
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
      await reorderProjects(db, profileId, ids, "mcp");
      return { ok: true, data: { reordered: ids.length } };
    }

    case "publish_project": {
      const projectId = String(args.project_id ?? "");
      if (!projectId) return { ok: false, error: "project_id is required" };
      const res = await updateProject(
        db,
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
        db,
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

      let uploaded: {
        url: string;
        public_id: string;
        width: number | null;
        height: number | null;
      };
      try {
        uploaded = await uploadBufferToCloudinary({
          profileId,
          folder: args.as_cover === true ? "covers" : "mcp",
          buffer,
          contentType,
        });
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Cloudinary upload failed.",
        };
      }

      const projectId = args.project_id ? String(args.project_id) : null;
      if (projectId) {
        if (args.as_cover === true && contentType !== "application/pdf") {
          const updateRes = await updateProject(
            db,
            profileId,
            projectId,
            {
              cover_url: uploaded.url,
              cover_public_id: uploaded.public_id,
              cover_alt: args.alt_text ? String(args.alt_text) : undefined,
            },
            "mcp"
          );
          if (updateRes.error) return { ok: false, error: updateRes.error };
        } else {
          const mediaType: MediaType =
            contentType === "application/pdf" ? "pdf" : "image";
          const mediaRes = await addProjectMedia(
            db,
            profileId,
            projectId,
            {
              type: mediaType,
              url: uploaded.url,
              public_id: uploaded.public_id,
              width: uploaded.width,
              height: uploaded.height,
              alt_text: args.alt_text ? String(args.alt_text) : "",
              caption: args.caption ? String(args.caption) : "",
            },
            "mcp"
          );
          if (mediaRes.error) return { ok: false, error: mediaRes.error };
        }
      }

      await logActivity(db, profileId, "mcp", "media.uploaded_from_url", {
        url: uploaded.url,
        public_id: uploaded.public_id,
        projectId,
      });

      return { ok: true, data: uploaded };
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

      const res = await updateProfile(db, profileId, patch, "mcp");
      return res.error
        ? { ok: false, error: res.error }
        : { ok: true, data: res.profile };
    }

    case "add_skill": {
      const skillName = String(args.name ?? "").trim();
      if (!skillName) return { ok: false, error: "name is required" };
      const res = await addSkill(
        db,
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
      const res = await removeSkill(db, profileId, skillId, "mcp");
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
        db,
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
      const res = await updateExperience(db, profileId, expId, patch, "mcp");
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
        db,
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
        db,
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
      await reorderSections(db, profileId, types, "mcp");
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
      const res = await updateProfile(db, profileId, patch, "mcp");
      return res.error
        ? { ok: false, error: res.error }
        : { ok: true, data: res.profile };
    }

    case "get_analytics": {
      const summary = await getAnalyticsSummary(db, profileId);
      await logActivity(db, profileId, "mcp", "mcp.get_analytics");
      return { ok: true, data: summary };
    }

    case "list_messages": {
      const messages = await listMessages(db, profileId);
      await logActivity(db, profileId, "mcp", "mcp.list_messages", {
        count: messages.length,
      });
      return { ok: true, data: messages };
    }

    default:
      return { ok: false, error: `Unknown tool: ${name}` };
  }
}
