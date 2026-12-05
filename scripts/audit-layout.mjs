#!/usr/bin/env node
/**
 * Folio — Site-Wide Tightness & Layout Audit (Playwright)
 *
 * Visits every public and authenticated dashboard route across widths
 * [320, 375, 768, 1024, 1440, 2560] in Light and Dark mode, including a
 * seeded long-content stress portfolio, and flags:
 *  - horizontal-overflow
 *  - clipped-no-tooltip
 *  - unintended-wrap (buttons, badges, prefixes, tabs, table headers)
 *  - edge-or-corner-tight (touching viewport edge or <12px from rounded corner)
 *  - small-tap-target (<44x44px interactive controls)
 *  - tight-line-height (body <1.4, headings <1.1)
 *  - wide-paragraph (>75ch)
 *  - tight-mobile-padding (<16px container padding on <=375px)
 *  - element-overlap (overlapping interactive controls)
 *  - icon-no-gap (icon touching adjacent text label)
 *
 * Usage:
 *   node scripts/audit-layout.mjs --phase before --base-url http://localhost:3005
 *   node scripts/audit-layout.mjs --phase after  --base-url http://localhost:3005
 */

import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const args = process.argv.slice(2);
function getArg(name, fallback) {
  const idx = args.indexOf(`--${name}`);
  if (idx !== -1 && args[idx + 1]) return args[idx + 1];
  return fallback;
}

const PHASE = getArg("phase", "before");
const BASE_URL = getArg("base-url", "http://localhost:3005").replace(/\/+$/, "");
const WIDTHS = [320, 375, 768, 1024, 1440, 2560];
const THEMES = ["light", "dark"];
const QA_DIR = path.resolve(process.cwd(), "docs", "qa");
const SHOTS_DIR = path.join(QA_DIR, PHASE);

const QA_EMAIL = "qa-stress-audit@example.com";
const QA_PASSWORD = "QaAuditPassword!2026";
const QA_USERNAME = "qa-stress-folio";
const QA_PROJECT_SLUG =
  "enterprise-cross-platform-design-system-token-architecture";

function findChromeExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

/**
 * Seeds (idempotently) a real test account via Better Auth + Folio APIs
 * with long-content stress data: long compound names, long emails & URLs,
 * 60-char project title, 12 tags, German compound words, and non-Latin text.
 */
