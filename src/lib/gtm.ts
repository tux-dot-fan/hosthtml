/**
 * Google Tag Manager snippet for the site itself and for user-hosted pages.
 *
 * Site templates in ui.ts interpolate GTM_HEAD / GTM_BODY directly.
 * User-uploaded HTML (served from R2) is rewritten on the fly by injectGtm(),
 * because those documents are self-contained and never pass through a template.
 */

export const GTM_ID = "GTM-W9X7GS8C";

export const GTM_HEAD = `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');</script>
<!-- End Google Tag Manager -->`;

export const GTM_BODY = `<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${GTM_ID}"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->`;

/**
 * Insert the GTM <head> script and <body> noscript into an arbitrary HTML
 * document. Idempotent: a doc that already mentions the container id is
 * returned untouched (so pages that embed GTM themselves are not double-tagged).
 * Fallbacks: no <head> -> after <html>; no <body> -> append at the end.
 */
export function injectGtm(html: string): string {
  if (!html || html.includes(GTM_ID)) return html;

  let out = html;
  const headRe = /<head\b[^>]*>/i;
  if (headRe.test(out)) {
    out = out.replace(headRe, (m) => `${m}\n${GTM_HEAD}`);
  } else if (/<html\b[^>]*>/i.test(out)) {
    out = out.replace(/<html\b[^>]*>/i, (m) => `${m}\n${GTM_HEAD}`);
  } else {
    out = `${GTM_HEAD}\n${out}`;
  }

  const bodyRe = /<body\b[^>]*>/i;
  if (bodyRe.test(out)) {
    out = out.replace(bodyRe, (m) => `${m}\n${GTM_BODY}`);
  } else {
    out = `${out}\n${GTM_BODY}`;
  }
  return out;
}
