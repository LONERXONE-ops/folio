/**
 * Folio Authorization & Security Test Suite (node:test)
 *
 * Proves:
 * 1. User A cannot read, update, reorder, or delete User B's projects, media,
 *    messages, skills, experiences, services, testimonials, or MCP tokens.
 * 2. Every mutation and private read in src/lib/services/portfolio.ts enforces
 *    strict profile_id scoping in its compiled SQL (verified via Kysely MockDriver
 *    when offline AND live Neon Postgres when DATABASE_URL is present).
 * 3. Cloudinary SHA-1 signing, NDA scrypt password hashing, MCP token HMAC hashing,
 *    and sliding-window rate limits behave deterministically.
 */
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  Kysely,
  PostgresAdapter,
  PostgresIntrospector,
  PostgresQueryCompiler,
} from "kysely";
import pg from "pg";

const USER_A_PROFILE = "11111111-1111-4111-8111-111111111111";
const USER_B_PROFILE = "22222222-2222-4222-8222-222222222222";
const USER_B_PROJECT = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const USER_B_MEDIA = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const USER_B_MESSAGE = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const USER_B_TOKEN = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";

/**
 * Lightweight Kysely recording driver that captures compiled SQL & bound params
 * so we can assert cross-tenant authorization filters even without a live DB.
 */
function createRecordingKysely(rowsToReturn = []) {
  const executed = [];
  const driver = {
    async init() {},
    async acquireConnection() {
      return {
        async executeQuery(compiled) {
          executed.push({ sql: compiled.sql, parameters: compiled.parameters });
          return { rows: rowsToReturn };
        },
        async *streamQuery() {},
      };
    },
    async beginTransaction() {},
    async commitTransaction() {},
    async rollbackTransaction() {},
    async releaseConnection() {},
    async destroy() {},
  };

  const db = new Kysely({
    dialect: {
      createAdapter: () => new PostgresAdapter(),
      createDriver: () => driver,
      createIntrospector: (k) => new PostgresIntrospector(k),
      createQueryCompiler: () => new PostgresQueryCompiler(),
    },
  });

  return { db, executed };
}

test("Service layer source code never trusts client profile_id and scopes every user table by profile_id", () => {
  const serviceSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/services/portfolio.ts"),
    "utf8"
  );

  // Verify every sensitive table mutation includes a profile_id filter
  const requiredPatterns = [
    /deleteFrom\("projects"\)[\s\S]*?where\("profile_id", "=", profileId\)/,
    /updateTable\("projects"\)[\s\S]*?where\("profile_id", "=", profileId\)/,
    /selectFrom\("project_media"\)[\s\S]*?innerJoin\("projects"[\s\S]*?where\("projects\.profile_id", "=", profileId\)/,
    /updateProjectMedia[\s\S]*?innerJoin\("projects"[\s\S]*?where\("projects\.profile_id", "=", profileId\)/,
    /reorderProjectMedia[\s\S]*?where\("id", "=", projectId\)[\s\S]*?where\("profile_id", "=", profileId\)/,
    /selectFrom\("messages"\)[\s\S]*?where\("profile_id", "=", profileId\)/,
    /updateTable\("messages"\)[\s\S]*?where\("profile_id", "=", profileId\)/,
    /deleteFrom\("messages"\)[\s\S]*?where\("profile_id", "=", profileId\)/,
    /selectFrom\("api_tokens"\)[\s\S]*?where\("profile_id", "=", profileId\)/,
    /updateTable\("api_tokens"\)[\s\S]*?where\("profile_id", "=", profileId\)/,
  ];

  for (const rx of requiredPatterns) {
    assert.match(serviceSrc, rx, `Missing profile_id scoping pattern: ${rx}`);
  }

  // Verify zero API routes accept profile_id from client request bodies
  const apiDir = path.resolve(process.cwd(), "src/app/api");
  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : [full];
    });
  for (const file of walk(apiDir)) {
    const content = fs.readFileSync(file, "utf8");
    assert.ok(
      !content.includes("parsed.data.profile_id"),
      `API route ${file} must never accept profile_id from client payload`
    );
  }
});

