/**
 * Queries for the /admin dashboard pages (users, agents, pages lists).
 * Read-only; all callers must already have verified the admin session.
 */
import { and, eq, like, or, sql, asc, desc, type SQL } from "drizzle-orm";
import { getDb } from "../db";
import * as schema from "../db/schema";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import type { Env } from "../env";

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  subdomain: string | null;
  plan: string;
  createdAt: number;
  pageCount: number;
  totalSize: number;
}

export interface AdminAgentRow {
  id: string;
  name: string;
  email: string | null;
  description: string | null;
  tokenPrefix: string;
  lastUsedAt: number | null;
  createdAt: number;
  revokedAt: number | null;
  pageCount: number;
}

export interface AdminPageRow {
  id: string;
  title: string;
  slug: string;
  subdomain: string | null;
  size: number;
  isPublic: boolean;
  createdAt: number;
  updatedAt: number;
  ownerId: string | null;
  ownerEmail: string | null;
  ownerName: string | null;
}

const num = (v: unknown): number => (typeof v === "number" ? v : Number(v) || 0);

/** Strip LIKE wildcards so user input matches literally. */
function likeText(v: unknown): string {
  return typeof v === "string" ? v.trim().slice(0, 80).replace(/[%_]/g, "") : "";
}

/** Case-insensitive "contains" on a column. */
function contains(col: SQLiteColumn, needle: string): SQL {
  return like(col, `%${needle}%`);
}

/** Real users (agent shadow accounts excluded), newest first, with page counts. */
export async function listAdminUsers(env: Env, opts: { q?: string } = {}): Promise<AdminUserRow[]> {
  const db = getDb(env);
  const q = likeText(opts.q);
  const where: SQL[] = [sql`${schema.user.id} NOT IN (SELECT "id" FROM "agent")`];
  if (q) {
    const m = or(contains(schema.user.name, q), contains(schema.user.email, q));
    if (m) where.push(m);
  }
  const rows = await db
    .select({
      id: schema.user.id,
      name: schema.user.name,
      email: schema.user.email,
      subdomain: schema.user.subdomain,
      plan: schema.user.plan,
      createdAt: schema.user.createdAt,
      pageCount: sql<number>`count(${schema.page.id})`,
      totalSize: sql<number>`coalesce(sum(${schema.page.size}), 0)`,
    })
    .from(schema.user)
    .leftJoin(schema.page, eq(schema.page.userId, schema.user.id))
    .where(and(...where))
    .groupBy(schema.user.id)
    .orderBy(desc(schema.user.createdAt))
    .all();
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    subdomain: r.subdomain ?? null,
    plan: r.plan || "free",
    createdAt: r.createdAt instanceof Date ? r.createdAt.getTime() : num(r.createdAt),
    pageCount: num(r.pageCount),
    totalSize: num(r.totalSize),
  }));
}

/** Self-registered agents with how many pages each one owns. */
export async function listAdminAgents(env: Env): Promise<AdminAgentRow[]> {
  const db = getDb(env);
  const rows = await db
    .select({
      id: schema.agent.id,
      name: schema.agent.name,
      email: schema.agent.email,
      description: schema.agent.description,
      tokenPrefix: schema.agent.tokenPrefix,
      lastUsedAt: schema.agent.lastUsedAt,
      createdAt: schema.agent.createdAt,
      revokedAt: schema.agent.revokedAt,
      pageCount: sql<number>`count(${schema.page.id})`,
    })
    .from(schema.agent)
    .leftJoin(schema.page, eq(schema.page.userId, schema.agent.id))
    .groupBy(schema.agent.id)
    .orderBy(desc(schema.agent.createdAt))
    .all();
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email ?? null,
    description: r.description ?? null,
    tokenPrefix: r.tokenPrefix,
    lastUsedAt: r.lastUsedAt ?? null,
    createdAt: num(r.createdAt),
    revokedAt: r.revokedAt ?? null,
    pageCount: num(r.pageCount),
  }));
}

export type PageSort = "size" | "updated" | "created" | "title";
export type SortDir = "asc" | "desc";

export interface AdminPageQuery {
  sort?: string;
  dir?: string;
  page?: number;
  perPage?: number;
  /** Title / slug search. */
  q?: string;
  /** Owner filter: matches owner name or email (substring). */
  user?: string;
}

export interface AdminPageList {
  rows: AdminPageRow[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  sort: PageSort;
  dir: SortDir;
  /** Echo of the applied filters (sanitized). */
  q: string;
  user: string;
}

const SORT_COLUMNS = {
  size: schema.page.size,
  updated: schema.page.updatedAt,
  created: schema.page.createdAt,
  title: schema.page.title,
} as const;

/** All pages (any owner, public or private) with size and owner, sortable + paged. */
export async function listAdminPages(env: Env, query: AdminPageQuery = {}): Promise<AdminPageList> {
  const db = getDb(env);
  const sort: PageSort = (["size", "updated", "created", "title"] as const).includes(query.sort as PageSort)
    ? (query.sort as PageSort)
    : "updated";
  const dir: SortDir = query.dir === "asc" ? "asc" : "desc";
  const perPage = Math.min(100, Math.max(10, Math.floor(query.perPage || 50)));
  const pageNo = Math.max(1, Math.floor(query.page || 1));
  const offset = (pageNo - 1) * perPage;
  const col = SORT_COLUMNS[sort];

  const q = likeText(query.q);
  const user = likeText(query.user);
  const conds: SQL[] = [];
  if (q) {
    const m = or(contains(schema.page.title, q), contains(schema.page.slug, q));
    if (m) conds.push(m);
  }
  if (user) {
    const m = or(contains(schema.user.name, user), contains(schema.user.email, user));
    if (m) conds.push(m);
  }
  const where = conds.length ? and(...conds) : undefined;

  const rows = await db
    .select({
      id: schema.page.id,
      title: schema.page.title,
      slug: schema.page.slug,
      subdomain: schema.page.subdomain,
      size: schema.page.size,
      isPublic: schema.page.isPublic,
      createdAt: schema.page.createdAt,
      updatedAt: schema.page.updatedAt,
      ownerId: schema.user.id,
      ownerEmail: schema.user.email,
      ownerName: schema.user.name,
    })
    .from(schema.page)
    .leftJoin(schema.user, eq(schema.page.userId, schema.user.id))
    .where(where)
    .orderBy(dir === "asc" ? asc(col) : desc(col))
    .limit(perPage)
    .offset(offset)
    .all();

  const [tot] = await db
    .select({ c: sql<number>`count(*)` })
    .from(schema.page)
    .leftJoin(schema.user, eq(schema.page.userId, schema.user.id))
    .where(where)
    .all();
  const total = num(tot?.c ?? 0);

  return {
    rows: rows.map((r) => ({
      id: r.id,
      title: r.title,
      slug: r.slug,
      subdomain: r.subdomain ?? null,
      size: num(r.size),
      isPublic: !!r.isPublic,
      createdAt: num(r.createdAt),
      updatedAt: num(r.updatedAt),
      ownerId: r.ownerId ?? null,
      ownerEmail: r.ownerEmail ?? null,
      ownerName: r.ownerName ?? null,
    })),
    total,
    page: pageNo,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
    sort,
    dir,
    q,
    user,
  };
}
