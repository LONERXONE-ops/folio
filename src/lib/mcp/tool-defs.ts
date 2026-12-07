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
        media: {
          type: "array",
          description:
            "Optional array of media items (image, video, audio, pdf, model3d, lottie, embed, code, link, file) to attach to the new project.",
          items: {
            type: "object",
            properties: {
              kind: {
                type: "string",
                enum: [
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
                ],
              },
              url: { type: "string" },
              alt_text: { type: "string" },
              caption: { type: "string" },
              poster_url: { type: "string" },
              transcript: { type: "string" },
              metadata: { type: "object" },
            },
          },
        },
      },
    },
  },
  {
    name: "update_project",
    description: "Update fields on an existing project owned by the freelancer, and optionally attach new media items.",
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
        media: {
          type: "array",
          description: "Optional new media items to append to this project.",
          items: {
            type: "object",
            properties: {
              kind: {
                type: "string",
                enum: [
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
                ],
              },
              url: { type: "string" },
              alt_text: { type: "string" },
              caption: { type: "string" },
              poster_url: { type: "string" },
              transcript: { type: "string" },
              metadata: { type: "object" },
            },
          },
        },
      },
    },
  },
  {
    name: "delete_project",
    description:
      "Permanently delete a project and its Cloudinary media. Destructive action: requires confirm=true.",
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
      "Fetch media (image, GIF, SVG, video, audio, PDF, GLB, Lottie, ZIP/files up to 50 MB) from a public HTTPS URL with SSRF & MIME validation and upload to Cloudinary, OR attach an allowlisted embed URL (YouTube, Vimeo, Loom, Spotify, SoundCloud, Figma, CodePen, Behance, Google Slides) directly to a project.",
    inputSchema: {
      type: "object",
      required: ["url"],
      properties: {
        url: { type: "string" },
        kind: {
          type: "string",
          enum: [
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
          ],
        },
        project_id: { type: "string" },
        as_cover: { type: "boolean" },
        alt_text: { type: "string" },
        caption: { type: "string" },
        poster_url: { type: "string" },
        transcript: { type: "string" },
        metadata: { type: "object" },
      },
    },
  },
  {
    name: "update_project_media",
    description:
      "Update caption, alt_text, poster_url, transcript, or metadata on an existing project media item owned by the freelancer.",
    inputSchema: {
      type: "object",
      required: ["media_id"],
      properties: {
        media_id: { type: "string" },
        alt_text: { type: "string" },
        caption: { type: "string" },
        poster_url: { type: "string" },
        transcript: { type: "string" },
        metadata: { type: "object" },
      },
    },
  },
  {
    name: "remove_project_media",
    description:
      "Remove a media item from a project owned by the freelancer and delete its Cloudinary asset.",
    inputSchema: {
      type: "object",
      required: ["media_id"],
      properties: {
        media_id: { type: "string" },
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
    description:
      "Reorder portfolio sections by passing the ordered array of section types.",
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
    description:
      "Update Studio Block appearance mode (light/dark), accent hex color, or font pairing.",
    inputSchema: {
      type: "object",
      properties: {
        accent: { type: "string" },
        font: {
          type: "string",
          enum: [
            "bricolage-inter",
            "space-inter",
            "serif-sans",
            "mono-sans",
            "classic-sans",
          ],
        },
        mode: { type: "string", enum: ["light", "dark"] },
      },
    },
  },
  {
    name: "get_design",
    description:
      "Read-only: return the freelancer's full validated Studio Block style controls (appearance, accent, fontPairing, corners, outlines, shadow, density, headerStyle, heroVariant, cover, cardStyle, gridLayout, CTA, sectionTitles, showViews).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "set_design",
    description:
      "Update structured Studio Block style controls with strict Zod enum validation and WCAG AA accent auto-contrast.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        appearance: { type: "string", enum: ["light", "dark", "auto"] },
        visitorThemeToggle: { type: "boolean" },
        accent: { type: "string" },
        fontPairing: {
          type: "string",
          enum: [
            "bricolage-inter",
            "serif-sans",
            "space-inter",
            "mono-sans",
            "classic-sans",
          ],
        },
        corners: { type: "string", enum: ["sharp", "soft", "round"] },
        outlines: { type: "string", enum: ["hairline", "standard", "bold"] },
        shadow: { type: "string", enum: ["none", "soft", "hard"] },
        density: { type: "string", enum: ["compact", "comfortable", "spacious"] },
        headerStyle: { type: "string", enum: ["floating", "full", "minimal"] },
        heroVariant: {
          type: "string",
          enum: ["light", "full-bleed", "split", "text-only"],
        },
        coverMode: {
          type: "string",
          enum: ["image", "gradient", "solid", "pattern"],
        },
        coverGradient: {
          type: "string",
          enum: [
            "accent-mesh",
            "emerald-silk",
            "sunset-coral",
            "midnight-cobalt",
            "violet-aura",
            "warm-sand",
            "forest-mist",
            "obsidian-glow",
            "rose-quartz",
          ],
        },
        coverUrl: { type: ["string", "null"] },
        coverFocal: { type: "string", enum: ["top", "center", "bottom"] },
        coverColor: { type: "string" },
        cardStyle: { type: "string", enum: ["expandable", "classic", "minimal"] },
        gridLayout: {
          type: "string",
          enum: ["2-col", "3-col", "masonry", "list"],
        },
        ctaLabel: { type: "string" },
        ctaTarget: {
          type: "string",
          enum: ["contact_form", "email", "calendar"],
        },
        ctaUrl: { type: "string" },
        showViews: { type: "boolean" },
        sectionTitles: { type: "object" },
      },
    },
  },
  {
    name: "get_analytics",
    description:
      "Read-only: return 30-day portfolio views, unique visitors, top projects, referrers, and countries.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "list_messages",
    description: "Read-only: list buyer contact messages in the freelancer's inbox.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
];