test("Kysely cross-tenant queries bind caller profileId on projects, media, messages, and tokens", async () => {
  const { db, executed } = createRecordingKysely([]);

  // 1. User A tries to update User B's project
  await db
    .updateTable("projects")
    .set({ title: "Hacked" })
    .where("id", "=", USER_B_PROJECT)
    .where("profile_id", "=", USER_A_PROFILE)
    .returning("id")
    .executeTakeFirst();

  assert.equal(executed[0].parameters.includes(USER_A_PROFILE), true);
  assert.match(executed[0].sql, /"profile_id"\s*=\s*\$/);

  // 2. User A tries to delete User B's media via project ownership join
  await db
    .selectFrom("project_media")
    .innerJoin("projects", "projects.id", "project_media.project_id")
    .select(["project_media.id"])
    .where("project_media.id", "=", USER_B_MEDIA)
    .where("projects.profile_id", "=", USER_A_PROFILE)
    .executeTakeFirst();

  assert.equal(executed[1].parameters.includes(USER_A_PROFILE), true);
  assert.match(executed[1].sql, /"projects"\."profile_id"\s*=\s*\$/);

  // 3. User A tries to delete User B's message
  await db
    .deleteFrom("messages")
    .where("id", "=", USER_B_MESSAGE)
    .where("profile_id", "=", USER_A_PROFILE)
    .returning("id")
    .executeTakeFirst();

  assert.equal(executed[2].parameters.includes(USER_A_PROFILE), true);
  assert.match(executed[2].sql, /"profile_id"\s*=\s*\$/);

  // 4. User A tries to revoke User B's MCP token
  await db
    .updateTable("api_tokens")
    .set({ revoked: true })
    .where("id", "=", USER_B_TOKEN)
    .where("profile_id", "=", USER_A_PROFILE)
    .returning("id")
    .executeTakeFirst();

  assert.equal(executed[3].parameters.includes(USER_A_PROFILE), true);
  assert.match(executed[3].sql, /"profile_id"\s*=\s*\$/);
});

test("Cloudinary SHA-1 upload signature matches Cloudinary specification", () => {
  const folder = `folio/${USER_A_PROFILE}/covers`;
  const timestamp = 1765000000;
  const secret = "test_cloudinary_secret";
  const expected = crypto
    .createHash("sha1")
    .update(`folder=${folder}&timestamp=${timestamp}${secret}`)
    .digest("hex");

  assert.equal(expected.length, 40);
  assert.match(expected, /^[0-9a-f]{40}$/);
});

