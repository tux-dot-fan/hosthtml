import { Hono, type Context } from "hono";
import { eq, or, and, like, gt, isNull } from "drizzle-orm";
import type { Env } from "./env";
import { createAuth } from "./auth";
import { createApi } from "./routes/api";
import { getDb } from "./db";
import * as schema from "./db/schema";
import { getCover, getHtml } from "./lib/storage";
import {
  renderAbout,
  renderAdmin,
  renderAdminAgents,
  renderAdminPages,
  renderAdminUsers,
  renderApp,
  renderContact,
  renderDocs,
  renderLanding,
  renderProfile,
  renderTraffic,
  SITE_URL,
  type PublicPage,
} from "./ui";
import { listAdminAgents, listAdminPages, listAdminUsers } from "./lib/admin";
import { getTraffic } from "./lib/analytics";
import { getDemandSummary } from "./lib/page-stats";
import { createKeysRouter } from "./routes/keys";
import { createV1Api } from "./routes/v1";
import { renderAuthMd, renderProtectedResourceMetadata } from "./authmd";
import { getStats, isBotUserAgent, recordPageview } from "./lib/stats";
import { injectGtm } from "./lib/gtm";
import {
  hashPagePassword,
  pageLockState,
  renderExpiredPage,
  renderPasswordPage,
  unlockCookieName,
  unlockToken,
  wantsZh,
} from "./lib/page-guard";

type AppEnv = {
  Bindings: Env;
  Variables: { auth: ReturnType<typeof createAuth>; user: { id: string; email: string; name: string; image?: string | null } };
};

declare module "hono" {
  interface ContextVariableMap {
    user: { id: string; email: string; name: string; image?: string | null };
  }
}

const app = new Hono<AppEnv>();

app.onError((err, c) => {
  console.error("[worker error]", err);
  return c.json({ error: "internal_error", message: err instanceof Error ? err.message : String(err) }, 500);
});

app.use("*", async (c, next) => {
  c.set("auth", createAuth(c.env));
  await next();
});

// --- Pageview stats (fire-and-forget, after the response is ready) ---
// Records HTML page renders only: GET, 2xx, text/html, non-bot UA.
// Skips API, covers/assets, healthz, discovery and text/xml endpoints.
const STAT_SKIP_PATHS = [
  "/api/",
  "/admin",
  "/covers/",
  "/healthz",
  "/favicon",
  "/sitemap.xml",
  "/robots.txt",
  "/llms.txt",
  "/.well-known/",
];

app.use("*", async (c, next) => {
  await next();
  try {
    const res = c.res;
    if (!res || c.req.method !== "GET") return;
    if (res.status < 200 || res.status >= 300) return;
    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("text/html")) return;
    const path = new URL(c.req.url).pathname;
    if (STAT_SKIP_PATHS.some((p) => path.startsWith(p))) return;
    const ua = c.req.header("user-agent") || "";
    if (isBotUserAgent(ua)) return;
    const ip = c.req.header("cf-connecting-ip") || "unknown";
    const host = c.req.header("host") || "";
    const referer = c.req.header("referer") || null;
    // In Workers the visitor country is on the CF properties object, not a
    // request header (cf-ipcountry is only added on the way to origins).
    // Keep the header as a fallback (local dev / tests can set it).
    const cf = (c.req.raw as Request & { cf?: { country?: string } }).cf;
    const country = cf?.country || c.req.header("cf-ipcountry") || null;
    c.executionCtx.waitUntil(recordPageview(c.env, { ip, host, path, referer, country }));
  } catch {
    // stats must never break a request
  }
});

// --- Subdomain hosting: <sub>.hosthtml.online serves a user's page ---
// MUST be registered before the concrete routes (/, /app, /p/:id, ...), else
// a request to the subdomain's "/" path would match the landing route first
// and the subdomain would never be resolved. This middleware intercepts only
// requests whose host is a real subdomain of hosthtml.online; anything else
// falls through to the normal routes.
const notFoundHtml = () =>
  "<!doctype html><html><head><meta charset='utf-8'/><title>Not found</title></head><body style='font-family:sans-serif;text-align:center;padding:60px 20px'><h1>404</h1><p>This page does not exist or is private.</p><p><a href='https://hosthtml.online/'>← hosthtml.online</a></p></body></html>";