async function ensureSeededQaAccount(context) {
  const page = await context.newPage();
  try {
    // 1. Try signing in first
    const signInRes = await page.request.post(
      `${BASE_URL}/api/auth/sign-in/email`,
      {
        headers: {
          "Content-Type": "application/json",
          Origin: BASE_URL,
        },
        data: { email: QA_EMAIL, password: QA_PASSWORD },
      }
    );

    if (!signInRes.ok()) {
      // 2. Sign up new QA account
      const signUpRes = await page.request.post(
        `${BASE_URL}/api/auth/sign-up/email`,
        {
          headers: {
            "Content-Type": "application/json",
            Origin: BASE_URL,
          },
          data: {
            name: "Oluwafemi Adeyemi-Thompson",
            email: QA_EMAIL,
            password: QA_PASSWORD,
          },
        }
      );
      if (!signUpRes.ok()) {
        const body = await signUpRes.text();
        console.warn(
          `[audit] Could not authenticate QA account (${signUpRes.status()}): ${body.slice(0, 180)}`
        );
        return false;
      }
    }

    // 3. Fast path: if QA stress portfolio is already seeded, skip redundant writes
    const checkExisting = await page.request.get(`${BASE_URL}/api/projects`);
    if (checkExisting.ok()) {
      const existingData = await checkExisting.json();
      if (
        Array.isArray(existingData.projects) &&
        existingData.projects.some((p) => p.slug === QA_PROJECT_SLUG)
      ) {
        return true;
      }
    }

    // 4. Complete onboarding (idempotent — ignore if already completed)
    await page.request.post(`${BASE_URL}/api/onboarding`, {
      headers: { "Content-Type": "application/json", Origin: BASE_URL },
      data: {
        username: QA_USERNAME,
        display_name: "Oluwafemi Adeyemi-Thompson",
        profession: "designer",
        mode: "light",
      },
    });

    // 4. Update profile with long-content stress fields
    await page.request.patch(`${BASE_URL}/api/profile`, {
      headers: { "Content-Type": "application/json", Origin: BASE_URL },
      data: {
        display_name: "Oluwafemi Adeyemi-Thompson",
        headline:
          "Principal Systems Designer · Benutzerfreundlichkeitsoptimierungsstrategie · 東京 & Αθήνα",
        bio: "Over 11 years leading cross-border product design, Benutzerfreundlichkeitsoptimierungsstrategie, and accessible component libraries with teams in Lagos, London, 東京 (Tokyo), and Αθήνα (Athens). Previously partnered with 高橋健太 and Ελένη Παπαδοπούλου on multi-brand design tokens and high-volume checkout architecture at https://portfolio.adeyemi-thompson-design-systems.example.com/documentation/architecture.",
        location: "Lagos & London · Remote EMEA/APAC",
        availability: "open",
        links: [
          {
            label: "GitHub Systems",
            url: "https://github.com/oluwafemi-adeyemi-thompson-design-systems",
          },
          {
            label: "LinkedIn Profile",
            url: "https://linkedin.com/in/oluwafemi-adeyemi-thompson",
          },
          { label: "X / Twitter", url: "https://x.com/oluwafemi_ux" },
        ],
      },
    });

    // 5. Update settings with long email & extra contacts
    await page.request.patch(`${BASE_URL}/api/settings`, {
      headers: { "Content-Type": "application/json", Origin: BASE_URL },
      data: {
        username: QA_USERNAME,
        contact_email:
          "oluwafemi.adeyemi.thompson.principal@verylongdesignstudio-international.example.com",
        contact_form_enabled: true,
        show_views: true,
        extra_contacts: [
          {
            label: "Book discovery call",
            value:
              "cal.com/oluwafemi-adeyemi-thompson/enterprise-architecture-review",
            url: "https://cal.com/oluwafemi-adeyemi-thompson/enterprise-architecture-review",
          },
          {
            label: "Studio Website",
            value:
              "https://portfolio.adeyemi-thompson-design-systems.example.com",
            url: "https://portfolio.adeyemi-thompson-design-systems.example.com",
          },
        ],
      },
    });

    // 6. Seed long-content projects if not present
    const projListRes = await page.request.get(`${BASE_URL}/api/projects`);
    const existingProjects = projListRes.ok()
      ? (await projListRes.json()).projects ?? []
      : [];

    if (!existingProjects.some((p) => p.slug === QA_PROJECT_SLUG)) {
      await page.request.post(`${BASE_URL}/api/projects`, {
        headers: { "Content-Type": "application/json", Origin: BASE_URL },
        data: {
          title: "Enterprise Cross-Platform Design System & Token Architecture",
          slug: QA_PROJECT_SLUG,
          description:
            "Unified 42 web and mobile product surfaces under a single accessible token architecture with automated Benutzerfreundlichkeitsoptimierungsstrategie validation and sub-100ms interaction budgets.",
          role: "Principal Design Systems Architect",
          client: "NordWest Finanzdienstleistungsgesellschaft AG",
          year: "2026",
          tags: [
            "Design Systems",
            "Accessibility",
            "TypeScript",
            "Benutzerfreundlichkeit",
            "Mobile UX",
            "Prototyping",
            "Fintech",
            "Design Tokens",
            "React",
            "Figma",
            "Brand Identity",
            "Performance",
          ],
          cover_url: "/demo/kora-checkout-cover.svg",
          cover_alt: "Enterprise design system token architecture showcase",
          outcome: "+41% engineering delivery velocity across 14 product squads",
          external_url:
            "https://portfolio.adeyemi-thompson-design-systems.example.com/enterprise-tokens",
          status: "published",
          featured: true,
          visibility: "public",
          case_study: {
            enabled: true,
            problem:
              "Fourteen distributed squads maintained incompatible component libraries, producing inconsistent tap targets, broken dark-mode contrast, and slow release cycles.",
            process:
              "Audited 180 production templates across English, German, Japanese (日本語), and Greek (Ελληνικά) locales, establishing fluid spacing and typography tokens.",
            solution:
              "Shipped a zero-runtime CSS token foundation paired with 32 strict accessible primitives and automated Playwright layout regression checks.",
            result:
              "Cut UI bug reports by 63% and lifted mobile Lighthouse accessibility and performance scores above 96 across every storefront.",
          },
        },
      });
    }

    if (!existingProjects.some((p) => p.slug === "tokyo-fintech-checkout")) {
      await page.request.post(`${BASE_URL}/api/projects`, {
        headers: { "Content-Type": "application/json", Origin: BASE_URL },
        data: {
          title: "東京フィンテック決済アプリ再設計 · Next-Gen Mobile Checkout",
          slug: "tokyo-fintech-checkout",
          description:
            "Redesigned a bilingual Japanese/English merchant settlement app for 高橋健太 and regional retail teams with crystal-clear fee breakdowns.",
          role: "Lead Product Designer",
          client: "さくらペイ株式会社",
          year: "2025",
          tags: ["Fintech", "iOS", "日本語 UI", "Accessibility", "Checkout"],
          cover_url: "/demo/northstar-identity.svg",
          cover_alt: "Bilingual mobile checkout redesign preview",
          outcome: "+29% completed merchant settlements in Q4",
          status: "published",
          featured: false,
          visibility: "public",
        },
      });
    }

    // 7. Seed skills, experience, services, testimonials if missing
    const profileRes = await page.request.get(`${BASE_URL}/api/profile`);
    const profileData = profileRes.ok() ? await profileRes.json() : {};
    if ((profileData.skills?.length ?? 0) === 0) {
      for (const s of [
        { name: "Design Systems", category: "Design", level: "expert" },
        { name: "WCAG AAA Accessibility", category: "Design", level: "expert" },
        { name: "TypeScript & React", category: "Engineering", level: "advanced" },
        { name: "Playwright Layout QA", category: "Engineering", level: "advanced" },
      ]) {
        await page.request.post(`${BASE_URL}/api/profile/items`, {
          headers: { "Content-Type": "application/json", Origin: BASE_URL },
          data: { kind: "skill", ...s },
        });
      }
    }
    if ((profileData.experiences?.length ?? 0) === 0) {
      await page.request.post(`${BASE_URL}/api/profile/items`, {
        headers: { "Content-Type": "application/json", Origin: BASE_URL },
        data: {
          kind: "experience",
          role: "Principal Product & Systems Designer",
          company: "Adeyemi-Thompson Studio",
          location: "Lagos / London",
          start_date: "2021",
          end_date: "",
          current: true,
          description:
            "Leading design system architecture, multi-script localization, and product launches for international fintech teams.",
        },
      });
    }
    if ((profileData.services?.length ?? 0) === 0) {
      await page.request.post(`${BASE_URL}/api/profile/items`, {
        headers: { "Content-Type": "application/json", Origin: BASE_URL },
        data: {
          kind: "service",
          title: "Design System & Token Architecture Sprint",
          description:
            "Complete audit, spacing/type scale definition, and production React component kit.",
          starting_price: "$6,500",
          delivery_time: "3 weeks",
        },
      });
    }
    if ((profileData.testimonials?.length ?? 0) === 0) {
      await page.request.post(`${BASE_URL}/api/profile/items`, {
        headers: { "Content-Type": "application/json", Origin: BASE_URL },
        data: {
          kind: "testimonial",
          quote:
            "Oluwafemi brought immediate clarity to our entire multi-country checkout flow — every tap target and edge case was thought through.",
          author_name: "Ελένη Παπαδοπούλου (Eleni Papadopoulou)",
          author_role: "VP of Product",
          company: "Kora Europe",
        },
      });
    }

    return true;
  } catch (err) {
    console.warn("[audit] Seed QA account failed:", err.message);
    return false;
  } finally {
    await page.close();
  }
}

