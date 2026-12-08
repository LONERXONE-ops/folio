export interface ImportedProjectDraft {
  title: string;
  description: string;
  tags: string[];
  external_url: string | null;
  year: string;
}

export interface ImportedExperienceDraft {
  role: string;
  company: string;
  start_date: string;
  end_date: string | null;
  current: boolean;
  description: string;
}

export interface ImportedPortfolioDraft {
  display_name?: string;
  headline?: string;
  bio?: string;
  location?: string;
  avatar_url?: string | null;
  contact_email?: string;
  links: Array<{ label: string; url: string }>;
  skills: string[];
  experiences: ImportedExperienceDraft[];
  projects: ImportedProjectDraft[];
}

const GITHUB_USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

export function parseGithubUsername(raw: string): string | null {
  const trimmed = raw.trim().replace(/^@/, "");
  if (!trimmed) return null;

  if (trimmed.includes("github.com/")) {
    try {
      const normalized = trimmed.startsWith("http")
        ? trimmed
        : `https://${trimmed}`;
      const u = new URL(normalized);
      if (u.hostname.toLowerCase() !== "github.com" && u.hostname.toLowerCase() !== "www.github.com") {
        return null;
      }
      const seg = u.pathname.split("/").filter(Boolean)[0] ?? "";
      return GITHUB_USERNAME_RE.test(seg) ? seg : null;
    } catch {
      return null;
    }
  }

  return GITHUB_USERNAME_RE.test(trimmed) ? trimmed : null;
}

function normalizeSafeHttpsUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withProto);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

export async function fetchGithubImport(
  rawInput: string
): Promise<{ draft?: ImportedPortfolioDraft; error?: string }> {
  const username = parseGithubUsername(rawInput);
  if (!username) {
    return {
      error: "Enter a valid GitHub username or https://github.com/username link.",
    };
  }

  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "Folio-Portfolio-Importer/1.0",
  };

  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers,
        signal: AbortSignal.timeout(8000),
      }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=12&type=owner`,
        {
          headers,
          signal: AbortSignal.timeout(8000),
        }
      ),
    ]);

    if (userRes.status === 404) {
      return { error: `GitHub user "${username}" was not found.` };
    }
    if (!userRes.ok) {
      return { error: "GitHub API is temporarily unavailable. Try again in a moment." };
    }

    const user = (await userRes.json()) as {
      login: string;
      name?: string | null;
      bio?: string | null;
      location?: string | null;
      blog?: string | null;
      twitter_username?: string | null;
      avatar_url?: string | null;
      html_url: string;
    };

    const repos = reposRes.ok
      ? ((await reposRes.json()) as Array<{
          name: string;
          description: string | null;
          fork: boolean;
          stargazers_count: number;
          language: string | null;
          topics?: string[];
          homepage?: string | null;
          html_url: string;
          pushed_at?: string;
        }>)
      : [];

    const ownRepos = repos
      .filter((r) => !r.fork)
      .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0));

    const skillSet = new Set<string>();
    for (const r of ownRepos) {
      if (r.language) skillSet.add(r.language);
      for (const topic of r.topics ?? []) {
        if (skillSet.size < 8 && topic.length <= 28) {
          skillSet.add(
            topic
              .split("-")
              .map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : ""))
              .join(" ")
          );
        }
      }
    }

    const links: Array<{ label: string; url: string }> = [
      { label: "GitHub", url: user.html_url },
    ];
    const safeBlog = normalizeSafeHttpsUrl(user.blog);
    if (safeBlog) links.push({ label: "Website", url: safeBlog });
    if (user.twitter_username) {
      links.push({
        label: "X / Twitter",
        url: `https://x.com/${user.twitter_username.replace(/^@/, "")}`,
      });
    }

    const projects: ImportedProjectDraft[] = ownRepos.slice(0, 4).map((r) => ({
      title: r.name
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .slice(0, 80),
      description: (
        r.description ||
        `Open-source ${r.language || "software"} project built and maintained on GitHub.`
      ).slice(0, 260),
      tags: [r.language, ...(r.topics ?? []).slice(0, 3)]
        .filter((t): t is string => Boolean(t && t.trim()))
        .slice(0, 4),
      external_url: normalizeSafeHttpsUrl(r.homepage) || r.html_url,
      year: r.pushed_at ? r.pushed_at.slice(0, 4) : String(new Date().getFullYear()),
    }));

    return {
      draft: {
        display_name: (user.name || user.login).slice(0, 80),
        headline: user.bio
          ? user.bio.slice(0, 140)
          : `${Array.from(skillSet).slice(0, 3).join(" & ") || "Software"} Developer`,
        bio: user.bio || "",
        location: user.location || "",
        avatar_url: user.avatar_url || null,
        links,
        skills: Array.from(skillSet).slice(0, 8),
        experiences: [],
        projects,
      },
    };
  } catch {
    return { error: "Network timeout contacting GitHub. Please try again." };
  }
}

const KNOWN_SKILLS = [
  "Figma",
  "React",
  "Next.js",
  "TypeScript",
  "JavaScript",
  "Tailwind CSS",
  "Node.js",
  "Python",
  "PostgreSQL",
  "GraphQL",
  "UI/UX Design",
  "Product Design",
  "Brand Identity",
  "Design Systems",
  "Webflow",
  "Framer",
  "After Effects",
  "Premiere Pro",
  "DaVinci Resolve",
  "Blender",
  "Cinema 4D",
  "Photoshop",
  "Illustrator",
  "Copywriting",
  "SEO",
  "Flutter",
  "Swift",
  "Kotlin",
  "Go",
  "Rust",
  "Docker",
  "AWS",
];

