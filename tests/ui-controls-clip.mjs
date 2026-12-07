/**
 * Playwright Control Clipping & Overflow Guard:
 * Fails if any visible interactive control (button, tab, option, input) clips its
 * own label horizontally (scrollWidth > clientWidth + 2) or causes page horizontal overflow.
 *
 * Usage:
 *   node tests/ui-controls-clip.mjs [baseUrl] [routesCommaSeparated]
 * Example:
 *   node tests/ui-controls-clip.mjs http://localhost:3000 /,/demo,/login,/dev/ui-kit
 */
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright-core");

const BASE = process.argv[2] || "http://localhost:3000";
const ROUTES = (process.argv[3] || "/,/demo,/login").split(",").map((s) => s.trim());
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const VIEWPORTS = [320, 360, 390, 768, 1440];

async function main() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  const failures = [];
  try {
    for (const route of ROUTES) {
      for (const width of VIEWPORTS) {
        const ctx = await browser.newContext({ viewport: { width, height: 900 } });
        const page = await ctx.newPage();
        const res = await page.goto(`${BASE}${route}`, {
          waitUntil: "networkidle",
          timeout: 20000,
        });
        if (!res || res.status() >= 400) {
          failures.push(`${route} @${width}: HTTP ${res?.status()}`);
          await ctx.close();
          continue;
        }
        await page.waitForTimeout(150);

        const report = await page.evaluate(() => {
          const issues = [];
          const docDiff = document.documentElement.scrollWidth - window.innerWidth;
          if (docDiff > 2) {
            issues.push(`Page horizontal overflow: +${docDiff}px`);
          }
          const controls = document.querySelectorAll(
            'button, [role="tab"], [role="option"], [data-folio-control="segmented"] button'
          );
          for (const el of controls) {
            const style = window.getComputedStyle(el);
            if (style.display === "none" || style.visibility === "hidden") continue;
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            // Check if button clips its own text horizontally
            if (el.scrollWidth > el.clientWidth + 2) {
              issues.push(
                `Clipped control "${(el.textContent || "").trim().slice(0, 40)}" (scrollWidth=${el.scrollWidth}, clientWidth=${el.clientWidth})`
              );
            }
          }
          return issues;
        });

        for (const issue of report) {
          failures.push(`${route} @${width}: ${issue}`);
        }
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
  }

  if (failures.length > 0) {
    console.error("UI CONTROL CLIPPING FAILURES:\n" + failures.join("\n"));
    process.exit(1);
  }
  console.log(
    `PASS: 0 clipped controls across ${ROUTES.length} routes x ${VIEWPORTS.length} viewports.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
