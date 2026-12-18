/**
 * Minimal per-page stats + demand-probe events for the "paid analytics" probe.
 *
 * Very simple on purpose: total PV, UV and last-7-day PV for one page.
 * Demand events are stored in `stats_demand` (migrations/0010) so we can count
 * how many users click the button and how many agents fetch stats.
 */
import { and, desc, eq, like, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "../db";
import * as schema from "../db/schema";
import type { Env } from "../env";
import { utcDate } from "./stats";

const SITE = "hosthtml.online";

export type DemandKind = "user_stats_click" | "user_api_stats_fetch" | "agent_stats_fetch";

export interface SimplePageStats {
  /** Visits in the retention window (all recorded pageviews). */
  pv: number;
  /** Distinct visitors (IP-based, approximate). */
  uv: number;
  /** Visits in the last 7 days (incl. today, UTC). */
  pv7: number;
}

function pageviewWhere(page: { id: string; subdomain: string | null; slug: string }, userSub: string | null): SQL {
  const parts: SQL[] = [and(eq(schema.pageview.host, SITE), eq(schema.pageview.path, `/p/${page.id}`))!];
  if (page.subdomain) {
    parts.push(eq(schema.pageview.host, `${page.subdomain.toLowerCase()}.${SITE}`));
  }
  if (userSub) {
    const host = `${userSub.toLowerCase()}.${SITE}`;
    parts.push(
      and(
        eq(schema.pageview.host, host),
        or(
          eq(schema.pageview.path, `/p/${page.id}`),
          eq(schema.pageview.path, `/${page.slug}`),
          like(schema.pageview.path, `/${page.slug}/%`),
        ),
      )!,
    );
  }
  return or(...parts)!;
}

/** Total PV / UV and last-7-day PV recorded for a single hosted page. */
export async function getSimplePageStats(
  env: Env,
  page: { id: string; subdomain: string | null; slug: string },
  userSub: string | null,
): Promise<SimplePageStats> {
  const db = getDb(env);
  const since7 = utcDate(Date.now() - 6 * 86400000);
  const pv = schema.pageview;
  const [row] = await db
    .select({
      pv: sql<number>`count(*)`,
      uv: sql<number>`count(distinct ${pv.visitor})`,
      pv7: sql<number>`coalesce(sum(case when ${pv.date} >= ${since7} then 1 else 0 end), 0)`,
    })
    .from(pv)
    .where(pageviewWhere(page, userSub))
    .all();
  return { pv: Number(row?.pv ?? 0) || 0, uv: Number(row?.uv ?? 0) || 0, pv7: Number(row?.pv7 ?? 0) || 0 };
}

/** Record one demand-probe event. Fire-and-forget; never throws. */
export async function recordDemand(
  env: Env,
  ev: {
    kind: DemandKind;
    actorId?: string | null;
    actorKind?: string | null;
    actorLabel?: string | null;
    pageId?: string | null;
    pageTitle?: string | null;
    meta?: string | null;
  },
): Promise<void> {
  try {
    const now = Date.now();
    const db = getDb(env);
    await db.insert(schema.statsDemand).values({
      ts: now,
      date: utcDate(now),
      kind: ev.kind,
      actorId: ev.actorId?.slice(0, 120) ?? null,
      actorKind: ev.actorKind?.slice(0, 20) ?? null,
      actorLabel: ev.actorLabel?.slice(0, 160) ?? null,
      pageId: ev.pageId?.slice(0, 60) ?? null,
      pageTitle: ev.pageTitle?.slice(0, 200) ?? null,
      meta: ev.meta?.slice(0, 300) ?? null,
    });
  } catch (e) {
    console.error("[demand] recordDemand failed", e);
  }
}

/**
 * Record a batch of demand events in as few statements as possible.
 * D1 caps bound parameters per query (100), so rows go in chunks of 10.
 */
export async function recordDemandBatch(
  env: Env,
  events: Array<{
    ts: number;
    kind: DemandKind;
    actorId?: string | null;
    actorKind?: string | null;
    actorLabel?: string | null;
    pageId?: string | null;
    pageTitle?: string | null;
    meta?: string | null;
  }>,
): Promise<number> {
  if (!events.length) return 0;
  const db = getDb(env);
  const rows = events.map((ev) => ({
    ts: ev.ts,
    date: utcDate(ev.ts),
    kind: ev.kind,
    actorId: ev.actorId?.slice(0, 120) ?? null,
    actorKind: ev.actorKind?.slice(0, 20) ?? null,
    actorLabel: ev.actorLabel?.slice(0, 160) ?? null,
    pageId: ev.pageId?.slice(0, 60) ?? null,
    pageTitle: ev.pageTitle?.slice(0, 200) ?? null,
    meta: ev.meta?.slice(0, 300) ?? null,
  }));
  let accepted = 0;
  try {
    for (let i = 0; i < rows.length; i += 10) {
      await db.insert(schema.statsDemand).values(rows.slice(i, i + 10));
      accepted += Math.min(10, rows.length - i);
    }
  } catch (e) {
    console.error("[demand] recordDemandBatch failed", e);
  }
  return accepted;
}

export interface DemandSummary {
  userClicks: number;
  userClickers: number;
  clickedPages: number;
  agentFetches: number;
  agentFetchers: number;
  userApiFetches: number;
  userApiFetchers: number;
  total: number;
  recent: {
    ts: number;
    kind: string;
    actorId: string | null;
    actorKind: string | null;
    actorLabel: string | null;
    pageId: string | null;
    pageTitle: string | null;
    meta: string | null;
  }[];
  daily: { date: string; userClicks: number; agentFetches: number; userApiFetches: number }[];
}

/** Counts + recent events for the demand probe, shown on the admin overview. */
export async function getDemandSummary(env: Env): Promise<DemandSummary> {
  const db = getDb(env);
  const t = schema.statsDemand;

  const byKind = await db
    .select({
      kind: t.kind,
      n: sql<number>`count(*)`,
      actors: sql<number>`count(distinct ${t.actorId})`,
      pages: sql<number>`count(distinct ${t.pageId})`,
    })
    .from(t)
    .groupBy(t.kind)
    .all();

  const m = new Map<string, { n: number; actors: number; pages: number }>();
  for (const r of byKind) m.set(r.kind, { n: Number(r.n) || 0, actors: Number(r.actors) || 0, pages: Number(r.pages) || 0 });
  const uc = m.get("user_stats_click") ?? { n: 0, actors: 0, pages: 0 };
  const af = m.get("agent_stats_fetch") ?? { n: 0, actors: 0, pages: 0 };
  const uf = m.get("user_api_stats_fetch") ?? { n: 0, actors: 0, pages: 0 };

  const recent = await db
    .select({
      ts: t.ts,
      kind: t.kind,
      actorId: t.actorId,
      actorKind: t.actorKind,
      actorLabel: t.actorLabel,
      pageId: t.pageId,
      pageTitle: t.pageTitle,
      meta: t.meta,
    })
    .from(t)
    .orderBy(desc(t.ts))
    .limit(25)
    .all();

  const days = await db
    .select({
      date: t.date,
      userClicks: sql<number>`sum(case when ${t.kind} = 'user_stats_click' then 1 else 0 end)`,
      agentFetches: sql<number>`sum(case when ${t.kind} = 'agent_stats_fetch' then 1 else 0 end)`,
      userApiFetches: sql<number>`sum(case when ${t.kind} = 'user_api_stats_fetch' then 1 else 0 end)`,
    })
    .from(t)
    .groupBy(t.date)
    .orderBy(desc(t.date))
    .limit(14)
    .all();

  return {
    userClicks: uc.n,
    userClickers: uc.actors,
    clickedPages: uc.pages,
    agentFetches: af.n,
    agentFetchers: af.actors,
    userApiFetches: uf.n,
    userApiFetchers: uf.actors,
    total: uc.n + af.n + uf.n,
    recent: recent.map((r) => ({
      ts: Number(r.ts) || 0,
      kind: r.kind,
      actorId: r.actorId,
      actorKind: r.actorKind,
      actorLabel: r.actorLabel,
      pageId: r.pageId,
      pageTitle: r.pageTitle,
      meta: r.meta,
    })),
    daily: days.map((d) => ({
      date: d.date,
      userClicks: Number(d.userClicks) || 0,
      agentFetches: Number(d.agentFetches) || 0,
      userApiFetches: Number(d.userApiFetches) || 0,
    })),
  };
}