/**
 * In-page DOM layout tightness evaluator.
 */
async function evaluateTightness(page, width) {
  return page.evaluate((vw) => {
    const issues = [];
    const seen = new Set();

    function selectorFor(el) {
      if (!el || el.nodeType !== 1) return "unknown";
      const tag = el.tagName.toLowerCase();
      if (el.id) return `${tag}#${el.id}`;
      const aria = el.getAttribute("aria-label");
      if (aria) return `${tag}[aria-label="${aria.slice(0, 32)}"]`;
      const cls =
        typeof el.className === "string"
          ? el.className
              .trim()
              .split(/\s+/)
              .filter((c) => c && !c.includes(":") && !c.includes("["))
              .slice(0, 2)
              .join(".")
          : "";
      const txt = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 28);
      return `${tag}${cls ? `.${cls}` : ""}${txt ? `("${txt}")` : ""}`;
    }

    function addIssue(issue, el, severity, detail) {
      const sel = selectorFor(el);
      const key = `${issue}|${sel}`;
      if (seen.has(key)) return;
      seen.add(key);
      issues.push({ issue, selector: sel, severity, detail });
    }

    function isVisible(el) {
      const style = window.getComputedStyle(el);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        parseFloat(style.opacity) === 0
      ) {
        return false;
      }
      if (el.classList.contains("sr-only")) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0.5 && rect.height > 0.5;
    }

    // 1. Horizontal overflow
    const docOverflow = document.documentElement.scrollWidth - vw;
    if (docOverflow > 1) {
      addIssue(
        "horizontal-overflow",
        document.documentElement,
        "high",
        `scrollWidth=${document.documentElement.scrollWidth}px > viewport=${vw}px (+${Math.round(docOverflow)}px)`
      );
    }

    // 2. Tight mobile container padding (<16px on <=375px)
    if (vw <= 375) {
      const main = document.querySelector("main");
      if (main && isVisible(main)) {
        const ms = window.getComputedStyle(main);
        const pl = parseFloat(ms.paddingLeft) || 0;
        const pr = parseFloat(ms.paddingRight) || 0;
        if (pl < 15.5 || pr < 15.5) {
          addIssue(
            "tight-mobile-padding",
            main,
            "medium",
            `main paddingLeft=${Math.round(pl)}px paddingRight=${Math.round(pr)}px (<16px)`
          );
        }
      }
    }

    // 3. Elements audit
    const allElements = Array.from(
      document.querySelectorAll(
        "a, button, input, select, textarea, h1, h2, h3, h4, p, th, [role='tab'], span, header"
      )
    );

    const interactiveRects = [];

    for (const el of allElements) {
      if (!isVisible(el)) continue;
      const tag = el.tagName.toLowerCase();
      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();

      // Skip elements inside offscreen/collapsed drawers (grid-rows-[0fr])
      if (rect.height < 2 || rect.width < 2) continue;
      const collapsedParent = el.closest(".grid-rows-\\[0fr\\]");
      if (collapsedParent) continue;

      // 3a. Viewport edge crossing
      if (
        (tag === "button" || tag === "a" || tag === "input" || tag === "select") &&
        (rect.left < -1 || rect.right > vw + 1)
      ) {
        addIssue(
          "edge-or-corner-tight",
          el,
          "high",
          `crosses viewport edge: left=${Math.round(rect.left)}, right=${Math.round(rect.right)}, vw=${vw}`
        );
      }

      // 3b. Clipped/truncated text without tooltip (title / aria-label)
      if (
        (style.overflowX === "hidden" || style.textOverflow === "ellipsis") &&
        el.scrollWidth > el.clientWidth + 3 &&
        (el.textContent || "").trim().length > 0 &&
        tag !== "input" &&
        tag !== "select" &&
        !el.getAttribute("title") &&
        !el.getAttribute("aria-label")
      ) {
        // Only flag leaf-ish text containers
        if (el.children.length <= 2) {
          addIssue(
            "clipped-no-tooltip",
            el,
            "low",
            `scrollWidth=${el.scrollWidth} > clientWidth=${el.clientWidth} without title`
          );
        }
      }

      // 3c. Unintended wrapping on buttons, badges, tabs, table headers, input prefixes
      const isBadge =
        tag === "span" &&
        style.borderRadius &&
        parseFloat(style.borderRadius) >= 999 &&
        parseFloat(style.borderWidth) >= 1 &&
        (el.textContent || "").trim().length > 0 &&
        (el.textContent || "").trim().length <= 42;
      const isPrefix =
        tag === "span" &&
        el.nextElementSibling &&
        el.nextElementSibling.tagName.toLowerCase() === "input";
      const isSingleLineControl =
        (tag === "button" &&
          (el.textContent || "").trim().length > 0 &&
          (el.textContent || "").trim().length <= 40 &&
          !el.querySelector("p, div, h3, h4")) ||
        isBadge ||
        isPrefix ||
        tag === "th" ||
        el.getAttribute("role") === "tab";

      if (isSingleLineControl) {
        const fontSize = parseFloat(style.fontSize) || 14;
        const lh =
          style.lineHeight === "normal"
            ? fontSize * 1.25
            : parseFloat(style.lineHeight) || fontSize * 1.25;
        const pt = parseFloat(style.paddingTop) || 0;
        const pb = parseFloat(style.paddingBottom) || 0;
        const bt = parseFloat(style.borderTopWidth) || 0;
        const bb = parseFloat(style.borderBottomWidth) || 0;
        const contentH = rect.height - pt - pb - bt - bb;
        if (contentH > lh * 1.65 && rect.height > 46) {
          addIssue(
            "unintended-wrap",
            el,
            isPrefix ? "high" : "medium",
            `contentHeight=${Math.round(contentH)}px > 1.65*lh(${Math.round(lh)}px)`
          );
        } else if (isPrefix && contentH > lh * 1.55) {
          addIssue(
            "unintended-wrap",
            el,
            "high",
            `prefix wrapped: contentHeight=${Math.round(contentH)}px vs lh=${Math.round(lh)}px`
          );
        }
      }

      // 3d. Small tap targets (<44x44)
      const isInteractive =
        tag === "button" ||
        tag === "input" ||
        tag === "select" ||
        (tag === "a" &&
          style.display !== "inline" &&
          !el.closest("p") &&
          rect.height > 10);
      if (isInteractive && el.type !== "checkbox" && el.type !== "radio" && el.type !== "hidden") {
        const minDim = Math.min(rect.width, rect.height);
        if (minDim < 43.5) {
          addIssue(
            "small-tap-target",
            el,
            minDim < 32 ? "high" : "medium",
            `size=${Math.round(rect.width)}x${Math.round(rect.height)}px (<44px)`
          );
        }
        interactiveRects.push({ el, rect });
      }

      // 3e. Tight line-height (headings < 1.1, body paragraphs < 1.4)
      const fontSize = parseFloat(style.fontSize) || 16;
      const lhPx =
        style.lineHeight === "normal"
          ? fontSize * 1.2
          : parseFloat(style.lineHeight) || fontSize * 1.2;
      const ratio = lhPx / fontSize;

      if ((tag === "h1" || tag === "h2" || tag === "h3" || tag === "h4") && ratio < 1.09) {
        addIssue(
          "tight-line-height",
          el,
          "medium",
          `heading line-height ratio=${ratio.toFixed(2)} (<1.10)`
        );
      }
      if (tag === "p" && (el.textContent || "").trim().length > 40) {
        if (ratio < 1.39) {
          addIssue(
            "tight-line-height",
            el,
            "medium",
            `body paragraph line-height ratio=${ratio.toFixed(2)} (<1.40)`
          );
        }
        // 3f. Paragraphs wider than 75ch
        const approxCh = rect.width / (fontSize * 0.52);
        if (approxCh > 78 && vw >= 768) {
          addIssue(
            "wide-paragraph",
            el,
            "low",
            `paragraph width ~${Math.round(approxCh)}ch (${Math.round(rect.width)}px) > 75ch`
          );
        }
      }

      // 3g. Icon with no gap from text label
      if (tag === "button" || tag === "a") {
        const svg = el.querySelector(":scope > svg");
        if (svg && (el.textContent || "").trim().length > 0) {
          const gap = parseFloat(style.columnGap) || parseFloat(style.gap) || 0;
          const svgStyle = window.getComputedStyle(svg);
          const ml = parseFloat(svgStyle.marginLeft) || 0;
          const mr = parseFloat(svgStyle.marginRight) || 0;
          if (gap < 2 && ml < 2 && mr < 2) {
            addIssue(
              "icon-no-gap",
              el,
              "low",
              `icon next to text has gap=${gap}px`
            );
          }
        }
      }

      // 3h. Interactive/header element sitting <12px from a rounded clipping parent corner
      if (tag === "button" || tag === "a") {
        const parent = el.parentElement?.closest(
          "[class*='rounded-'][class*='overflow-hidden']"
        );
        if (parent && parent !== el) {
          const ps = window.getComputedStyle(parent);
          const pr = parseFloat(ps.borderTopLeftRadius) || 0;
          if (pr >= 16) {
            const prect = parent.getBoundingClientRect();
            const dLeft = rect.left - prect.left;
            const dTop = rect.top - prect.top;
            const dRight = prect.right - rect.right;
            const nearTopLeft = dLeft >= 0 && dLeft < 12 && dTop >= 0 && dTop < 12;
            const nearTopRight = dRight >= 0 && dRight < 12 && dTop >= 0 && dTop < 12;
            if (nearTopLeft || nearTopRight) {
              addIssue(
                "edge-or-corner-tight",
                el,
                "medium",
                `control sits <12px from rounded (${Math.round(pr)}px) corner`
              );
            }
          }
        }
      }
    }

    // 4. Overlapping sibling interactive controls
    for (let i = 0; i < interactiveRects.length; i++) {
      const a = interactiveRects[i];
      for (let j = i + 1; j < interactiveRects.length; j++) {
        const b = interactiveRects[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        // Only check same stacking / sibling-ish elements
        if (a.el.parentElement !== b.el.parentElement) continue;
        const overlapX =
          Math.min(a.rect.right, b.rect.right) -
          Math.max(a.rect.left, b.rect.left);
        const overlapY =
          Math.min(a.rect.bottom, b.rect.bottom) -
          Math.max(a.rect.top, b.rect.top);
        if (overlapX > 4 && overlapY > 4) {
          addIssue(
            "element-overlap",
            a.el,
            "high",
            `overlaps ${selectorFor(b.el)} by ${Math.round(overlapX)}x${Math.round(overlapY)}px`
          );
        }
      }
    }

    return issues;
  }, width);
}