/**
 * Deterministic parser for pasted Resume or LinkedIn profile text.
 * Extracts name, headline, email, links, bio, skills, and experience entries.
 */
export function parseResumeText(rawText: string): ImportedPortfolioDraft {
  const clean = rawText.replace(/\r\n/g, "\n").trim();
  const lines = clean
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  // Email
  const emailMatch = clean.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const contact_email = emailMatch?.[0];

  // Links
  const urlMatches = clean.match(/https?:\/\/[^\s)>,]+/g) ?? [];
  const links: Array<{ label: string; url: string }> = [];
  const seenUrls = new Set<string>();
  for (const rawUrl of urlMatches) {
    const safe = normalizeSafeHttpsUrl(rawUrl.replace(/[.,;]+$/, ""));
    if (!safe || seenUrls.has(safe)) continue;
    seenUrls.add(safe);
    const low = safe.toLowerCase();
    const label = low.includes("github.com")
      ? "GitHub"
      : low.includes("linkedin.com")
        ? "LinkedIn"
        : low.includes("x.com") || low.includes("twitter.com")
          ? "X / Twitter"
          : low.includes("dribbble.com")
            ? "Dribbble"
            : low.includes("behance.net")
              ? "Behance"
              : "Website";
    links.push({ label, url: safe });
    if (links.length >= 4) break;
  }

  // Name & headline from top lines
  const firstLine = lines[0] ?? "";
  const display_name =
    firstLine.length >= 2 &&
    firstLine.length <= 48 &&
    !firstLine.includes("@") &&
    !firstLine.includes("http")
      ? firstLine
      : undefined;

  const secondLine = lines[1] ?? "";
  const headline =
    secondLine.length >= 6 &&
    secondLine.length <= 140 &&
    !secondLine.includes("@") &&
    !secondLine.startsWith("http")
      ? secondLine
      : undefined;

  // Bio from Summary / About section or first multi-sentence paragraph
  let bio = "";
  const summaryIdx = lines.findIndex((l) =>
    /^(summary|about|profile|overview)\b/i.test(l)
  );
  if (summaryIdx !== -1 && lines[summaryIdx + 1]) {
    bio = lines
      .slice(summaryIdx + 1, summaryIdx + 4)
      .filter((l) => !/^(experience|skills|education|projects)\b/i.test(l))
      .join(" ")
      .slice(0, 600);
  } else {
    const longPara = lines.find((l) => l.length >= 70 && !l.includes("http"));
    if (longPara) bio = longPara.slice(0, 600);
  }

  // Skills: explicit "Skills:" line + known skill vocabulary scan
  const skillSet = new Set<string>();
  const skillsLine = lines.find((l) => /^skills?\s*[:\-]/i.test(l));
  if (skillsLine) {
    const rawSkills = skillsLine.replace(/^skills?\s*[:\-]\s*/i, "");
    for (const token of rawSkills.split(/[,|•·/]+/)) {
      const s = token.trim();
      if (s.length >= 2 && s.length <= 32) skillSet.add(s);
      if (skillSet.size >= 10) break;
    }
  }
  const lowerAll = clean.toLowerCase();
  for (const known of KNOWN_SKILLS) {
    if (skillSet.size >= 10) break;
    if (lowerAll.includes(known.toLowerCase())) {
      skillSet.add(known);
    }
  }

  // Experiences: look for lines containing year ranges like "2022 - Present" or "2020 - 2023"
  const experiences: ImportedExperienceDraft[] = [];
  const dateRangeRe =
    /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)?\s*(?:19|20)\d{2})\s*(?:[-–—]|to)\s*(Present|Current|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)?\s*(?:19|20)\d{2})\b/i;

  for (let i = 0; i < lines.length && experiences.length < 4; i++) {
    const line = lines[i]!;
    const match = line.match(dateRangeRe);
    if (!match) continue;

    const start_date = match[1]!.trim();
    const rawEnd = match[2]!.trim();
    const current = /present|current/i.test(rawEnd);
    const end_date = current ? null : rawEnd;

    const beforeDate = line.slice(0, match.index).replace(/[|·\-–—,]+$/, "").trim();
    const prevLine = i > 0 ? lines[i - 1]! : "";
    const titleSource = beforeDate.length >= 4 ? beforeDate : prevLine;

    const parts = titleSource.split(/\s+(?:at|@)\s+|\s*[|·—–]\s*/i).filter(Boolean);
    const role = (parts[0] || "Freelancer").slice(0, 80);
    const company = (parts[1] || "Independent").slice(0, 80);
    const nextDesc =
      lines[i + 1] && !dateRangeRe.test(lines[i + 1]!) && lines[i + 1]!.length > 20
        ? lines[i + 1]!.replace(/^[-•*]\s*/, "").slice(0, 220)
        : "";

    experiences.push({
      role,
      company,
      start_date,
      end_date,
      current,
      description: nextDesc,
    });
  }

  return {
    display_name,
    headline,
    bio,
    contact_email,
    links,
    skills: Array.from(skillSet).slice(0, 10),
    experiences,
    projects: [],
  };
}
