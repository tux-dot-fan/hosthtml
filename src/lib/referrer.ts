/**
 * Referrer classification for traffic analytics. Pure functions, no IO.
 *
 * Only the referring *hostname* is kept (never the full URL or query string,
 * which could contain search terms or tokens).
 */

export type SourceKey = "direct" | "internal" | "search" | "social" | "ai" | "referral" | "unknown";

export const SOURCE_KEYS: SourceKey[] = ["direct", "internal", "search", "social", "ai", "referral", "unknown"];

/** Search engines (host suffix match, plus the "google.<tld>" prefix rule). */
const SEARCH_HOSTS = [
  "google.com",
  "google.co.jp",
  "google.com.hk",
  "google.com.tw",
  "google.co.uk",
  "google.de",
  "google.fr",
  "google.ca",
  "google.com.au",
  "google.co.kr",
  "bing.com",
  "baidu.com",
  "duckduckgo.com",
  "search.yahoo.com",
  "yahoo.com",
  "yandex.com",
  "yandex.ru",
  "sogou.com",
  "naver.com",
  "ecosia.org",
  "startpage.com",
  "qwant.com",
  "search.brave.com",
  "search.searx.be",
  "searx.be",
  "ask.com",
  "so.com",
  "chat.baidu.com",
];

/** AI chat assistants. Checked before search engines (gemini.google.com etc.). */
const AI_HOSTS = [
  "chatgpt.com",
  "chat.openai.com",
  "openai.com",
  "claude.ai",
  "perplexity.ai",
  "copilot.microsoft.com",
  "gemini.google.com",
  "bard.google.com",
  "grok.com",
  "poe.com",
  "phind.com",
  "deepseek.com",
  "chat.deepseek.com",
  "kimi.moonshot.cn",
  "doubao.com",
  "tongyi.aliyun.com",
  "chatglm.cn",
  "yiyan.baidu.com",
];

/** Social networks, forums and communities. */
const SOCIAL_HOSTS = [
  "twitter.com",
  "x.com",
  "t.co",
  "facebook.com",
  "linkedin.com",
  "reddit.com",
  "news.ycombinator.com",
  "weibo.com",
  "weibo.cn",
  "t.me",
  "telegram.org",
  "discord.com",
  "discordapp.com",
  "pinterest.com",
  "instagram.com",
  "tiktok.com",
  "douyin.com",
  "xiaohongshu.com",
  "bilibili.com",
  "zhihu.com",
  "juejin.cn",
  "v2ex.com",
  "mp.weixin.qq.com",
  "douban.com",
  "tumblr.com",
  "mastodon.social",
  "threads.net",
  "youtube.com",
  "youtu.be",
  "quora.com",
];

function hostMatches(host: string, domains: string[]): boolean {
  return domains.some((d) => host === d || host.endsWith("." + d));
}

/** Extract a lowercase hostname from a referer header. Returns null if invalid. */
export function refererHost(referer: string | undefined | null): string | null {
  if (!referer) return null;
  try {
    const u = new URL(referer);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    const h = u.hostname.toLowerCase().replace(/^www\./, "");
    return h ? h.slice(0, 120) : null;
  } catch {
    return null;
  }
}

/** "hosthtml.online" for hosthtml.online and any *.hosthtml.online. */
function siteOf(host: string): string {
  const h = host.toLowerCase().replace(/^www\./, "");
  return h.endsWith(".hosthtml.online") || h === "hosthtml.online" ? "hosthtml.online" : h;
}

export interface Classified {
  source: SourceKey;
  /** Referring hostname; null for direct / internal (no external site). */
  refHost: string | null;
}

/**
 * Classify a request's referer against the host that served the page.
 * - no referer                  -> direct
 * - referer on the same site    -> internal
 * - AI assistant / search engine / social host -> ai | search | social
 * - any other host              -> referral (refHost kept for the top-referrers list)
 */
export function classifyReferrer(referer: string | undefined | null, requestHost: string): Classified {
  const h = refererHost(referer);
  if (!h) return { source: "direct", refHost: null };
  const reqHost = (requestHost || "").toLowerCase().replace(/^www\./, "");
  if (siteOf(h) === siteOf(reqHost) && siteOf(reqHost) === "hosthtml.online") {
    return { source: "internal", refHost: null };
  }
  if (h === reqHost) return { source: "internal", refHost: null };
  if (hostMatches(h, AI_HOSTS)) return { source: "ai", refHost: h };
  if (hostMatches(h, SEARCH_HOSTS) || h.startsWith("google.")) return { source: "search", refHost: h };
  if (hostMatches(h, SOCIAL_HOSTS)) return { source: "social", refHost: h };
  return { source: "referral", refHost: h };
}
