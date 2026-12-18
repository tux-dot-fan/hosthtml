/**
 * Traffic analytics for the admin dashboard: per-page daily visits, referrer
 * sources (direct / internal / search / social / ai / referral), top pages.
 * Read-only; callers must have verified the admin session.
 */
import { and, desc, gte, isNotNull, sql } from "drizzle-orm";
import { getDb } from "../db";
import * as schema from "../db/schema";
import type { Env } from "../env";
import { SOURCE_KEYS, type SourceKey } from "./referrer";
import { utcDate } from "./stats";

const num = (v: unknown): number => (typeof v === "number" ? v : Number(v) || 0);

export interface TrafficPageRow {
  host: string;
  path: string;
  /** Human label: hosted page title, or a static route name. */
  title: string;
  /** Link to the page when it is a hosted page (null for site pages). */
  href: string | null;
  pv: number;
  uv: number;
}

export interface TrafficDaily {
  date: string;
  pv: number;
  uv: number;
  pages: TrafficPageRow[];
}

export interface TrafficCountry {
  /** ISO 3166-1 alpha-2, or "unknown" for rows without country info. */
  code: string;
  pv: number;
  uv: number;
  share: number;
}

export interface TrafficData {
  range: { days: number; from: string; to: string };
  totals: { pv: number; uv: number; pages: number };
  sources: { source: SourceKey; pv: number; uv: number; share: number }[];
  countries: TrafficCountry[];
  referrers: { host: string; source: SourceKey; pv: number; uv: number }[];
  pages: TrafficPageRow[];
  daily: TrafficDaily[];
}

const SITE = "hosthtml.online";
const STATIC_LABELS: Record<string, string> = {
  "/": "Home",
  "/app": "App",
  "/app/editor": "Editor",
  "/profile": "Profile",
  "/docs": "Docs",
  "/about": "About",
  "/contact": "Contact",
};

interface Resolver {
  (host: string, path: string): { title: string; href: string | null };
}