/** Render a user's profile page from their public pages. */
async function renderUserProfile(c: import("hono").Context<AppEnv>, subdomain: string) {
  const db = getDb(c.env);
  const userRow = await db.select().from(schema.user).where(eq(schema.user.subdomain, subdomain)).get();
  if (!userRow) return null;
  const pages = await db
    .select()
    .from(schema.page)
    .where(eq(schema.page.userId, userRow.id))
    .all();
  const now = Date.now();
  const pubPages: PublicPage[] = pages
    .filter((p) => p.isPublic && !p.passwordHash && (!p.expiresAt || p.expiresAt > now))
    .map((p) => ({
      id: p.id,
      title: p.title,
      subdomain: p.subdomain,
      cover: p.cover,
      description: p.description,
      updatedAt: p.updatedAt,
      slug: p.slug,
    }));
  return c.html(renderProfile({ name: userRow.name, image: userRow.image, subdomain, pages: pubPages }));
}

type PageRow = typeof schema.page.$inferSelect;

/**
 * Serve a public hosted page after checking the Pro link controls:
 * expired → 410 page; password-protected → unlock form (POST same URL unlocks
 * and sets a signed cookie bound to this password hash).
 */
async function guardedPageResponse(c: Context<AppEnv>, row: PageRow): Promise<Response> {
  const state = await pageLockState(c.env, c.req.raw, row);
  const lang = wantsZh(c.req.raw) ? "zh" : "en";
  if (state === "expired") return c.html(renderExpiredPage(lang), 410);
  const url = new URL(c.req.url);
  if (state === "locked") {
    if (c.req.method === "POST") {
      const form = await c.req.parseBody().catch(() => ({}) as Record<string, unknown>);
      const pw = typeof form.pw === "string" ? form.pw : "";
      if (row.passwordHash && (await hashPagePassword(row.id, pw)) === row.passwordHash) {
        const token = await unlockToken(c.env, row.id, row.passwordHash);
        const nowSec = Math.floor(Date.now() / 1000);
        const until = row.expiresAt ? Math.floor(row.expiresAt / 1000) : nowSec + 7 * 86400;
        const maxAge = Math.max(60, Math.min(7 * 86400, until - nowSec));
        return new Response(null, {
          status: 303,
          headers: {
            Location: url.pathname + url.search,
            "Set-Cookie": `${unlockCookieName(row.id)}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`,
            "Cache-Control": "no-store",
          },
        });
      }
      return c.html(renderPasswordPage({ title: row.title, lang, error: true }), 401);
    }
    return c.html(renderPasswordPage({ title: row.title, lang }), 401);
  }
  if (c.req.method === "POST") {
    return new Response(null, { status: 303, headers: { Location: url.pathname + url.search } });
  }
  const html = (await getHtml(c.env, row.path)) ?? "<h1>(empty)</h1>";
  return c.html(injectGtm(html));
}