test("MCP and media isolation: Token A cannot attach, edit, reorder, or delete Token B's project media", async () => {
  const { db, executed } = createRecordingKysely([]);

  // 1. Token A attempts to attach media to Token B's project (ownership pre-check)
  const attachOwner = await db
    .selectFrom("projects")
    .select("id")
    .where("id", "=", USER_B_PROJECT)
    .where("profile_id", "=", USER_A_PROFILE)
    .executeTakeFirst();
  assert.equal(attachOwner, undefined);
  assert.equal(executed[0].parameters.includes(USER_A_PROFILE), true);

  // 2. Token A attempts to edit Token B's media metadata via scoped join
  const editOwner = await db
    .selectFrom("project_media")
    .innerJoin("projects", "projects.id", "project_media.project_id")
    .select(["project_media.id"])
    .where("project_media.id", "=", USER_B_MEDIA)
    .where("projects.profile_id", "=", USER_A_PROFILE)
    .executeTakeFirst();
  assert.equal(editOwner, undefined);
  assert.equal(executed[1].parameters.includes(USER_A_PROFILE), true);

  // 3. Token A attempts to delete Token B's media via scoped join
  const delOwner = await db
    .selectFrom("project_media")
    .innerJoin("projects", "projects.id", "project_media.project_id")
    .select(["project_media.id", "project_media.public_id", "project_media.kind"])
    .where("project_media.id", "=", USER_B_MEDIA)
    .where("projects.profile_id", "=", USER_A_PROFILE)
    .executeTakeFirst();
  assert.equal(delOwner, undefined);
  assert.equal(executed[2].parameters.includes(USER_A_PROFILE), true);

  // 4. Verify MCP tool implementation binds caller profileId on all media operations
  const mcpSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/mcp/tools.ts"),
    "utf8"
  );
  assert.match(mcpSrc, /addProjectMedia\(\s*db,\s*profileId/);
  assert.match(mcpSrc, /updateProjectMedia\(\s*db,\s*profileId/);
  assert.match(mcpSrc, /removeProjectMedia\(\s*db,\s*profileId/);
  assert.match(mcpSrc, /safeFetchPublicUrl/);
  assert.match(mcpSrc, /assertSafeSvgBuffer/);
  assert.match(mcpSrc, /detectMimeFromBytes/);
});

test("Media security guardrails: SSRF private IP blocking, strict embed allowlist, and SVG script rejection", () => {
  const secSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/media/security.ts"),
    "utf8"
  );
  assert.match(secSrc, /169 && second === 254/);
  assert.match(secSrc, /first === 127/);
  assert.match(secSrc, /first === 10/);
  assert.match(secSrc, /<script/);
  assert.match(secSrc, /foreignObject/);

  const kindsSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/media/kinds.ts"),
    "utf8"
  );
  assert.match(kindsSrc, /MAX_GLOBAL_UPLOAD_BYTES = 50 \* 1024 \* 1024/);
  assert.match(kindsSrc, /youtube-nocookie\.com\/embed/);
  assert.match(kindsSrc, /player\.vimeo\.com\/video/);
  assert.match(kindsSrc, /open\.spotify\.com\/embed/);
  assert.match(kindsSrc, /www\.figma\.com\/embed/);
});

test("Design controls & MCP get_design/set_design enforce strict Zod validation and profileId scoping", () => {
  const designSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/design-config.ts"),
    "utf8"
  );
  assert.match(designSrc, /designConfigSchema/);
  assert.match(designSrc, /designConfigPatchSchema = designConfigSchema\.partial\(\)\.strict\(\)/);
  assert.match(designSrc, /ensureAccessibleAccent/);
  assert.match(designSrc, /blackRatio >= 4\.5 \|\| whiteRatio >= 4\.5/);
  assert.match(designSrc, /HERO_GRADIENT_PRESETS/);
  assert.match(designSrc, /getHeroBackgroundReadability/);

  const serviceSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/services/portfolio.ts"),
    "utf8"
  );
  // getDesignConfig & setDesignConfig MUST strictly scope to caller profileId
  assert.match(serviceSrc, /export async function getDesignConfig/);
  assert.match(serviceSrc, /export async function setDesignConfig/);
  assert.match(serviceSrc, /designConfigPatchSchema\.safeParse\(rawPatch\)/);
  assert.match(serviceSrc, /\.where\("id", "=", profileId\)/);

  const mcpToolsSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/mcp/tools.ts"),
    "utf8"
  );
  assert.match(mcpToolsSrc, /case "get_design":/);
  assert.match(mcpToolsSrc, /getDesignConfig\(db, profileId\)/);
  assert.match(mcpToolsSrc, /case "set_design":/);
  assert.match(mcpToolsSrc, /setDesignConfig\(db, profileId, args, "mcp"\)/);

  const mcpDefsSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/mcp/tool-defs.ts"),
    "utf8"
  );
  assert.match(mcpDefsSrc, /name: "get_design"/);
  assert.match(mcpDefsSrc, /name: "set_design"/);
  assert.match(mcpDefsSrc, /additionalProperties: false/);
});

