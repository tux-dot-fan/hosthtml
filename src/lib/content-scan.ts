// Heuristic screening for hosted HTML pages.
//
// HostHTML is an open static-HTML host, which makes it a target for
// credential-phishing kits (fake PayPal / bank / webmail login pages that post
// stolen credentials to Telegram bots, Discord webhooks, etc.). A single
// phishing upload can get the whole domain suspended (serverHold), so every
// create/update is scanned before the HTML is written to R2.
//
// The checks are deliberately simple and deterministic (no external service):
//   1. password_form        - any <input type="password"> on a static page
//   2. brand_impersonation  - payment/bank/tech brand name + login wording
//   3. credential_exfil     - Telegram bot API / Discord or Slack webhooks
//   4. anti_devtools        - F12 / Ctrl+U / Ctrl+Shift+I blockers used by kits
//
// A match rejects the save with HTTP 403 (error "content_blocked").

export type ScanSignal =
  | "password_form"
  | "brand_impersonation"
  | "credential_exfil"
  | "anti_devtools";

export interface ScanPassed {
  ok: true;
  signals: [];
}

export interface ScanBlocked {
  ok: false;
  signals: ScanSignal[];
  message: string;
}

export type ScanResult = ScanPassed | ScanBlocked;

// Brands commonly impersonated by phishing kits (payment, banks, big tech,
// webmail, cloud, carriers, crypto, delivery).
const BRAND_RE =
  /(?:paypal|paypalobjects|microsoft|office\s?365|outlook|onedrive|apple\s?id|icloud|amazon|netflix|coinbase|metamask|binance|kraken|google\s?(?:account|id|login|signin)|gmail|facebook|instagram|whatsapp|steam|discord|chase|wells\s?fargo|bank\s?of\s?america|citibank|hsbc|barclays|santander|dhl|fedex|\bups\b|usps|royal\s?mail|klarna|revolut|protonmail|dropbox|adobe|airbnb|booking\.com|linkedin|snapchat|payoneer|stripe|visa|mastercard|american\s?express|amex|wise\b|crypto\.com)/i;

// Words that turn a brand mention into a login/credential prompt.
const CRED_RE =
  /\b(?:log[\s-]?in|sign[\s-]?in|signin|login|password|passwort|kennwort|anmeldung|anmelden|verify|verification|verifizieren|best(?:ä|ae)tigen|otp|one[\s-]?time|2fa|two[\s-]?factor|account|konto|username|benutzername|unlock|entsperren|passcode)\b/i;

const PASSWORD_INPUT_RE = /<input\b[^>]*\btype\s*=\s*["']?password\b/i;
// Attributes on a password input that make it read as a credential field
// (as opposed to, say, an optional API-token box on a developer tool).
const PHISHY_PW_ATTR_RE =
  /(?:autocomplete\s*=\s*["']?(?:current-pass|new-pass|pass)|\b(?:name|id|placeholder|aria-label|for)\s*=\s*["'][^"']*(?:password|passwort|passwd|pwd|pw|密码|login|sign-?in|username|benutzername)\b)/i;
const EXTERNAL_FORM_ACTION_RE = /<form\b[^>]*\baction\s*=\s*["']?https?:\/\//i;

// Credential exfiltration channels (Telegram bots, Discord/Slack webhooks).
const EXFIL_RES: RegExp[] = [
  /api\.telegram\.org\/bot/i,
  /\bbot\d{6,}:[A-Za-z0-9_-]{20,}/,
  /discord(?:app)?\.com\/api\/webhooks\//i,
  /hooks\.slack\.com\/services\//i,
];

// Scripts that block DevTools / view-source shortcuts, used almost exclusively
// by phishing kits to hide their source and evade inspection.
const ANTI_DEVTOOLS_RES: RegExp[] = [
  /keyCode\s*===?\s*123\b/i,
  /which\s*===?\s*123\b/i,
  /(?:ctrlKey|metaKey)[^;\n]{0,100}(?:keyCode|which)\s*===?\s*(?:73|74|67|83|85)\b/i,
  /(?:keyCode|which)\s*===?\s*(?:73|74|67|83|85)\b[^;\n]{0,100}(?:ctrlKey|metaKey)/i,
  /(?:contextmenu)[^\n]{0,120}preventDefault\s*\(/i,
];

const BLOCK_MESSAGE =
  "Blocked: this page looks like a credential-phishing page. Password / login forms, " +
  "fake brand sign-in screens and credential-forwarding scripts are not allowed on HostHTML.";

/** Text used to judge brand impersonation: <title> and headings. */
function headText(html: string): string {
  const parts: string[] = [];
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  if (title) parts.push(title[1] ?? "");
  for (const m of html.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi)) {
    parts.push(m[1] ?? "");
  }
  return parts.join(" ").replace(/<[^>]+>/g, " ").slice(0, 4000);
}

export function scanPageContent(content: string): ScanResult {
  const signals: ScanSignal[] = [];

  const head = headText(content);
  const credInHead = CRED_RE.test(head);
  const hasFormControls = /<(?:form|input)\b/i.test(content);

  // 1. Credential-collection form: a password input that reads like a
  //    login/secret field (or sits under login wording), or a form posting
  //    credentials to an external URL.
  let pwInput = false;
  if (PASSWORD_INPUT_RE.test(content)) {
    pwInput = true;
    if (credInHead || PHISHY_PW_ATTR_RE.test(content)) signals.push("password_form");
  }
  if (PASSWORD_INPUT_RE.test(content) && EXTERNAL_FORM_ACTION_RE.test(content)) {
    if (!signals.includes("password_form")) signals.push("password_form");
  }

  // 2. Brand name paired with login/credential wording in the title/headings,
  //    or anywhere on the page, in a page that actually has form controls.
  //    (A plain blog post that merely mentions "PayPal" or "login" is fine.)
  if (hasFormControls && credInHead && BRAND_RE.test(content)) {
    if (!signals.includes("brand_impersonation")) signals.push("brand_impersonation");
  }

  // 3. Credential exfiltration endpoints.
  if (EXFIL_RES.some((re) => re.test(content))) {
    signals.push("credential_exfil");
  }

  // 4. Anti-devtools / source-hiding scripts.
  if (ANTI_DEVTOOLS_RES.some((re) => re.test(content))) {
    signals.push("anti_devtools");
  }

  if (signals.length === 0) return { ok: true, signals: [] };
  return { ok: false, signals, message: BLOCK_MESSAGE };
}
