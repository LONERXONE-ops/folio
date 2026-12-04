import { ImageResponse } from "next/og";
import { getOptionalDb } from "@/lib/db";
import {
  getPortfolioBundleByUsername,
  getPublicProjectBySlug,
} from "@/lib/services/portfolio";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import { STUDIO_THEME } from "@/lib/constants";
import { getContrastInk } from "@/lib/utils";
import { getCloudinaryUrl } from "@/lib/media-url";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;
  const { searchParams } = new URL(request.url);
  const projectSlug = searchParams.get("project");

  let displayName = "Folio";
  let headline = "The best place to show freelance work";
  let badgeText = "folio.site";
  let subline = "";
  let accent = "#FF5A36";
  let mode: "light" | "dark" = "light";
  let coverThumb: string | null = null;

  if (username === "demo") {
    displayName = DEMO_PORTFOLIO.profile.display_name;
    headline = DEMO_PORTFOLIO.profile.headline;
    badgeText = "Open to work";
    subline = "/demo";
    if (projectSlug) {
      const proj = DEMO_PORTFOLIO.projects.find((p) => p.slug === projectSlug);
      if (proj) {
        badgeText = `${DEMO_PORTFOLIO.profile.display_name} · Case Study`;
        displayName = proj.title;
        headline = proj.outcome || proj.description.slice(0, 120);
      }
    }
  } else {
    const db = getOptionalDb();
    if (db) {
      if (projectSlug) {
        const res = await getPublicProjectBySlug(db, username, projectSlug);
        if (res) {
          accent = res.profile.accent || "#FF5A36";
          mode = res.profile.mode;
          badgeText = `${res.profile.display_name} · ${res.project.year || "Project"}`;
          displayName = res.project.title;
          headline = res.project.outcome || res.project.description.slice(0, 130);
          subline = `/${username}/${projectSlug}`;
          coverThumb = getCloudinaryUrl(res.project.cover_url, "og");
        }
      } else {
        const bundle = await getPortfolioBundleByUsername(db, username);
        if (bundle) {
          accent = bundle.profile.accent || "#FF5A36";
          mode = bundle.profile.mode;
          displayName = bundle.profile.display_name;
          headline = bundle.profile.headline || bundle.profile.bio.slice(0, 130);
          badgeText =
            bundle.profile.availability === "open"
              ? "Open to work"
              : "Portfolio";
          subline = `/${username} · ${bundle.projects.length} project${
            bundle.projects.length === 1 ? "" : "s"
          }`;
          coverThumb = getCloudinaryUrl(bundle.profile.avatar_url, "avatar");
        }
      }
    }
  }

  const palette = mode === "dark" ? STUDIO_THEME.dark : STUDIO_THEME.light;
  const accentInk = getContrastInk(accent);

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: palette.bg,
          color: palette.ink,
          padding: "54px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            flex: 1,
            backgroundColor: palette.surface,
            border: `4px solid ${palette.border}`,
            borderRadius: "32px",
            boxShadow: `12px 12px 0 ${palette.border}`,
            padding: "48px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                backgroundColor: accent,
                color: accentInk,
                border: `3px solid ${palette.border}`,
                borderRadius: "999px",
                padding: "10px 24px",
                fontSize: "22px",
                fontWeight: 800,
              }}
            >
              {badgeText}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <svg width="54" height="54" viewBox="0 0 128 128" fill="none">
                <path
                  d="M36 22C39 19 43 18 48 18H96C104 18 110 24 111 32L118 82C119 88 117 94 113 98L102 108C98 112 93 114 87 114H42C33 114 26 108 25 99L18 48C17 42 19 37 23 33L36 22Z"
                  fill="#0A0A0A"
                />
                <path
                  d="M46 26H94C99 26 103 30 104 35L109 79C110 84 106 89 100 89H53C48 89 44 85 43 80L38 36C37 30 41 26 46 26Z"
                  fill="#F5F5F2"
                />
                <path
                  d="M57 62C56.5 60.5 58 59.5 59.6 60.4C67.5 65 78 65.5 87.5 62C89.2 61.3 90.8 62.6 90.3 64.5C87.4 74.5 78.6 80 69.2 79.4C61.2 78.9 56.5 71.5 57 62Z"
                  fill="#0A0A0A"
                />
                <path
                  d="M64 73.5C64.5 70.5 68 69 72 69.8C75.5 70.5 77.6 73 77.8 75.7C74.8 77.2 70.6 77.6 67.3 76.5C65.4 75.8 63.8 74.8 64 73.5Z"
                  fill="#F5F5F2"
                />
              </svg>
              <span style={{ fontSize: "30px", fontWeight: 900 }}>folio</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "32px",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "18px", flex: 1 }}>
              <div
                style={{
                  fontSize: "62px",
                  fontWeight: 900,
                  lineHeight: 1.05,
                  letterSpacing: "-0.03em",
                }}
              >
                {displayName}
              </div>
              <div
                style={{
                  fontSize: "28px",
                  lineHeight: 1.35,
                  color: palette.muted,
                  maxWidth: "820px",
                }}
              >
                {headline}
              </div>
            </div>

            {coverThumb && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverThumb}
                alt=""
                width={140}
                height={140}
                style={{
                  borderRadius: "24px",
                  border: `4px solid ${palette.border}`,
                  objectFit: "cover",
                }}
              />
            )}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "22px",
              fontWeight: 700,
              color: palette.muted,
            }}
          >
            <span>{subline || `/${username}`}</span>
            <span>Made with Folio</span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