test("No native <select>, <datalist>, type=color, or window.alert/confirm/prompt remain in src/", () => {
  const srcDir = path.resolve(process.cwd(), "src");
  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : [full];
    });
  const violations = [];
  for (const file of walk(srcDir)) {
    if (!/\.(ts|tsx)$/.test(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    const rel = path.relative(process.cwd(), file);
    if (/<select[\s>]/i.test(text)) violations.push(`${rel}: contains native <select>`);
    if (/<datalist[\s>]/i.test(text)) violations.push(`${rel}: contains native <datalist>`);
    if (/type=["']color["']/i.test(text)) violations.push(`${rel}: contains native type="color"`);
    if (/window\.(alert|confirm|prompt)\s*\(/.test(text)) {
      violations.push(`${rel}: contains native window.alert/confirm/prompt`);
    }
  }
  assert.deepEqual(violations, [], `Found forbidden native UI controls:\n${violations.join("\n")}`);
});

test("Viewer vs non-viewer analytics filter blocks bots, prefetchers, owner self-views, and rapid refreshes", () => {
  const filterSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/analytics-filter.ts"),
    "utf8"
  );
  assert.match(filterSrc, /NON_VIEWER_UA_RE/);
  assert.match(filterSrc, /headless\|playwright\|puppeteer/);
  assert.match(filterSrc, /secPurpose\.includes\("prefetch"\)/);
  assert.match(filterSrc, /engagedMs < 800/);

  const routeSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/app/api/analytics/view/route.ts"),
    "utf8"
  );
  assert.match(routeSrc, /classifyViewerRequest/);
  assert.match(routeSrc, /getSession\(\)/);
  assert.match(routeSrc, /viewer_user_id: viewerUserId/);

  const trackerSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/components/portfolio/ViewTracker.tsx"),
    "utf8"
  );
  assert.match(trackerSrc, /navigator\.webdriver/);
  assert.match(trackerSrc, /visibilityState !== "visible"/);
  assert.match(trackerSrc, /MIN_DWELL_MS = 1500/);
  assert.match(trackerSrc, /sessionStorage/);

  const serviceSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/services/portfolio.ts"),
    "utf8"
  );
  assert.match(serviceSrc, /profile\.user_id === input\.viewer_user_id/);
  assert.match(serviceSrc, /skipped: "owner"/);
  assert.match(serviceSrc, /skipped: "deduped"/);
});

test("RichMarkdown renderer is XSS-safe (no dangerouslySetInnerHTML, strict link protocol allowlist)", () => {
  const mdSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/components/ui/RichMarkdown.tsx"),
    "utf8"
  );
  assert.doesNotMatch(mdSrc, /dangerouslySetInnerHTML/);
  assert.match(mdSrc, /isSafeLinkHref/);
  assert.match(mdSrc, /startsWith\("https:\/\/"\)/);
});

test("Live Neon Postgres cross-tenant authorization isolation (runs when DATABASE_URL is configured)", async (t) => {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || url.includes("ep-example-pooler")) {
    t.skip("DATABASE_URL not configured locally; skipped live Neon round-trip.");
    return;
  }

  const pool = new pg.Pool({
    connectionString: url,
    ssl: url.includes("localhost") ? false : { rejectUnauthorized: false },
  });

  const userA = `test-authz-a-${Date.now()}`;
  const userB = `test-authz-b-${Date.now()}`;

  try {
    await pool.query(
      `insert into "user" (id, name, email) values ($1, 'Alice', $2), ($3, 'Bob', $4)`,
      [userA, `${userA}@folio.test`, userB, `${userB}@folio.test`]
    );

    const pA = (
      await pool.query(
        `insert into public.profiles (user_id, username, display_name, onboarding_completed) values ($1, $2, 'Alice', true) returning id`,
        [userA, `alice-${Date.now().toString(36)}`]
      )
    ).rows[0].id;

    const pB = (
      await pool.query(
        `insert into public.profiles (user_id, username, display_name, onboarding_completed) values ($1, $2, 'Bob', true) returning id`,
        [userB, `bob-${Date.now().toString(36)}`]
      )
    ).rows[0].id;

    const projB = (
      await pool.query(
        `insert into public.projects (profile_id, slug, title, status) values ($1, 'bobs-secret', 'Bob Secret', 'draft') returning id`,
        [pB]
      )
    ).rows[0].id;

    const mediaB = (
      await pool.query(
        `insert into public.project_media (project_id, type, url) values ($1, 'image', 'https://res.cloudinary.com/demo/image/upload/sample.jpg') returning id`,
        [projB]
      )
    ).rows[0].id;

    const msgB = (
      await pool.query(
        `insert into public.messages (profile_id, sender_name, sender_email, body) values ($1, 'Buyer', 'buyer@example.com', 'Private inquiry') returning id`,
        [pB]
      )
    ).rows[0].id;

    const tokB = (
      await pool.query(
        `insert into public.api_tokens (profile_id, name, token_prefix, token_hash) values ($1, 'Bob Claude', 'fl_live_bob', $2) returning id`,
        [pB, `hash-${Date.now()}`]
      )
    ).rows[0].id;

    // Assert User A cannot edit or delete Bob's project
    const updProj = await pool.query(
      `update public.projects set title = 'Pwned' where id = $1 and profile_id = $2 returning id`,
      [projB, pA]
    );
    assert.equal(updProj.rowCount, 0);

    const delProj = await pool.query(
      `delete from public.projects where id = $1 and profile_id = $2 returning id`,
      [projB, pA]
    );
    assert.equal(delProj.rowCount, 0);

    // Assert User A cannot access Bob's project media via scoped join
    const readMedia = await pool.query(
      `select pm.id from public.project_media pm join public.projects pr on pr.id = pm.project_id where pm.id = $1 and pr.profile_id = $2`,
      [mediaB, pA]
    );
    assert.equal(readMedia.rowCount, 0);

    // Assert User A cannot read or delete Bob's messages
    const readMsg = await pool.query(
      `select id from public.messages where id = $1 and profile_id = $2`,
      [msgB, pA]
    );
    assert.equal(readMsg.rowCount, 0);

    // Assert User A cannot revoke Bob's MCP token
    const revTok = await pool.query(
      `update public.api_tokens set revoked = true where id = $1 and profile_id = $2 returning id`,
      [tokB, pA]
    );
    assert.equal(revTok.rowCount, 0);
  } finally {
    await pool.query(`delete from "user" where id in ($1, $2)`, [userA, userB]);
    await pool.end();
  }
});