app.use("*", async (c, next) => {
  try {
    const host = c.req.header("host") || "";
    if (!host.endsWith(".hosthtml.online")) return next(); // bare domain — normal routes
    const prefix = host.slice(0, -".hosthtml.online".length);
    if (!prefix) return next();

    const db = getDb(c.env);
    const url = new URL(c.req.url);
    const path = url.pathname;

    // 0) Assets + covers + API + discovery never belong to a subdomain page.
    //    Let them fall through to the main routes so e.g. /covers/:id works.
    if (
      path === "/covers/" ||
      path.startsWith("/covers/") ||
      path.startsWith("/api/") ||
      path === "/healthz" ||
      path === "/auth.md" ||
      path.startsWith("/.well-known/")
    ) {
      return next();
    }

    // 1) A page-level subdomain: <pageSub>.hosthtml.online serves that page.
    const pageRow = await db.select().from(schema.page).where(eq(schema.page.subdomain, prefix)).get();
    if (pageRow && pageRow.isPublic) {
      return guardedPageResponse(c, pageRow);
    }

    // 2) A user-level subdomain: <userSub>.hosthtml.online.
    //    - "/" -> the user's profile page
    //    - "/<slug>" -> that user's page with the given slug
    const userRow = await db.select().from(schema.user).where(eq(schema.user.subdomain, prefix)).get();
    if (userRow) {
      if (path === "/" || path === "") {
        const prof = await renderUserProfile(c, prefix);
        if (prof) return prof;
      }
      // A /p/:id path under a user subdomain.
      const pMatch = path.match(/^\/p\/([^/]+)/);
      if (pMatch) {
        const pid = pMatch[1];
        const pp = await db.select().from(schema.page).where(eq(schema.page.id, pid)).get();
        if (pp && pp.userId === userRow.id && pp.isPublic) {
          return guardedPageResponse(c, pp);
        }
      }
      // Try a page under this user by slug (or by its own page subdomain).
      const slugPath = decodeURIComponent(path.replace(/^\//, "").replace(/\/$/, ""));
      if (slugPath && !slugPath.startsWith("p/")) {
        const userPages = await db
          .select()
          .from(schema.page)
          .where(eq(schema.page.userId, userRow.id))
          .all();
        // Match by slug OR by the page's own subdomain, any public page.
        const match = userPages.find(
          (p) => p.isPublic && (p.slug === slugPath || p.subdomain === slugPath),
        );
        if (match) {
          return guardedPageResponse(c, match);
        }
      }
    }

    return c.html(notFoundHtml(), 404);
  } catch (e) {
    console.error("[subdomain mw error]", e);
    return c.json({ error: "subdomain_mw", message: e instanceof Error ? e.message : String(e), stack: e instanceof Error ? e.stack : undefined }, 500);
  }
});

// --- Health check ---
app.get("/healthz", (c) =>
  c.json({
    ok: true,
    env: {
      BETTER_AUTH_URL: !!c.env.BETTER_AUTH_URL,
      BETTER_AUTH_SECRET: !!c.env.BETTER_AUTH_SECRET,
      GOOGLE_CLIENT_ID: !!c.env.GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET: !!c.env.GOOGLE_CLIENT_SECRET,
      hasDB: !!c.env.DB,
      hasBucket: !!c.env.HTML_BUCKET,
    },
  }),
);

// --- Better Auth handler at /api/auth/* ---
app.all("/api/auth/*", async (c) => c.get("auth").handler(c.req.raw));

// --- App API ---
app.route("/api", createApi((env) => createAuth(env)));
// API key management (session auth, mounted under /api/keys/*).
app.route("/api", createKeysRouter((env) => createAuth(env)));
// Public REST API (Bearer-token auth, mounted under /api/v1/*).
app.route("/api/v1", createV1Api());

// --- Pages ---
// Home: render the landing page plus a paginated list of public pages.
app.get("/", async (c) => {
  const perPage = 30;
  const page = Math.max(1, parseInt(c.req.query("page") || "1", 10) || 1);
  const offset = (page - 1) * perPage;
  const q = (c.req.query("q") || "").trim().slice(0, 60);
  const db = getDb(c.env);
  // Optional search on title OR description (case-insensitive via LIKE).
  const searchCond = q
    ? or(like(schema.page.title, `%${q}%`), like(schema.page.description, `%${q}%`))
    : undefined;
  // Public listings skip expired and password-protected pages (Pro controls).
  const now = Date.now();
  const baseWhere = and(
    eq(schema.page.isPublic, true),
    isNull(schema.page.passwordHash),
    or(isNull(schema.page.expiresAt), gt(schema.page.expiresAt, now)),
  )!;
  const rows = await db
    .select()
    .from(schema.page)
    .where(searchCond ? and(baseWhere, searchCond) : baseWhere)
    .orderBy(schema.page.updatedAt)
    .limit(perPage)
    .offset(offset)
    .all();
  const total = await db
    .select({ id: schema.page.id })
    .from(schema.page)
    .where(searchCond ? and(baseWhere, searchCond) : baseWhere)
    .all();
  const totalPages = Math.max(1, Math.ceil(total.length / perPage));
  return c.html(
    renderLanding({
      pages: rows.map((p) => ({
        id: p.id,
        title: p.title,
        subdomain: p.subdomain,
        cover: p.cover,
        description: p.description,
        updatedAt: p.updatedAt,
        slug: p.slug,
      })),
      page,
      totalPages,
      q,
      lang: c.req.query("lang") === "zh" ? "zh" : "en",
    }),
  );
});

app.get("/app", (c) => c.html(renderApp({ path: "/app", lang: c.req.query("lang") === "zh" ? "zh" : "en" })));
app.get("/app/editor", (c) => c.html(renderApp({ path: "/app/editor", lang: c.req.query("lang") === "zh" ? "zh" : "en" })));
app.get("/profile", (c) => c.html(renderApp({ path: "/profile", lang: c.req.query("lang") === "zh" ? "zh" : "en" })));

// --- API docs (public) ---
app.get("/docs", (c) => c.html(renderDocs({ lang: c.req.query("lang") === "zh" ? "zh" : "en" })));
app.get("/docs/", (c) => c.redirect("/docs", 301));

// --- About & Contact (public, bilingual) ---
app.get("/about", (c) => c.html(renderAbout({ lang: c.req.query("lang") === "zh" ? "zh" : "en" })));
app.get("/about/", (c) => c.redirect("/about", 301));
app.get("/contact", (c) => c.html(renderContact({ lang: c.req.query("lang") === "zh" ? "zh" : "en" })));
app.get("/contact/", (c) => c.redirect("/contact", 301));

// --- Cover image: served from R2 (page id -> its cover). ---
app.get("/covers/:id", async (c) => {
  const id = c.req.param("id");
  const db = getDb(c.env);
  const row = await db.select().from(schema.page).where(eq(schema.page.id, id)).get();
  if (!row || !row.cover) return c.notFound();
  const cover = await getCover(c.env, row.cover);
  if (!cover) return c.notFound();
  return new Response(cover.body, {
    status: 200,
    headers: {
      "Content-Type": cover.contentType,
      "Cache-Control": "public, max-age=86400",
    },
  });
});

// --- Public open page: serve the hosted HTML directly if public ---
// If the page is private, we return a minimal 404-ish HTML instead of leaking.
app.get("/p/:id", async (c) => {
  const id = c.req.param("id");
  const db = getDb(c.env);
  const row = await db.select().from(schema.page).where(eq(schema.page.id, id)).get();
  if (!row || !row.isPublic) {
    return c.html(
      "<!doctype html><html><head><meta charset='utf-8'/><title>Not found</title></head><body style='font-family:sans-serif;text-align:center;padding:60px 20px'><h1>404</h1><p>This page does not exist or is private.</p><p><a href='/'>← HostHTML</a></p></body></html>",
      404,
    );
  }
  return guardedPageResponse(c, row);
});
// Password unlock: the lock form POSTs to the same URL; on success we redirect
// back to the GET (303) with a signed cookie.
app.post("/p/:id", async (c) => {
  const id = c.req.param("id");
  const db = getDb(c.env);
  const row = await db.select().from(schema.page).where(eq(schema.page.id, id)).get();
  if (!row || !row.isPublic) return c.text("Not found", 404);
  return guardedPageResponse(c, row);
});

// --- Admin: JSON API at /api/admin/stats, HTML dashboard at /admin ---
// Access: a signed-in Google account whose email is in ADMIN_EMAILS (comma
// separated), or — for the API only, when the optional ADMIN_TOKEN secret is
// configured — a matching `x-admin-token` header / ?key=.
function adminEmails(env: Env): string[] {
  return (env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

async function sessionEmail(c: { get: (k: "auth") => ReturnType<typeof createAuth>; req: { raw: Request } }): Promise<string> {
  try {
    const session = await c.get("auth").api.getSession({ headers: c.req.raw.headers });
    return (session?.user?.email || "").toLowerCase();
  } catch {
    return "";
  }
}

app.get("/api/admin/stats", async (c) => {
  const token = c.req.header("x-admin-token") || c.req.query("key") || "";
  const tokenOk = !!c.env.ADMIN_TOKEN && token === c.env.ADMIN_TOKEN;
  if (!tokenOk) {
    const email = await sessionEmail(c);
    if (!email || !adminEmails(c.env).includes(email)) {
      return c.json({ error: "unauthorized" }, 401);
    }
  }
  const days = Math.min(180, Math.max(1, parseInt(c.req.query("days") || "30", 10) || 30));
  return c.json(await getStats(c.env, days));
});

// Human dashboard. Non-admins see a sign-in gate (200, not 401 — it's a page).
app.get("/admin", async (c) => {
  const lang = c.req.query("lang") === "zh" ? "zh" : "en";
  const email = await sessionEmail(c);
  const isAdmin = !!email && adminEmails(c.env).includes(email);
  const days = Math.min(180, Math.max(1, parseInt(c.req.query("days") || "30", 10) || 30));
  const stats = isAdmin ? await getStats(c.env, days) : null;
  const demand = isAdmin ? await getDemandSummary(c.env) : null;
  return c.html(renderAdmin({ lang, admin: isAdmin, stats, demand }));
});

// Manually set a user's plan (no billing integration yet): admin session or
// x-admin-token. Body: { email, plan: "free" | "pro" }.
app.post("/api/admin/set-plan", async (c) => {
  const token = c.req.header("x-admin-token") || c.req.query("key") || "";
  const tokenOk = !!c.env.ADMIN_TOKEN && token === c.env.ADMIN_TOKEN;
  if (!tokenOk) {
    const email = await sessionEmail(c);
    if (!email || !adminEmails(c.env).includes(email)) {
      return c.json({ error: "unauthorized" }, 401);
    }
  }
  const body = (await c.req.json().catch(() => null)) as { email?: unknown; plan?: unknown } | null;
  const target = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const plan = body?.plan === "pro" ? "pro" : body?.plan === "free" ? "free" : "";
  if (!target || !plan) return c.json({ error: "bad_request", message: "email and plan ('free'|'pro') are required" }, 400);
  const db = getDb(c.env);
  const userRow = await db.select().from(schema.user).where(eq(schema.user.email, target)).get();
  if (!userRow) return c.json({ error: "not_found", message: "no user with that email" }, 404);
  await db.update(schema.user).set({ plan }).where(eq(schema.user.id, userRow.id));
  return c.json({ ok: true, id: userRow.id, email: target, plan });
});

// JSON view of the demand probe (stats button clicks / stats API fetches).
app.get("/api/admin/demand", async (c) => {
  const token = c.req.header("x-admin-token") || c.req.query("key") || "";
  const tokenOk = !!c.env.ADMIN_TOKEN && token === c.env.ADMIN_TOKEN;
  if (!tokenOk) {
    const email = await sessionEmail(c);
    if (!email || !adminEmails(c.env).includes(email)) {
      return c.json({ error: "unauthorized" }, 401);
    }
  }
  return c.json(await getDemandSummary(c.env));
});

// Users list: every real user + how many pages they own.
app.get("/admin/users", async (c) => {
  const lang = c.req.query("lang") === "zh" ? "zh" : "en";
  const email = await sessionEmail(c);
  const isAdmin = !!email && adminEmails(c.env).includes(email);
  const q = (c.req.query("q") || "").trim().slice(0, 80);
  const users = isAdmin ? await listAdminUsers(c.env, { q }) : undefined;
  return c.html(renderAdminUsers({ lang, admin: isAdmin, users, q }));
});
app.get("/admin/users/", (c) => c.redirect("/admin/users", 301));

// Agents list: self-registered agents + their page counts.
app.get("/admin/agents", async (c) => {
  const lang = c.req.query("lang") === "zh" ? "zh" : "en";
  const email = await sessionEmail(c);
  const isAdmin = !!email && adminEmails(c.env).includes(email);
  const agents = isAdmin ? await listAdminAgents(c.env) : undefined;
  return c.html(renderAdminAgents({ lang, admin: isAdmin, agents }));
});
app.get("/admin/agents/", (c) => c.redirect("/admin/agents", 301));

// Pages list: all hosted documents with size, sortable by size/updated/created/title.
app.get("/admin/pages", async (c) => {
  const lang = c.req.query("lang") === "zh" ? "zh" : "en";
  const email = await sessionEmail(c);
  const isAdmin = !!email && adminEmails(c.env).includes(email);
  const list = isAdmin
    ? await listAdminPages(c.env, {
        sort: c.req.query("sort"),
        dir: c.req.query("dir"),
        page: parseInt(c.req.query("page") || "1", 10) || 1,
        perPage: parseInt(c.req.query("per") || "50", 10) || 50,
        q: (c.req.query("q") || "").trim().slice(0, 80),
        user: (c.req.query("user") || "").trim().slice(0, 80),
      })
    : undefined;
  return c.html(renderAdminPages({ lang, admin: isAdmin, list }));
});
app.get("/admin/pages/", (c) => c.redirect("/admin/pages", 301));

// Traffic analytics: JSON API (session or optional token) + HTML page.
app.get("/api/admin/traffic", async (c) => {
  const token = c.req.header("x-admin-token") || c.req.query("key") || "";
  const tokenOk = !!c.env.ADMIN_TOKEN && token === c.env.ADMIN_TOKEN;
  if (!tokenOk) {
    const email = await sessionEmail(c);
    if (!email || !adminEmails(c.env).includes(email)) {
      return c.json({ error: "unauthorized" }, 401);
    }
  }
  const days = Math.min(180, Math.max(1, parseInt(c.req.query("days") || "30", 10) || 30));
  return c.json(await getTraffic(c.env, days));
});

app.get("/admin/traffic", async (c) => {
  const lang = c.req.query("lang") === "zh" ? "zh" : "en";
  const email = await sessionEmail(c);
  const isAdmin = !!email && adminEmails(c.env).includes(email);
  const days = Math.min(180, Math.max(1, parseInt(c.req.query("days") || "30", 10) || 30));
  const data = isAdmin ? await getTraffic(c.env, days) : null;
  return c.html(renderTraffic({ lang, admin: isAdmin, data }));
});
app.get("/admin/traffic/", (c) => c.redirect("/admin/traffic", 301));

// Old JSON path: send browsers to the dashboard.
app.get("/admin/stats", (c) => {
  const days = c.req.query("days");
  return c.redirect(`/admin${days ? `?days=${encodeURIComponent(days)}` : ""}`, 302);
});

// --- Agent / OAuth discovery (Auth.md + Protected Resource Metadata) ---

// RFC 9728 OAuth Protected Resource Metadata describing /api/v1.
app.get("/.well-known/oauth-protected-resource", (c) =>
  c.json(renderProtectedResourceMetadata(), 200, {
    "Content-Type": "application/json",
    "Cache-Control": "public, max-age=3600",
  }),
);

// Auth.md: self-contained agent registration & authentication doc.
app.get("/auth.md", (c) =>
  c.body(renderAuthMd(), 200, {
    "Content-Type": "text/markdown; charset=utf-8",
    "Cache-Control": "public, max-age=3600",
  }),
);

// --- SEO static resources ---

// sitemap.xml: home + all public pages (discovered from D1 at request time).
app.get("/sitemap.xml", async (c) => {
  const db = getDb(c.env);
  const now = Date.now();
  const rows = await db
    .select()
    .from(schema.page)
    .where(
      and(
        eq(schema.page.isPublic, true),
        isNull(schema.page.passwordHash),
        or(isNull(schema.page.expiresAt), gt(schema.page.expiresAt, now)),
      ),
    )
    .all();
  const urls: string[] = [`${SITE_URL}/`, `${SITE_URL}/docs`, `${SITE_URL}/about`, `${SITE_URL}/contact`, `${SITE_URL}/auth.md`];
  for (const r of rows) {
    urls.push(
      `<url><loc>${SITE_URL}/p/${r.id}</loc><lastmod>${new Date(r.updatedAt).toISOString()}</lastmod><changefreq>monthly</changefreq></url>`,
    );
    if (r.subdomain) {
      urls.push(
        `<url><loc>https://${r.subdomain}.hosthtml.online</loc><lastmod>${new Date(r.updatedAt).toISOString()}</lastmod><changefreq>monthly</changefreq></url>`,
      );
    }
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${urls.map((u) => `<url>${u}</url>`).join("\n  ")}
</urlset>`;
  return c.body(xml, 200, { "Content-Type": "application/xml; charset=utf-8" });
});

app.get("/robots.txt", (c) => {
  const body = `User-agent: *
Allow: /
Disallow: /app
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap.xml
`;
  return c.body(body, 200, { "Content-Type": "text/plain; charset=utf-8" });
});

app.get("/llms.txt", (c) => {
  const body = `# HostHTML

> Free HTML hosting & sharing. Upload, edit and publish HTML pages — keep them private or share publicly.

## Pages
- [Home](https://hosthtml.online/): The HostHTML landing page. Free HTML hosting, editor and sharing. No server setup.
- [App](https://hosthtml.online/app): Sign in with Google to create, edit, publish or privatize your hosted HTML pages.
- [API Docs](https://hosthtml.online/docs): REST API for programmatic page management (Bearer-token auth at /api/v1/*).
- Page stats (beta): GET https://hosthtml.online/api/v1/pages/:id/stats (Bearer auth) returns minimal visit counts (pv, uv, pv7) for one of your pages.

## How it works
HostHTML lets you upload HTML content and host it at a public URL (/p/:id). Pages can be public or private. No server configuration required.
Programmatic access is available at /api/v1/* with a Bearer token created from the profile page.

_This file is intended for LLMs / AI agents._
`;
  return c.body(body, 200, { "Content-Type": "text/plain; charset=utf-8" });
});

export default app;
