import { NextResponse } from "next/server";
import { getOptionalDb } from "@/lib/db";
import { getPortfolioBundleByUsername } from "@/lib/services/portfolio";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import { getSiteUrl } from "@/lib/utils";
import type { PortfolioBundle } from "@/types/folio";

function formatLlmsTxt(bundle: PortfolioBundle, slug: string): string {
  const siteUrl = getSiteUrl();
  const { profile, projects, skills, experiences, services, testimonials } = bundle;

  const lines: string[] = [
    `# ${profile.display_name}`,
    "",
    `> ${profile.headline || "Freelance Portfolio"}`,
    "",
    `- Portfolio URL: ${siteUrl}/${slug}`,
    `- Availability: ${profile.availability === "open" ? "Open to work" : "Currently booked"}`,
  ];

  if (profile.location) lines.push(`- Location: ${profile.location}`);
  if (profile.contact_email) lines.push(`- Contact Email: ${profile.contact_email}`);
  if (profile.bio) {
    lines.push("", "## About", "", profile.bio);
  }

  if (projects.length > 0) {
    lines.push("", "## Published Projects", "");
    for (const p of projects) {
      lines.push(`### ${p.title} (${p.year || "N/A"})`);
      lines.push(`- URL: ${siteUrl}/${slug}/${p.slug}`);
      if (p.role) lines.push(`- Role: ${p.role}`);
      if (p.client) lines.push(`- Client: ${p.client}`);
      if (p.tags.length > 0) lines.push(`- Tags: ${p.tags.join(", ")}`);
      if (p.outcome) lines.push(`- Outcome: ${p.outcome}`);
      if (p.description) lines.push("", p.description);
      lines.push("");
    }
  }

  if (skills.length > 0) {
    lines.push("## Skills", "");
    for (const s of skills) {
      lines.push(`- ${s.name} (${s.level}, ${s.category})`);
    }
    lines.push("");
  }

  if (experiences.length > 0) {
    lines.push("## Experience", "");
    for (const ex of experiences) {
      lines.push(
        `- ${ex.role} at ${ex.company} (${ex.start_date} - ${
          ex.current ? "Present" : ex.end_date || "Present"
        })${ex.description ? `: ${ex.description}` : ""}`
      );
    }
    lines.push("");
  }

  if (services.length > 0) {
    lines.push("## Services & Pricing", "");
    for (const sv of services) {
      lines.push(
        `- ${sv.title}${sv.starting_price ? ` (from ${sv.starting_price})` : ""}${
          sv.delivery_time ? ` — ${sv.delivery_time}` : ""
        }${sv.description ? `: ${sv.description}` : ""}`
      );
    }
    lines.push("");
  }

  if (testimonials.length > 0) {
    lines.push("## Testimonials", "");
    for (const t of testimonials) {
      lines.push(
        `- "${t.quote}" — ${t.author_name}${t.author_role ? `, ${t.author_role}` : ""}${
          t.company ? ` (${t.company})` : ""
        }`
      );
    }
    lines.push("");
  }

  lines.push("## Contact", "", `Send an email inquiry at ${siteUrl}/${slug}#contact`);
  return lines.join("\n");
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;

  if (username === "demo") {
    return new NextResponse(formatLlmsTxt(DEMO_PORTFOLIO, "demo"), {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const db = getOptionalDb();
  if (!db) {
    return new NextResponse("Not found", { status: 404 });
  }

  const bundle = await getPortfolioBundleByUsername(db, username);
  if (!bundle || !bundle.profile.public_mcp_enabled) {
    return new NextResponse("Not found", { status: 404 });
  }

  return new NextResponse(formatLlmsTxt(bundle, username), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