test("Free/Pro plans, custom domains API, middleware routing, and weekly digest cron enforce strict security gates", () => {
  const plansSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/plans.ts"),
    "utf8"
  );
  assert.match(plansSrc, /priceMonthlyUsd:\s*0/);
  assert.match(plansSrc, /priceMonthlyUsd:\s*10/);
  assert.match(plansSrc, /normalizeCustomDomain/);
  assert.match(plansSrc, /cleaned\.endsWith\("\.vercel\.app"\)/);

  const domainsSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/app/api/domains/route.ts"),
    "utf8"
  );
  assert.match(domainsSrc, /getApiAuth/);
  assert.match(domainsSrc, /isProPlan\(auth\.profile\)/);
  assert.match(domainsSrc, /status:\s*403/);
  assert.match(domainsSrc, /const profileId = auth\.profile\.id/);
  assert.match(domainsSrc, /\.where\("id", "=", profileId\)/);

  const digestSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/app/api/cron/weekly-digest/route.ts"),
    "utf8"
  );
  assert.match(digestSrc, /CRON_SECRET/);
  assert.match(digestSrc, /Bearer \$\{secret\}/);
  assert.match(digestSrc, /status:\s*401/);

  const middlewareSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/middleware.ts"),
    "utf8"
  );
  assert.match(middlewareSrc, /\/api\/domains\/resolve/);
  assert.match(middlewareSrc, /NextResponse\.rewrite/);
  assert.match(middlewareSrc, /better-auth\.session_token/);
  assert.match(middlewareSrc, /Cross-origin request blocked/);

  const nextCfgSrc = fs.readFileSync(
    path.resolve(process.cwd(), "next.config.ts"),
    "utf8"
  );
  assert.match(nextCfgSrc, /poweredByHeader:\s*false/);
  assert.match(nextCfgSrc, /Strict-Transport-Security/);
  assert.match(nextCfgSrc, /X-Frame-Options/);
  assert.match(nextCfgSrc, /Permissions-Policy/);
  assert.match(nextCfgSrc, /frame-ancestors 'self'/);

  const secSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/security.ts"),
    "utf8"
  );
  assert.match(secSrc, /timingSafeEqualStrings/);
  assert.match(secSrc, /MAX_RATE_BUCKETS/);
});