async function buildResolver(env: Env): Promise<Resolver> {
  const db = getDb(env);
  const pages = await db
    .select({
      id: schema.page.id,
      title: schema.page.title,
      slug: schema.page.slug,
      subdomain: schema.page.subdomain,
      userId: schema.page.userId,
    })
    .from(schema.page)
    .all();
  const users = await db
    .select({ id: schema.user.id, subdomain: schema.user.subdomain })
    .from(schema.user)
    .all();

  const byId = new Map<string, { title: string; slug: string }>();
  const bySubdomain = new Map<string, { title: string; userId: string }>();
  const byUser = new Map<string, { title: string; slug: string; subdomain: string | null }[]>();
  for (const p of pages) {
    byId.set(p.id, { title: p.title, slug: p.slug });
    if (p.subdomain) bySubdomain.set(p.subdomain.toLowerCase(), { title: p.title, userId: p.userId });
    const list = byUser.get(p.userId) ?? [];
    list.push({ title: p.title, slug: p.slug, subdomain: p.subdomain });
    byUser.set(p.userId, list);
  }
  const userSubOwner = new Map<string, string>();
  for (const u of users) {
    if (u.subdomain) userSubOwner.set(u.subdomain.toLowerCase(), u.id);
  }

  return (rawHost, rawPath) => {
    const host = (rawHost || "").toLowerCase().replace(/:\d+$/, "");
    let path = rawPath || "/";
    try {
      path = decodeURIComponent(path);
    } catch {
      /* keep raw */
    }

    // Main site: /p/:id or a static route.
    if (host === SITE || host === `www.${SITE}`) {
      if (path.startsWith("/p/")) {
        const id = path.slice(3).split("/")[0];
        const p = byId.get(id);
        return { title: p ? p.title || "(untitled)" : `/p/${id}`, href: `/p/${id}` };
      }
      return { title: STATIC_LABELS[path] ?? path, href: null };
    }

    // Subdomain: <prefix>.hosthtml.online
    if (host.endsWith(`.${SITE}`)) {
      const prefix = host.slice(0, -(SITE.length + 1));
      const pageSub = bySubdomain.get(prefix);
      if (pageSub) return { title: pageSub.title || "(untitled)", href: `https://${host}${path}` };
      const owner = userSubOwner.get(prefix);
      if (owner) {
        const slug = path.replace(/^\//, "").replace(/\/$/, "");
        const owned = byUser.get(owner) ?? [];
        if (!slug) return { title: `${prefix} · profile`, href: `https://${host}/` };
        const p = owned.find((x) => x.slug === slug || (x.subdomain && x.subdomain.toLowerCase() === slug.toLowerCase()));
        if (p) return { title: p.title || "(untitled)", href: `https://${host}${path}` };
      }
      return { title: `${prefix}${path === "/" ? "" : path}`, href: `https://${host}${path}` };
    }

    // Custom host (not currently expected) — show as-is.
    return { title: `${host}${path}`, href: null };
  };
}

/** Per-page daily traffic and referrer source breakdown for the last N days. */
export async function getTraffic(env: Env, days = 30): Promise<TrafficData> {
  const db = getDb(env);
  const now = Date.now();
  const from = utcDate(now - (days - 1) * 86400000);
  const to = utcDate(now);
  const pv = schema.pageview;
  const inRange = gte(pv.date, from);

  // --- Totals ---
  const [tot] = await db
    .select({
      pv: sql<number>`count(*)`,
      uv: sql<number>`count(distinct ${pv.visitor})`,
      pages: sql<number>`count(distinct ${pv.host} || char(10) || ${pv.path})`,
    })
    .from(pv)
    .where(inRange)
    .all();
  const totalPv = num(tot?.pv);
  const totalUv = num(tot?.uv);

  // --- Sources (old rows without `source` are "unknown") ---
  const srcRows = await db
    .select({
      source: sql<string>`coalesce(${pv.source}, 'unknown')`,
      pv: sql<number>`count(*)`,
      uv: sql<number>`count(distinct ${pv.visitor})`,
    })
    .from(pv)
    .where(inRange)
    .groupBy(sql`coalesce(${pv.source}, 'unknown')`)
    .all();
  const srcMap = new Map<string, { pv: number; uv: number }>();
  for (const r of srcRows) srcMap.set(r.source, { pv: num(r.pv), uv: num(r.uv) });
  const sources = SOURCE_KEYS.map((k) => {
    const v = srcMap.get(k) ?? { pv: 0, uv: 0 };
    return { source: k, pv: v.pv, uv: v.uv, share: totalPv > 0 ? v.pv / totalPv : 0 };
  }).filter((s) => s.pv > 0);

  // --- Countries (old rows / edge-unknown become "unknown") ---
  const countryRows = await db
    .select({
      code: sql<string>`coalesce(${pv.country}, 'unknown')`,
      pv: sql<number>`count(*)`,
      uv: sql<number>`count(distinct ${pv.visitor})`,
    })
    .from(pv)
    .where(inRange)
    .groupBy(sql`coalesce(${pv.country}, 'unknown')`)
    .orderBy(desc(sql`count(*)`))
    .all();
  const countries: TrafficCountry[] = countryRows.map((r) => {
    const v = num(r.pv);
    return { code: r.code === "unknown" ? "unknown" : String(r.code).toUpperCase(), pv: v, uv: num(r.uv), share: totalPv > 0 ? v / totalPv : 0 };
  });

  // --- Top referring hosts (external only) ---
  const refRows = await db
    .select({
      host: pv.refHost,
      source: sql<string>`coalesce(${pv.source}, 'unknown')`,
      pv: sql<number>`count(*)`,
      uv: sql<number>`count(distinct ${pv.visitor})`,
    })
    .from(pv)
    .where(and(inRange, isNotNull(pv.refHost)))
    .groupBy(pv.refHost, sql`coalesce(${pv.source}, 'unknown')`)
    .orderBy(desc(sql`count(*)`))
    .limit(20)
    .all();
  const referrers = refRows
    .filter((r) => r.host)
    .map((r) => ({
      host: String(r.host),
      source: (SOURCE_KEYS as string[]).includes(r.source) ? (r.source as SourceKey) : "referral",
      pv: num(r.pv),
      uv: num(r.uv),
    }));

  // --- Page totals in range ---
  const pageRows = await db
    .select({
      host: pv.host,
      path: pv.path,
      pv: sql<number>`count(*)`,
      uv: sql<number>`count(distinct ${pv.visitor})`,
    })
    .from(pv)
    .where(inRange)
    .groupBy(pv.host, pv.path)
    .orderBy(desc(sql`count(*)`))
    .limit(40)
    .all();

  // --- Per day + page ---
  const dpRows = await db
    .select({
      date: pv.date,
      host: pv.host,
      path: pv.path,
      pv: sql<number>`count(*)`,
      uv: sql<number>`count(distinct ${pv.visitor})`,
    })
    .from(pv)
    .where(inRange)
    .groupBy(pv.date, pv.host, pv.path)
    .orderBy(desc(pv.date), desc(sql`count(*)`))
    .all();

  // --- Per day totals ---
  const dayRows = await db
    .select({
      date: pv.date,
      pv: sql<number>`count(*)`,
      uv: sql<number>`count(distinct ${pv.visitor})`,
    })
    .from(pv)
    .where(inRange)
    .groupBy(pv.date)
    .orderBy(desc(pv.date))
    .all();

  const label = await buildResolver(env);

  const pages: TrafficPageRow[] = pageRows.map((r) => {
    const l = label(r.host, r.path);
    return { host: r.host, path: r.path, title: l.title, href: l.href, pv: num(r.pv), uv: num(r.uv) };
  });

  const byDate = new Map<string, TrafficPageRow[]>();
  for (const r of dpRows) {
    const l = label(r.host, r.path);
    const list = byDate.get(r.date) ?? [];
    list.push({ host: r.host, path: r.path, title: l.title, href: l.href, pv: num(r.pv), uv: num(r.uv) });
    byDate.set(r.date, list);
  }
  const daily: TrafficDaily[] = dayRows.map((d) => ({
    date: d.date,
    pv: num(d.pv),
    uv: num(d.uv),
    pages: (byDate.get(d.date) ?? []).slice(0, 20),
  }));

  return {
    range: { days, from, to },
    totals: { pv: totalPv, uv: totalUv, pages: num(tot?.pages) },
    sources,
    countries,
    referrers,
    pages,
    daily,
  };
}