async function applyTheme(page, routeInfo, theme) {
  if (routeInfo.portfolioModeParam) {
    return; // Handled via ?mode=dark query param
  }
  await page.evaluate((t) => {
    document.documentElement.classList.toggle("dark", t === "dark");
  }, theme);
}

async function main() {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  const executablePath = findChromeExecutable();
  const browser = await chromium.launch({
    headless: true,
    executablePath,
  });

  const publicContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const authContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });

  const seeded = await ensureSeededQaAccount(authContext);
  console.log(`[audit:${PHASE}] Seeded QA account authenticated: ${seeded}`);

  const publicRoutes = [
    { path: "/", label: "landing", portfolioModeParam: false },
    { path: "/demo", label: "demo", portfolioModeParam: true },
    {
      path: "/demo/kora-pay-checkout",
      label: "demo-project",
      portfolioModeParam: false,
    },
    ...(seeded
      ? [
          {
            path: `/${QA_USERNAME}`,
            label: "qa-stress-portfolio",
            portfolioModeParam: false,
          },
          {
            path: `/${QA_USERNAME}/${QA_PROJECT_SLUG}`,
            label: "qa-stress-project",
            portfolioModeParam: false,
          },
        ]
      : []),
    { path: "/login", label: "login", portfolioModeParam: false },
    { path: "/signup", label: "signup", portfolioModeParam: false },
    {
      path: "/forgot-password",
      label: "forgot-password",
      portfolioModeParam: false,
    },
    { path: "/terms", label: "terms", portfolioModeParam: false },
    { path: "/privacy", label: "privacy", portfolioModeParam: false },
  ];

  const dashboardRoutes = seeded
    ? [
        { path: "/dashboard", label: "dashboard-overview", auth: true },
        { path: "/dashboard/projects", label: "dashboard-projects", auth: true },
        { path: "/dashboard/profile", label: "dashboard-profile", auth: true },
        { path: "/dashboard/design", label: "dashboard-design", auth: true },
        { path: "/dashboard/preview", label: "dashboard-preview", auth: true },
        { path: "/dashboard/inbox", label: "dashboard-inbox", auth: true },
        {
          path: "/dashboard/analytics",
          label: "dashboard-analytics",
          auth: true,
        },
        {
          path: "/dashboard/integrations",
          label: "dashboard-integrations",
          auth: true,
        },
        { path: "/dashboard/settings", label: "dashboard-settings", auth: true },
      ]
    : [];

  const allRoutes = [...publicRoutes, ...dashboardRoutes];
  const findings = [];
  const pageScores = [];

  for (const route of allRoutes) {
    const ctx = route.auth ? authContext : publicContext;
    const page = await ctx.newPage();

    for (const theme of THEMES) {
      const targetUrl = route.portfolioModeParam
        ? `${BASE_URL}${route.path}?mode=${theme}`
        : `${BASE_URL}${route.path}`;

      try {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(targetUrl, {
          waitUntil: "load",
          timeout: 25000,
        });
        await applyTheme(page, route, theme);
        await page.waitForTimeout(220);

        for (const width of WIDTHS) {
          const height = width <= 375 ? 812 : 900;
          await page.setViewportSize({ width, height });
          await page.waitForTimeout(80);

          const issues = await evaluateTightness(page, width);
          let score = 0;
          for (const it of issues) {
            score += it.severity === "high" ? 3 : it.severity === "medium" ? 2 : 1;
            findings.push({
              route: route.path,
              label: route.label,
              width,
              theme,
              ...it,
            });
          }
          pageScores.push({
            route: route.path,
            label: route.label,
            auth: Boolean(route.auth),
            portfolioModeParam: Boolean(route.portfolioModeParam),
            width,
            theme,
            count: issues.length,
            score,
          });
        }
      } catch (err) {
        findings.push({
          route: route.path,
          label: route.label,
          width: 1440,
          theme,
          issue: "navigation-error",
          selector: "document",
          severity: "high",
          detail: err.message.slice(0, 120),
        });
      }
    }

    console.log(`[audit:${PHASE}] Audited ${route.path}`);
    await page.close();
  }

  // Determine the 10 worst distinct (route, width) pages for before/after screenshots
  const worstManifestPath = path.join(QA_DIR, "worst-10.json");
  let worst10 = [];
  if (PHASE === "before" || !fs.existsSync(worstManifestPath)) {
    const sorted = [...pageScores].sort(
      (a, b) => b.score - a.score || b.count - a.count
    );
    const pickedKeys = new Set();
    for (const item of sorted) {
      const key = `${item.route}|${item.width}`;
      if (pickedKeys.has(key)) continue;
      pickedKeys.add(key);
      worst10.push(item);
      if (worst10.length >= 10) break;
    }
    fs.writeFileSync(worstManifestPath, JSON.stringify(worst10, null, 2));
  } else {
    worst10 = JSON.parse(fs.readFileSync(worstManifestPath, "utf8"));
  }

  // Capture screenshots of those exact 10 pages
  for (let i = 0; i < worst10.length; i++) {
    const entry = worst10[i];
    const ctx = entry.auth ? authContext : publicContext;
    const page = await ctx.newPage();
    try {
      const height = entry.width <= 375 ? 812 : 900;
      await page.setViewportSize({ width: entry.width, height });
      const url = entry.portfolioModeParam
        ? `${BASE_URL}${entry.route}?mode=${entry.theme}`
        : `${BASE_URL}${entry.route}`;
      await page.goto(url, { waitUntil: "load", timeout: 25000 });
      await applyTheme(page, entry, entry.theme);
      await page.waitForTimeout(250);
      const fname = `${String(i + 1).padStart(2, "0")}_${entry.label}_${entry.width}px_${entry.theme}.png`;
      await page.screenshot({
        path: path.join(SHOTS_DIR, fname),
        fullPage: false,
      });
    } catch (err) {
      console.warn(`[audit:${PHASE}] Screenshot failed for ${entry.route}:`, err.message);
    } finally {
      await page.close();
    }
  }

  // Summary counts by issue type & severity
  const byIssue = {};
  const bySeverity = { high: 0, medium: 0, low: 0 };
  for (const f of findings) {
    byIssue[f.issue] = (byIssue[f.issue] ?? 0) + 1;
    if (bySeverity[f.severity] !== undefined) bySeverity[f.severity]++;
  }

  const reportJson = {
    phase: PHASE,
    baseUrl: BASE_URL,
    timestamp: new Date().toISOString(),
    routesAudited: allRoutes.length,
    checksRun: allRoutes.length * WIDTHS.length * THEMES.length,
    totalFindings: findings.length,
    bySeverity,
    byIssue,
    worst10,
    findings,
  };

  fs.writeFileSync(
    path.join(QA_DIR, `audit-${PHASE}.json`),
    JSON.stringify(reportJson, null, 2)
  );

  // Markdown report table
  const mdLines = [
    `# Folio Layout Tightness Audit — ${PHASE.toUpperCase()}`,
    "",
    `- **Routes audited:** ${allRoutes.length} (${allRoutes.length * WIDTHS.length * THEMES.length} route × width × theme checks)`,
    `- **Total findings:** ${findings.length} (High: ${bySeverity.high}, Medium: ${bySeverity.medium}, Low: ${bySeverity.low})`,
    "",
    "## Counts by Issue Category",
    "",
    "| Issue | Count |",
    "| --- | ---: |",
    ...Object.entries(byIssue)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `| \`${k}\` | ${v} |`),
    "",
    "## Findings Table (Top 120)",
    "",
    "| Route | Width | Theme | Issue | Element Selector | Severity |",
    "| --- | ---: | --- | --- | --- | --- |",
    ...findings
      .slice(0, 120)
      .map(
        (f) =>
          `| \`${f.route}\` | ${f.width}px | ${f.theme} | \`${f.issue}\` | \`${f.selector.replace(/\|/g, "/")}\` | ${f.severity} |`
      ),
    "",
  ];
  fs.writeFileSync(
    path.join(QA_DIR, `audit-${PHASE}.md`),
    mdLines.join("\n")
  );

  console.log(`\n=== AUDIT ${PHASE.toUpperCase()} SUMMARY ===`);
  console.log(`Routes: ${allRoutes.length} | Total findings: ${findings.length}`);
  console.log(`Severity:`, bySeverity);
  console.log(`By Issue:`, byIssue);
  console.log(`Saved reports & 10 screenshots to ${SHOTS_DIR}`);

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
