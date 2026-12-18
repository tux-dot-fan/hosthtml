// Cloudflare Workers bindings + env vars
export interface Env {
  // bindings
  DB: D1Database;
  HTML_BUCKET: R2Bucket;
  ASSETS: Fetcher;

  // secrets (set via `wrangler secret put`)
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  GOOGLE_CLIENT_SECRET: string;

  // vars (from wrangler.toml [vars])
  GOOGLE_CLIENT_ID: string;
  // Comma-separated list of Google account emails allowed to read /admin/stats.
  ADMIN_EMAILS: string;

  // Optional legacy secret: when set, GET /admin/stats also accepts
  // `x-admin-token: <ADMIN_TOKEN>` (or ?key=) for scripts without a session.
  ADMIN_TOKEN?: string;
}
