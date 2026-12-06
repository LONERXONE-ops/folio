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
  getDesignConfig,
  getPortfolioBundleByProfileId,
  listMessages,
  removeProjectMedia,
  removeSkill,
  reorderProjects,
  reorderSections,
  setDesignConfig,
  setSectionVisibility,
  updateExperience,
  updateProfile,
  updateProject,
  updateProjectMedia,
} from "@/lib/services/portfolio";
import { logActivity } from "@/lib/services/activity";
import { uploadBufferToCloudinary } from "@/lib/cloudinary";
import {
  detectKindFromFile,
  getCloudinaryResourceType,
  KIND_SIZE_LIMITS,
  MAX_GLOBAL_UPLOAD_BYTES,
  parseEmbedUrl,
} from "@/lib/media/kinds";
import {
  assertSafeSvgBuffer,
  detectMimeFromBytes,
  safeFetchPublicUrl,
} from "@/lib/media/security";
import {
  projectMediaInputSchema,
  projectMediaUpdateSchema,
} from "@/lib/validation";
import type {
  AvailabilityStatus,
  FontPairingId,
  MediaKind,
  ProjectMediaMetadata,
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
      if (res.error || !res.project) {
        return { ok: false, error: res.error ?? "Failed to create project" };
      }

      if (Array.isArray(args.media) && args.media.length > 0) {
        for (const rawItem of args.media.slice(0, 20)) {
          const parsedItem = projectMediaInputSchema.safeParse(rawItem);
          if (!parsedItem.success) {
            return {
              ok: false,
              error: `Invalid media item: ${parsedItem.error.issues[0]?.message ?? "invalid"}`,
            };
          }
          const mRes = await addProjectMedia(
            db,
            profileId,
            res.project.id,
            {
              ...parsedItem.data,
              metadata: (parsedItem.data.metadata ?? {}) as ProjectMediaMetadata,
            },
            "mcp"
          );
          if (mRes.error) return { ok: false, error: mRes.error };
        }
      }

      return { ok: true, data: res.project };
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
      if (res.error || !res.project) {
        return { ok: false, error: res.error ?? "Project not found" };
      }

      if (Array.isArray(args.media) && args.media.length > 0) {
        for (const rawItem of args.media.slice(0, 20)) {
          const parsedItem = projectMediaInputSchema.safeParse(rawItem);
          if (!parsedItem.success) {
            return {
              ok: false,
              error: `Invalid media item: ${parsedItem.error.issues[0]?.message ?? "invalid"}`,
            };
          }
          const mRes = await addProjectMedia(
            db,
            profileId,
            projectId,
            {
              ...parsedItem.data,
              metadata: (parsedItem.data.metadata ?? {}) as ProjectMediaMetadata,
            },
            "mcp"
          );
          if (mRes.error) return { ok: false, error: mRes.error };
        }
      }

      return { ok: true, data: res.project };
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
      const projectId = args.project_id ? String(args.project_id) : null;
      const requestedKind = args.kind ? (String(args.kind) as MediaKind) : null;
      const metadata =
        args.metadata && typeof args.metadata === "object"
          ? (args.metadata as ProjectMediaMetadata)
          : {};

      // Allowlisted embeds attach directly without downloading remote HTML
      const parsedEmbed = parseEmbedUrl(sourceUrl);
      if (parsedEmbed || requestedKind === "embed") {
        if (!parsedEmbed) {
          return {
            ok: false,
            error:
              "Unsupported embed provider URL. Supported: YouTube, Vimeo, Loom, Spotify, SoundCloud, Figma, CodePen, Behance, Google Slides.",
          };
        }
        if (!projectId) {
          return { ok: true, data: parsedEmbed };
        }
        const mediaRes = await addProjectMedia(
          db,
          profileId,
          projectId,
          {
            kind: "embed",
            type: "embed",
            provider: parsedEmbed.provider,
            embed_id: parsedEmbed.embedId,
            url: sourceUrl,
            poster_url: args.poster_url
              ? String(args.poster_url)
              : parsedEmbed.posterUrl ?? null,
            alt_text: args.alt_text ? String(args.alt_text) : "",
            caption: args.caption ? String(args.caption) : "",
            transcript: args.transcript ? String(args.transcript) : "",
            metadata,
          },
          "mcp"
        );
        return mediaRes.error
          ? { ok: false, error: mediaRes.error }
          : { ok: true, data: mediaRes.media };
      }

      // Direct link / code items don't require Cloudinary upload
      if (requestedKind === "link" || requestedKind === "code") {
        if (!projectId) {
          return { ok: false, error: "project_id is required for link or code items." };
        }
        const parsedItem = projectMediaInputSchema.safeParse({
          kind: requestedKind,
          type: requestedKind,
          url: sourceUrl,
          alt_text: args.alt_text ? String(args.alt_text) : "",
          caption: args.caption ? String(args.caption) : "",
          poster_url: args.poster_url ? String(args.poster_url) : null,
          metadata,
        });
        if (!parsedItem.success) {
          return {
            ok: false,
            error: parsedItem.error.issues[0]?.message ?? "Invalid media input.",
          };
        }
        const mediaRes = await addProjectMedia(
          db,
          profileId,
          projectId,
          {
            ...parsedItem.data,
            metadata: (parsedItem.data.metadata ?? {}) as ProjectMediaMetadata,
          },
          "mcp"
        );
        return mediaRes.error
          ? { ok: false, error: mediaRes.error }
          : { ok: true, data: mediaRes.media };
      }

      // SSRF-protected fetch with byte-sniffing MIME check & 50 MB hard cap
      let fetched: { url: string; contentType: string; buffer: Uint8Array };
      try {
        fetched = await safeFetchPublicUrl(sourceUrl, {
          timeoutMs: 15000,
          maxBytes: MAX_GLOBAL_UPLOAD_BYTES,
        });
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Could not fetch remote URL.",
        };
      }

      const fileName = sourceUrl.split("/").pop()?.split("?")[0] ?? "";
      const sniffedMime =
        detectMimeFromBytes(fetched.buffer, fetched.contentType, fileName) ??
        fetched.contentType;

      if (!sniffedMime) {
        return { ok: false, error: "Could not determine file MIME type." };
      }

      if (sniffedMime === "image/svg+xml") {
        try {
          assertSafeSvgBuffer(fetched.buffer);
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : "Unsafe SVG rejected.",
          };
        }
      }

      const resolvedKind: MediaKind =
        requestedKind ?? detectKindFromFile(fileName, sniffedMime);
      const kindLimit = Math.min(
        KIND_SIZE_LIMITS[resolvedKind] || MAX_GLOBAL_UPLOAD_BYTES,
        MAX_GLOBAL_UPLOAD_BYTES
      );
      if (fetched.buffer.byteLength > kindLimit) {
        return {
          ok: false,
          error: `Remote file exceeds the size limit for ${resolvedKind}.`,
        };
      }

      let uploaded: {
        url: string;
        public_id: string;
        width: number | null;
        height: number | null;
        duration?: number | null;
        bytes?: number | null;
      };
      try {
        uploaded = await uploadBufferToCloudinary({
          profileId,
          folder: args.as_cover === true ? "covers" : "mcp",
          buffer: fetched.buffer,
          contentType: sniffedMime,
          resourceType: getCloudinaryResourceType(resolvedKind),
        });
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Cloudinary upload failed.",
        };
      }

      if (projectId) {
        if (args.as_cover === true && resolvedKind === "image") {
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
          const altText =
            (args.alt_text ? String(args.alt_text).trim() : "") ||
            fileName ||
            resolvedKind;
          const mediaRes = await addProjectMedia(
            db,
            profileId,
            projectId,
            {
              kind: resolvedKind,
              type: resolvedKind,
              provider: "cloudinary",
              url: uploaded.url,
              public_id: uploaded.public_id,
              poster_url: args.poster_url ? String(args.poster_url) : null,
              duration_seconds: uploaded.duration ?? null,
              width: uploaded.width,
              height: uploaded.height,
              size_bytes: uploaded.bytes ?? fetched.buffer.byteLength,
              mime_type: sniffedMime,
              alt_text: altText,
              caption: args.caption ? String(args.caption) : "",
              transcript: args.transcript ? String(args.transcript) : "",
              metadata,
            },
            "mcp"
          );
          if (mediaRes.error) return { ok: false, error: mediaRes.error };
        }
      }

      await logActivity(db, profileId, "mcp", "media.uploaded_from_url", {
        url: uploaded.url,
        public_id: uploaded.public_id,
        kind: resolvedKind,
        projectId,
      });

      return { ok: true, data: { ...uploaded, kind: resolvedKind, mime_type: sniffedMime } };
    }

    case "update_project_media": {
      const mediaId = String(args.media_id ?? "").trim();
      if (!mediaId) return { ok: false, error: "media_id is required" };
      const parsed = projectMediaUpdateSchema.safeParse({
        alt_text: args.alt_text !== undefined ? String(args.alt_text) : undefined,
        caption: args.caption !== undefined ? String(args.caption) : undefined,
        poster_url: args.poster_url !== undefined ? String(args.poster_url) : undefined,
        transcript: args.transcript !== undefined ? String(args.transcript) : undefined,
        metadata:
          args.metadata && typeof args.metadata === "object"
            ? args.metadata
            : undefined,
      });
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Invalid media update",
        };
      }
      const res = await updateProjectMedia(
        db,
        profileId,
        mediaId,
        {
          ...parsed.data,
          metadata: parsed.data.metadata as ProjectMediaMetadata | undefined,
        },
        "mcp"
      );
      return res.error
        ? { ok: false, error: res.error }
        : { ok: true, data: res.media };
    }

    case "remove_project_media": {
      const mediaId = String(args.media_id ?? "").trim();
      if (!mediaId) return { ok: false, error: "media_id is required" };
      const res = await removeProjectMedia(db, profileId, mediaId, "mcp");
      return res.success
        ? { ok: true, data: { removed: true, media_id: mediaId } }
        : { ok: false, error: res.error ?? "Media item not found" };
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

    case "get_design": {
      const res = await getDesignConfig(db, profileId);
      if (res.error) return { ok: false, error: res.error };
      await logActivity(db, profileId, "mcp", "mcp.get_design");
      return { ok: true, data: res.design };
    }

    case "set_design": {
      const res = await setDesignConfig(db, profileId, args, "mcp");
      return res.error
        ? { ok: false, error: res.error }
        : { ok: true, data: res.design };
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
