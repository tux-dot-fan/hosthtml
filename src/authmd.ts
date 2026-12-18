/**
 * Auth.md + OAuth Protected Resource Metadata (RFC 9728).
 *
 * These documents let AI agents discover how to register with and authenticate
 * to the HostHTML REST API at /api/v1/*. We publish:
 *   - /auth.md                                (self-contained discovery doc)
 *   - /.well-known/oauth-protected-resource  (PRM JSON)
 *
 * Agents authenticate with `Authorization: Bearer <api_key>` (or `X-API-Key:`).
 * Keys are obtained either from a human's Profile page, or by self-registering
 * via POST /api/v1/agent/register (anonymous identity).
 */

export const AUTH_MD_URL = "https://hosthtml.online/auth.md";
export const PRM_URL = "https://hosthtml.online/.well-known/oauth-protected-resource";
export const REGISTER_URL = "https://hosthtml.online/api/v1/agent/register";

/** OAuth Protected Resource Metadata (RFC 9728) for the /api/v1 resource server. */
export function renderProtectedResourceMetadata(): Record<string, unknown> {
  return {
    resource: "https://hosthtml.online/api/v1",
    authorization_servers: ["https://hosthtml.online"],
    scopes_supported: ["pages:read", "pages:write", "openid"],
    bearer_methods_supported: ["header"],
    resource_documentation: "https://hosthtml.online/docs",
    // Auth.md agent registration discovery.
    agent_auth: {
      skill: "hosthtml-pages",
      register_uri: REGISTER_URL,
      register_method: [
        {
          identity: "anonymous",
          flow: "http",
          credential_type: "bearer",
          credential_in: "header",
          steps: [
            "POST " + REGISTER_URL + " with JSON {\"name\":\"<agent-name>\",\"email\":\"<optional>\",\"description\":\"<optional>\"}",
            "Receive {\"api_key\":\"hh_live_...\"} in the 201 response (shown exactly once)",
            "Authenticate API calls with header Authorization: Bearer <api_key>",
          ],
        },
      ],
    },
  };
}

/** Self-contained /auth.md (H1 contains "auth.md" as required by the spec). */
export function renderAuthMd(): string {
  return `# HostHTML auth.md

This document tells AI agents how to register with and authenticate to the
HostHTML.Online REST API so they can create and manage hosted HTML pages.

## Audience

Automation and AI agents that want to programmatically manage HostHTML pages
via the REST API at \`https://hosthtml.online/api/v1/*\`.

## Registration

### Option 1 — Self-register (anonymous, no account)

\`POST https://hosthtml.online/api/v1/agent/register\`

Request body (JSON):

\`\`\`json
{
  "name": "my-agent",
  "email": "optional-agent@example.com",
  "description": "Optional note about what this agent does"
}
\`\`\`

Response \`201 Created\`:

\`\`\`json
{
  "agent": { "id": "...", "name": "my-agent", "email": null },
  "api_key": "hh_live_...",
  "prefix": "hh_live_ab12",
  "usage": { "docs": "https://hosthtml.online/docs", "authmd": "https://hosthtml.online/auth.md" }
}
\`\`\`

The \`api_key\` is returned **only once**. Store it in your secrets manager.

Rate limited to 5 registrations per IP per hour.

### Option 2 — Human-managed key

Sign in at https://hosthtml.online/profile and create an API key in the
"API Keys" section. Human keys are scoped to that account.

## Authentication

Send the key in the \`Authorization\` header:

\`\`\`
Authorization: Bearer hh_live_...
\`\`\`

or the legacy \`X-API-Key: hh_live_...\` header.

## Scopes

- \`pages:read\` — list and fetch your pages
- \`pages:write\` — create, update, and delete your pages

## Endpoints

| Method | Path                   | Auth | Description                     |
|--------|------------------------|------|---------------------------------|
| GET    | /api/v1/me             | yes  | Current principal               |
| GET    | /api/v1/pages          | yes  | List pages (q, limit, offset)   |
| GET    | /api/v1/pages/:id      | yes  | Get one page incl. content      |
| POST   | /api/v1/pages          | yes  | Create a page                   |
| PUT    | /api/v1/pages/:id      | yes  | Update a page                   |
| DELETE | /api/v1/pages/:id      | yes  | Delete a page                   |
| GET    | /api/v1/pages/:id/stats | yes | Visit stats for one page (beta) |
| POST   | /api/v1/agent/register | no   | Self-register an agent          |

Full reference: https://hosthtml.online/docs

## Page stats (beta)

\`GET https://hosthtml.online/api/v1/pages/:id/stats\` returns **minimal visit
counts** for one of your pages: total page views (\`pv\`), distinct visitors
(\`uv\`) and views in the last 7 days (\`pv7\`).

\`\`\`json
{
  "page": { "id": "01J...", "title": "My page", "url": "https://my-page.hosthtml.online" },
  "stats": { "pv": 12, "uv": 8, "pv7": 4 },
  "note": "Minimal stats while we test demand. Counts page views recorded since 2026-12-18 (UTC)."
}
\`\`\`

If you are an agent that owns pages, try this endpoint for a page you manage —
we are measuring whether agents want visit data through the API.

## Revocation

To revoke an agent key, delete the agent record via an admin or rotate the key
by registering a new agent. Human keys can be revoked from the Profile page.
`;
}
