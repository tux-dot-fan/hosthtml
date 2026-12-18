// Pageview stats: recording + aggregation. See migrations/0007_add_pageview.sql.
//
// Design notes:
// - One row per HTML page render (GET, 2xx, text/html, non-bot UA).
// - `visitor` = truncated SHA-256(salt + ":" + client IP). No raw IPs stored.
// - UV is COUNT(DISTINCT visitor) per day — approximate (IP-based), good enough
//   for traffic stats without client-side cookies/scripts.
// - Raw rows are pruned to RETENTION_DAYS with a low-probability piggyback
//   DELETE so the table never grows unbounded.

import { and, eq, gte, like, ne, sql } from "drizzle-orm";
import { getDb } from "../db";
import * as schema from "../db/schema";
import type { Env } from "../env";
import { classifyReferrer } from "./referrer";

export const RETENTION_DAYS = 180;
const PRUNE_PROBABILITY = 0.01; // ~1% of recorded pageviews trigger a prune

const BOT_RE =
  /bot|crawl|spider|slurp|headless|lighthouse|uptime|monitor|pingdom|preview|facebookexternalhit|whatsapp|telegram|discordapp|curl|wget|python-requests|go-http|java\/|okhttp|axios|node-fetch|libwww/i;

export function isBotUserAgent(ua: string): boolean {
  return BOT_RE.test(ua);
}

export function utcDate(ts: number): string {
  return new Date(ts).toISOString().slice(0, 10);
}

export async function hashVisitor(ip: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest).slice(0, 16))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** ISO country code from cf-ipcountry; XX/T1/empty become null (unknown). */
export function normalizeCountry(v: string | null | undefined): string | null {
  const c = (v || "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(c) || c === "XX") return null;
  return c;
}

/** Record one pageview. Fire-and-forget (caller uses waitUntil). Never throws. */
export async function recordPageview(
  env: Env,
  info: { ip: string; host: string; path: string; referer?: string | null; country?: string | null },
): Promise<void> {
  try {
    const now = Date.now();
    const visitor = await hashVisitor(info.ip, env.BETTER_AUTH_SECRET);
    const { source, refHost } = classifyReferrer(info.referer ?? null, info.host);
    const db = getDb(env);
    await db.insert(schema.pageview).values({
      ts: now,
      date: utcDate(now),
      visitor,
      host: info.host.slice(0, 120),
      path: info.path.slice(0, 300),
      refHost,
      source,
      country: normalizeCountry(info.country),
    });
    if (Math.random() < PRUNE_PROBABILITY) {
      const cutoff = utcDate(now - RETENTION_DAYS * 86400000);
      await db.run(sql`DELETE FROM pageview WHERE date < ${cutoff}`);
    }
  } catch (e) {
    console.error("[stats] recordPageview failed", e);
  }
}

export type DailyRow = { date: string; pv: number; uv: number; newUsers: number };

export async function getStats(env: Env, days = 30) {
  const db = getDb(env);
  const now = Date.now();
  const from = utcDate(now - (days - 1) * 86400000);
  const to = utcDate(now);

  // Daily PV/UV from the pageview log.
  const dailyPv = await db
    .select({
      date: schema.pageview.date,
      pv: sql<number>`count(*)`,
      uv: sql<number>`count(distinct ${schema.pageview.visitor})`,
    })
    .from(schema.pageview)
    .where(gte(schema.pageview.date, from))
    .groupBy(schema.pageview.date)
    .all();

  // Daily NEW registered users (real users; excludes agent shadow accounts).
  const dailyUsers = await db
    .select({
      date: sql<string>`date(${schema.user.createdAt} / 1000, 'unixepoch')`,
      newUsers: sql<number>`count(*)`,
    })
    .from(schema.user)
    .where(
      and(
        gte(sql`date(${schema.user.createdAt} / 1000, 'unixepoch')`, from),
        ne(schema.user.email, ""),
        like(schema.user.email, "%@%"),
        sql`${schema.user.email} NOT LIKE '%@agent.hosthtml.online'`,
      ),
    )
    .groupBy(sql`date(${schema.user.createdAt} / 1000, 'unixepoch')`)
    .all();

  const pvByDate = new Map(dailyPv.map((r) => [r.date, r]));
  const usersByDate = new Map(dailyUsers.map((r) => [r.date, r]));
  const daily: DailyRow[] = [];
  for (let i = 0; i < days; i++) {
    const date = utcDate(now - (days - 1 - i) * 86400000);
    const pv = pvByDate.get(date);
    const u = usersByDate.get(date);
    daily.push({
      date,
      pv: pv?.pv ?? 0,
      uv: pv?.uv ?? 0,
      newUsers: u?.newUsers ?? 0,
    });
  }

  // Totals.
  const [totalsPv] = await db
    .select({
      pv: sql<number>`count(*)`,
      uv: sql<number>`count(distinct ${schema.pageview.visitor})`,
    })
    .from(schema.pageview)
    .all();
  const [totalsUsers] = await db
    .select({ users: sql<number>`count(*)` })
    .from(schema.user)
    .where(sql`${schema.user.email} NOT LIKE '%@agent.hosthtml.online'`)
    .all();
  const [totalsAgents] = await db
    .select({ agents: sql<number>`count(*)` })
    .from(schema.agent)
    .where(sql`${schema.agent.revokedAt} IS NULL`)
    .all();
  const [totalsPages] = await db
    .select({ pages: sql<number>`count(*)` })
    .from(schema.page)
    .where(eq(schema.page.isPublic, true))
    .all();

  return {
    range: { days, from, to },
    daily,
    totals: {
      pvAllTime: totalsPv?.pv ?? 0,
      uvAllTime: totalsPv?.uv ?? 0,
      users: totalsUsers?.users ?? 0,
      activeAgents: totalsAgents?.agents ?? 0,
      publicPages: totalsPages?.pages ?? 0,
    },
  };
}
