/**
 * Expiring links + access passwords (Pro page features), and the tiny HTML
 * pages shown when a link is expired or locked. Serving-side only.
 */
import type { Env } from "../env";
import { sha256Hex } from "./api-keys";

export type LockState = "ok" | "expired" | "locked";

export interface GuardPage {
  id: string;
  title: string;
  expiresAt: number | null;
  passwordHash: string | null;
}

/** Unsalted sha256 of pw:pageId:password — passwords are low-stakes page gates. */
export function hashPagePassword(pageId: string, password: string): Promise<string> {
  return sha256Hex(`pw:${pageId}:${password}`);
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/** Cookie value proving the visitor entered this page's current password. */
export async function unlockToken(env: Env, pageId: string, passwordHash: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env.BETTER_AUTH_SECRET || "dev-secret"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`unlock:${pageId}:${passwordHash}`));
  return toBase64Url(new Uint8Array(sig));
}

export function unlockCookieName(pageId: string): string {
  return `hh_pw_${pageId}`;
}

export function readCookie(header: string | undefined | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

/** ok | expired (link lifetime over) | locked (password needed). */
export async function pageLockState(env: Env, req: Request, page: GuardPage): Promise<LockState> {
  if (page.expiresAt && Date.now() > page.expiresAt) return "expired";
  if (page.passwordHash) {
    const cookie = readCookie(req.headers.get("cookie"), unlockCookieName(page.id));
    const expected = await unlockToken(env, page.id, page.passwordHash);
    if (!cookie || cookie !== expected) return "locked";
  }
  return "ok";
}

export function wantsZh(req: Request): boolean {
  return (req.headers.get("accept-language") || "").toLowerCase().includes("zh");
}

function shell(title: string, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><meta name="robots" content="noindex, nofollow"/><title>${title}</title>
<style>
  :root { color-scheme: light dark; }
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center; padding:24px; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif; background:#f6f8fa; }
  @media (prefers-color-scheme: dark) { body { background:#0d1117; } .card { background:#161b22 !important; border-color:#30363d !important; color:#e6edf3; } }
  .card { background:#fff; border:1px solid #d0d7de; border-radius:16px; padding:32px 30px; width:100%; max-width:360px; text-align:center; box-shadow:0 10px 30px rgba(0,0,0,.06); }
  h1 { font-size:19px; margin:0 0 8px; letter-spacing:-.01em; }
  p { color:#8b949e; font-size:13.5px; line-height:1.6; margin:0 0 18px; }
  input[type=password] { box-sizing:border-box; width:100%; height:40px; padding:0 12px; font-size:14px; border:1px solid #d0d7de; border-radius:9px; background:transparent; color:inherit; margin-bottom:10px; }
  button { width:100%; height:40px; font-size:14px; font-weight:600; border:0; border-radius:9px; background:linear-gradient(135deg,#4f8cff,#7c5cff); color:#fff; cursor:pointer; }
  a { color:#4f8cff; text-decoration:none; font-size:12.5px; }
</style></head><body><div class="card">${body}</div></body></html>`;
}

/** Password form (POSTs to the same URL). */
export function renderPasswordPage(opts: { title?: string; lang?: "zh" | "en"; error?: boolean }): string {
  const zh = opts.lang === "zh";
  const title = esc(opts.title || (zh ? "受保护的页面" : "Protected page"));
  return shell(
    zh ? "需要密码" : "Password required",
    `<h1>${esc(title)}</h1>
     <p>${zh ? "这个页面有访问密码，输入密码后继续。" : "This page is password-protected. Enter the password to continue."}</p>
     <form method="post">
       <input type="password" name="pw" required autofocus autocomplete="off" placeholder="${zh ? "访问密码" : "Access password"}" />
       <button type="submit">${zh ? "进入" : "Unlock"}</button>
     </form>
     ${opts.error ? `<p style="color:#cf222e;margin-top:12px">${zh ? "密码不正确，请重试。" : "Wrong password, try again."}</p>` : ""}`,
  );
}

/** 410 Gone page for an expired link. */
export function renderExpiredPage(lang?: "zh" | "en"): string {
  const zh = lang === "zh";
  return shell(
    zh ? "链接已过期" : "Link expired",
    `<h1>${zh ? "链接已过期" : "This link has expired"}</h1>
     <p>${zh ? "该页面的分享链接已到期，不再可访问。" : "The sharing link for this page has expired and is no longer available."}</p>
     <p><a href="https://hosthtml.online/">← HostHTML.Online</a></p>`,
  );
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
