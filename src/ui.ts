// Server-rendered HTML for HostHTML. The client JS (public/app.js) is inlined
// into CLIENT_JS by scripts/inline.mjs before deploy.
import { GTM_BODY, GTM_HEAD } from "./lib/gtm";
import type { TrafficData, TrafficPageRow } from "./lib/analytics";
import type { DemandSummary } from "./lib/page-stats";

// This placeholder is replaced by scripts/inline.mjs.
export const CLIENT_JS = `// HostHTML app shell: login / pages list / create / edit / visibility.
const root = document.getElementById("root");
const toastEl = document.getElementById("toast");

// --- i18n (driven by ?lang=zh, falls back to English) ---
const LANG = new URLSearchParams(location.search).get("lang") === "zh" ? "zh" : "en";
const I18N = {
  en: {
    loginTitle: "Sign in", loginSub: "Sign in with Google to host and manage your HTML pages.",
    loginGoogle: "Continue with Google",
    myPages: "My Pages", newUpload: "⬆ Upload", newBlank: "+ Blank", signOut: "Sign out", profile: "Profile",
    profileTitle: "Your Profile", profileSub: "Set your personal subdomain (e.g. dean.hosthtml.online). Pages without their own subdomain use yours.",
    userSubLabel: "Your subdomain", userSubPlaceholder: "e.g. dean", saveSub: "Save", subTaken: "Subdomain taken or reserved", subSaved: "Subdomain saved ✅", subCleared: "Subdomain removed",
    profilePublicTitle: "Public pages",
    noPages: "No pages yet. Click upload or blank to create one.", loading: "Loading…",
    pub: "🌍 Public", priv: "🔒 Private", open: "Open ↗",
    actEdit: "✏️ Edit", actView: "👁 Open", actPub: "🌍 Publish", actPriv: "🔒 Make private", actStats: "📊 Stats",
    planFree: "Free plan", planPro: "Pro plan", unlimited: "unlimited",
    pwLabel: "Access password (Pro)", pwPhSet: "Set — leave blank to keep", pwPhNone: "Leave blank for none", pwClear: "Remove password",
    expLabel: "Link expires (Pro)", badgePw: "🔒 Password", badgeExp: "⏳ Expires",
    delConfirm: "Delete this page?", error: "Error: ", noTitle: "Page title?",
    editorTitle: "Edit · ", save: "💾 Save", back: "← Back",
    subLabel: "Custom URL", subPlaceholder: "my-page", subCopy: "📋 Copy",
    descLabel: "Description", descPlaceholder: "Short description (shown on home cards)",
    coverLabel: "Cover", coverUpload: "🖼 Upload cover", coverRemove: "✕ Remove",
    coverReady: "Cover ready — save to apply 🖼", copied: "Link copied 📋",
    pubNotYet: " (not public — will be accessible after publishing)",
    saved: "Saved 💾", saveFailed: "Save failed: ", loadFailed: "Error loading page: ",
    subTakenMsg: "That URL is already taken. Try a different one.",
    uploadTooBig: "File too big (limit 2MB)", uploaded: "Uploaded, opening editor ✏️", uploadFailed: "Upload failed: ",
    coverFailed: "Cover processing failed: ", saveCoverErr: "Cover ready",
    // API keys (profile page).
    apiKeysTitle: "API Keys",
    apiKeysSub: "Personal-access tokens for the HostHTML REST API (Bearer auth). Use them from scripts, CLIs or CI.",
    apiKeyNamePh: "e.g. My CLI",
    apiKeyCreate: "Generate",
    apiKeyEmpty: "No tokens yet — generate one to use the REST API.",
    apiKeyRevoke: "Revoke",
    apiKeyRevoked: "Token revoked",
    apiKeyNewTitle: "Your new API key",
    apiKeyNewWarn: "Copy this key now — for security, we never store the raw value and won't show it again.",
    apiKeyCopy: "Copy key",
    apiKeyCopied: "Key copied 📋",
    apiKeyCreated: "Token created",
    apiKeyRename: "Created",
    apiKeyLast: "Last used",
    apiKeyNever: "never",
    apiKeyRevokeConfirm: "Revoke this token? Scripts using it will stop working immediately.",
    // In-page dialogs (replace native confirm/prompt).
    dlgCancel: "Cancel", dlgDelete: "Delete", dlgCreate: "Create",
    dlgBlankTitle: "New blank page", dlgTitlePh: "e.g. My landing page",
  },
  zh: {
    loginTitle: "登录", loginSub: "使用 Google 登录，托管和管理你的 HTML 页面。",
    loginGoogle: "使用 Google 继续",
    myPages: "我的页面", newUpload: "⬆ 上传", newBlank: "+ 空白", signOut: "退出登录", profile: "个人主页",
    profileTitle: "你的个人主页", profileSub: "设置你的个人子域名（如 dean.hosthtml.online）。未设置页面子域的页面会使用你的个人子域。",
    userSubLabel: "你的子域名", userSubPlaceholder: "例如 dean", saveSub: "保存", subTaken: "子域名已被占用或保留", subSaved: "子域名已保存 ✅", subCleared: "子域名已移除",
    profilePublicTitle: "公开页面",
    noPages: "还没有页面。点击上传或空白创建。", loading: "加载中…",
    pub: "🌍 公开", priv: "🔒 私有", open: "打开 ↗",
    actEdit: "✏️ 编辑", actView: "👁 打开", actPub: "🌍 发布", actPriv: "🔒 设为私有", actStats: "📊 统计",
    planFree: "免费版", planPro: "Pro 版", unlimited: "无限",
    pwLabel: "访问密码（Pro）", pwPhSet: "已设置，留空保持不变", pwPhNone: "留空表示不设密码", pwClear: "移除密码",
    expLabel: "链接过期时间（Pro）", badgePw: "🔒 有密码", badgeExp: "⏳ 将过期",
    delConfirm: "删除此页面？", error: "错误：", noTitle: "页面标题？",
    editorTitle: "编辑 · ", save: "💾 保存", back: "← 返回",
    subLabel: "专属网址", subPlaceholder: "my-page", subCopy: "📋 复制",
    descLabel: "描述", descPlaceholder: "简短描述（首页卡片显示）",
    coverLabel: "封面", coverUpload: "🖼 上传封面", coverRemove: "✕ 移除",
    coverReady: "封面已就绪，保存后生效 🖼", copied: "已复制链接 📋",
    pubNotYet: "（未公开，发布后才可访问）",
    saved: "已保存 💾", saveFailed: "保存失败：", loadFailed: "页面加载失败：",
    subTakenMsg: "这个网址已被占用，请换一个试试。",
    uploadTooBig: "文件太大（上限 2MB）", uploaded: "已上传，打开编辑器 ✏️", uploadFailed: "上传失败：",
    coverFailed: "封面处理失败：", saveCoverErr: "封面已就绪",
    // API keys.
    apiKeysTitle: "API Keys",
    apiKeysSub: "用于 HostHTML REST API 的 Bearer Token。可以在脚本、CLI 或 CI 中使用。",
    apiKeyNamePh: "例如：我的 CLI",
    apiKeyCreate: "生成",
    apiKeyEmpty: "还没有 Token。生成一个以使用 REST API。",
    apiKeyRevoke: "撤销",
    apiKeyRevoked: "Token 已撤销",
    apiKeyNewTitle: "你的新 API Key",
    apiKeyNewWarn: "请立即复制该 Key。出于安全考虑，原值不会被保存，关闭后无法再次查看。",
    apiKeyCopy: "复制 Key",
    apiKeyCopied: "Key 已复制 📋",
    apiKeyCreated: "已创建 Token",
    apiKeyRename: "创建于",
    apiKeyLast: "最近使用",
    apiKeyNever: "从未使用",
    apiKeyRevokeConfirm: "撤销该 Token？所有使用它的脚本将立即失效。",
    // In-page dialogs.
    dlgCancel: "取消", dlgDelete: "删除", dlgCreate: "创建",
    dlgBlankTitle: "新建空白页", dlgTitlePh: "例如：我的落地页",
  },
}[LANG];
const t = I18N;

const escapeHtml = (s) =>
  String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");

// Copy text to the clipboard with a toast.
function copyText(text, okMsg) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => toast(okMsg)).catch(() => toast(text));
  } else {
    toast(text);
  }
}

function fmtSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
  if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " MB";
  return (n / (1024 * 1024 * 1024)).toFixed(1) + " GB";
}

// Compress an image file to a small data URL (JPEG/WebP, max 800px) for covers.
function compressImage(file, maxW = 800, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      let w = img.naturalWidth, h = img.naturalHeight;
      if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      const useWebp = typeof canvas.toDataURL === "function" && canvas.toDataURL("image/webp").length < canvas.toDataURL("image/jpeg").length;
      resolve(canvas.toDataURL(useWebp ? "image/webp" : "image/jpeg", quality));
      URL.revokeObjectURL(url);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("无法读取图片")); };
    img.src = url;
  });
}

// Extract a description and cover-image URL from raw HTML.
function extractPageMeta(html) {
  const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
                    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);
  const description = descMatch ? descMatch[1].trim().slice(0, 200) : "";
  // Prefer an og:image, else the first <img> src.
  let cover = "";
  const og = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
  const src = og ? og[1] : (html.match(/<img[^>]+src=["']([^"']+)["']/i) || [])[1];
  if (src) cover = src.trim();
  return { description, cover };
}

async function api(path, init = {}) {
  const timeout = init.timeout ?? 15000;
  const ctrl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeout) : null;
  try {
    const res = await fetch(path, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init.headers || {}) },
      credentials: "include",
      ...(ctrl ? { signal: ctrl.signal } : {}),
    });
    if (!res.ok) {
      const body = await res.text();
      const err = new Error(\`\${res.status}: \${body}\`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function toast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toast.__t);
  toast.__t = setTimeout(() => toastEl.classList.remove("show"), 2600);
}

// --- In-page dialogs (replace native confirm/prompt) ---
// uiConfirm(message, opts)  -> Promise<boolean>
// uiPrompt({title, message, placeholder, okText, ...}) -> Promise<string|null>
// Both animate in/out, close on Escape / backdrop click, support Enter to
// confirm, and focus the input (prompt) or the OK button (confirm).
function buildDialog(opts) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "dlg-overlay";
    const panel = document.createElement("div");
    panel.className = "dlg";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    if (opts.title) panel.innerHTML += \`<div class="dlg-title">\${escapeHtml(opts.title)}</div>\`;
    if (opts.message) panel.innerHTML += \`<div class="dlg-msg">\${escapeHtml(opts.message)}</div>\`;
    let input = null;
    if (opts.input) {
      input = document.createElement("input");
      input.className = "dlg-input";
      input.placeholder = opts.placeholder || "";
      input.maxLength = opts.maxLength || 80;
      input.addEventListener("input", () => input.classList.remove("dlg-input-err"));
      panel.appendChild(input);
    }
    const actions = document.createElement("div");
    actions.className = "dlg-actions";
    const cancelBtn = document.createElement("button");
    cancelBtn.className = "dlg-btn";
    cancelBtn.textContent = opts.cancelText || "Cancel";
    const okBtn = document.createElement("button");
    okBtn.className = "dlg-btn dlg-btn-ok" + (opts.danger ? " dlg-btn-danger" : "");
    okBtn.textContent = opts.okText || "OK";
    actions.append(cancelBtn, okBtn);
    panel.appendChild(actions);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    const cancelValue = opts.input ? null : false;
    const done = (value) => {
      overlay.classList.add("closing");
      setTimeout(() => overlay.remove(), 160);
      document.removeEventListener("keydown", onKey);
      resolve(value);
    };
    const onKey = (e) => {
      if (e.key === "Escape") done(cancelValue);
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); okBtn.click(); }
    };
    document.addEventListener("keydown", onKey);
    overlay.addEventListener("mousedown", (e) => { if (e.target === overlay) done(cancelValue); });
    cancelBtn.onclick = () => done(cancelValue);
    okBtn.onclick = () => {
      if (opts.input) {
        const v = input.value.trim();
        if (!v) { input.classList.add("dlg-input-err"); input.focus(); return; }
        done(v);
      } else done(true);
    };
    requestAnimationFrame(() => {
      overlay.classList.add("open");
      (input || okBtn).focus();
    });
  });
}

function uiConfirm(message, opts = {}) {
  return buildDialog({ message, ...opts });
}

function uiPrompt(opts = {}) {
  return buildDialog({ input: true, ...opts });
}

async function signInWith(provider) {
  try {
    const res = await fetch("/api/auth/sign-in/social", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, callbackURL: "/app" + (LANG === "zh" ? "?lang=zh" : "") }),
      credentials: "include",
    });
    const data = await res.json();
    if (data.redirect && data.url) {
      window.location.href = data.url;
      return;
    }
    throw new Error(data.message || data.error || \`sign-in failed (\${res.status})\`);
  } catch (err) {
    const msg = err.message || String(err);
    if (root) renderLogin(msg);
    else alert((LANG === "zh" ? "登录失败：" : "Sign-in failed: ") + msg);
  }
}

function renderLogin(error = null) {
  const errBlock = error ? \`<p class="muted" style="color:#ef4444">⚠ \${escapeHtml(error)}</p>\` : "";
  root.innerHTML = \`
    <section class="card login-box">
      <h2>\${t.loginTitle}</h2>
      <p class="muted">\${t.loginSub}</p>
      \${errBlock}
      <div style="margin-top:14px;">
        <button id="sign-in-google" class="provider-btn" style="width:100%;">
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.6 8.4 6.3 14.7z"/>
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.4-4.5 2.4-7.2 2.4-5.1 0-9.5-3.3-11.2-7.9l-6.5 5C9.6 39.6 16.3 44 24 44z"/>
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.1 5.6l6.2 5.2C41.4 35.7 44 30.4 44 24c0-1.3-.1-2.4-.4-3.5z"/>
          </svg>
          \${t.loginGoogle}
        </button>
      </div>
    </section>\`;
  document.getElementById("sign-in-google").onclick = () => signInWith("google");
}

function fmtMB(bytes) {
  return (Number(bytes) / (1024 * 1024)).toFixed(2).replace(/\\.?0+$/, "") + " MB";
}

function planLine(usage) {
  if (!usage) return "";
  const pro = usage.plan === "pro";
  const pagesTxt = pro ? \`\${usage.pages} \${t.unlimited}\` : \`\${usage.pages}/\${usage.maxPages}\`;
  return \` · <span class="plan-pill \${pro ? "pro" : "free"}">\${pro ? t.planPro : t.planFree}</span> \` +
    \`\${LANG === "zh" ? "页面" : "pages"} \${pagesTxt} · \${fmtMB(usage.totalBytes)} / \${fmtMB(usage.maxTotalBytes)} · \` +
    \`\${LANG === "zh" ? "单文件上限" : "file limit"} \${fmtMB(usage.maxFileBytes)}\`;
}

function renderShell(user) {
  let usage = null;
  try { usage = JSON.parse(sessionStorage.getItem("usage") || "null"); } catch (e) {}
  root.innerHTML = \`
    <div class="row" style="justify-content:space-between; align-items:center;">
      <h2 style="margin:0;">\${t.myPages}</h2>
      <div class="row">
        <button id="upload-page" class="btn" style="padding:8px 14px;">\${t.newUpload}</button>
        <button id="blank-page" class="btn ghost" style="padding:8px 14px;">\${t.newBlank}</button>
        <button id="go-profile" class="btn ghost" style="padding:8px 14px;">👤 \${t.profile}</button>
        <button id="sign-out" class="btn ghost" style="padding:8px 14px;">\${t.signOut}</button>
      </div>
    </div>
    <p class="muted">\${escapeHtml(user.email)}\${planLine(usage)}</p>
    <ul class="pages" id="page-list"></ul>\`;
  document.getElementById("upload-page").onclick = uploadPage;
  document.getElementById("blank-page").onclick = blankPage;
  document.getElementById("go-profile").onclick = () => { location.href = "/profile" + (LANG === "zh" ? "?lang=zh" : ""); };
  document.getElementById("sign-out").onclick = async () => {
    await api("/api/auth/sign-out", { method: "POST", body: JSON.stringify({}) });
    location.href = "/";
  };
  loadPages();
}

// Profile page: view + edit the user's personal subdomain.
async function renderProfilePage() {
  let profile = null;
  try {
    const res = await api("/api/profile", { timeout: 20000 });
    profile = res.profile;
  } catch (err) {
    if (err.status === 401) return renderLogin(null);
    root.innerHTML = \`<p>\${t.error} \${escapeHtml(err.message)}</p>\`;
    return;
  }
  const userSub = profile.subdomain ? "https://" + profile.subdomain + ".hosthtml.online" : null;
  root.innerHTML = \`
    <div class="row" style="justify-content:space-between; align-items:center;">
      <h2 style="margin:0;">\${t.profileTitle}</h2>
      <button id="pf-back" class="btn ghost" style="padding:8px 14px;">\${t.back}</button>
    </div>
    <p class="muted">\${t.profileSub}</p>
    <section class="card" style="margin-top:16px;">
      <div class="muted" style="margin-bottom:6px;"><strong>\${t.userSubLabel}</strong></div>
      <div class="row">
        <input id="pf-sub" style="width:220px;" value="\${escapeHtml(profile.subdomain || "")}" placeholder="\${t.userSubPlaceholder}" />
        <span class="muted">.hosthtml.online</span>
        <button id="pf-save" class="btn" style="padding:8px 16px;">\${t.saveSub}</button>
        \${profile.subdomain ? \`<button id="pf-clear" class="btn ghost" style="padding:8px 14px;">\${LANG === "zh" ? "移除" : "Remove"}</button>\` : ""}
      </div>
      \${userSub ? \`<div class="muted" style="margin-top:10px;">\${LANG === "zh" ? "你的个人主页：" : "Your profile at: "}<a href="\${userSub}" target="_blank">\${escapeHtml(profile.subdomain)}.hosthtml.online ↗</a></div>\` : ""}
    </section>
    <section style="margin-top:24px;">
      <h3 style="margin:0 0 12px;">\${t.profilePublicTitle}</h3>
      <div id="pf-pages"><p class="muted">\${t.loading}</p></div>
    </section>
    <section style="margin-top:24px;">
      <h3 style="margin:0 0 6px;">🔑 \${t.apiKeysTitle}</h3>
      <p class="muted" style="margin:0 0 12px;">\${t.apiKeysSub}</p>
      <div id="pf-keys" class="card" style="display:flex;flex-direction:column;gap:12px;"><p class="muted">\${t.loading}</p></div>
    </section>\`;
  document.getElementById("pf-back").onclick = () => { location.href = "/app" + (LANG === "zh" ? "?lang=zh" : ""); };
  document.getElementById("pf-save").onclick = async () => {
    const sub = document.getElementById("pf-sub").value.trim();
    try {
      const res = await api("/api/profile", { method: "PUT", body: JSON.stringify({ subdomain: sub }) });
      toast(res.profile.subdomain ? t.subSaved : t.subCleared);
      renderProfilePage();
    } catch (err) {
      toast(t.subTaken);
      renderProfilePage();
    }
  };
  const clearBtn = document.getElementById("pf-clear");
  if (clearBtn) clearBtn.onclick = async () => {
    try {
      await api("/api/profile", { method: "PUT", body: JSON.stringify({ subdomain: "" }) });
      toast(t.subCleared);
      renderProfilePage();
    } catch (err) { toast(t.error + err.message); }
  };
  // Load the user's public pages.
  try {
    const { pages } = await api("/api/pages");
    const pub = pages.filter((p) => p.isPublic);
    const box = document.getElementById("pf-pages");
    if (!pub.length) { box.innerHTML = \`<p class="muted">\${LANG === "zh" ? "暂无公开页面" : "No public pages yet."}</p>\`; return; }
    box.innerHTML = \`<ul class="pages" id="pf-page-list"></ul>\`;
    const list = document.getElementById("pf-page-list");
    list.innerHTML = pub.map((p) => \`
      <li class="my-card">
        <div class="my-card-cover" \${p.cover ? \`style="background-image:url('https://hosthtml.online/covers/\${p.id}')"\` : ""}>\${p.cover ? "" : '<span class="my-card-cover-ph">&lt;/&gt;</span>'}</div>
        <div class="my-card-body">
          <div class="my-card-title">\${escapeHtml(p.title)}</div>
          <div class="my-card-meta">\${fmtSize(p.size)} · \${new Date(p.updatedAt).toLocaleString()}</div>
        </div>
      </li>\`).join("");
  } catch (e) {}
  loadApiTokens();
}

// --- API keys section (profile page) ---
async function loadApiTokens() {
  const box = document.getElementById("pf-keys");
  if (!box) return;
  let tokens = [];
  try {
    const res = await api("/api/keys", { timeout: 15000 });
    tokens = res.tokens || [];
  } catch (err) {
    box.innerHTML = \`<p style="color:#ef4444;">\${t.error} \${escapeHtml(err.message)}</p>\`;
    return;
  }
  const list = tokens.length
    ? \`<ul class="pages" id="pf-key-list" style="grid-template-columns:1fr;">\${tokens.map((k) => \`
        <li class="my-card">
          <div class="my-card-body">
            <div class="my-card-top">
              <span class="my-card-title" style="font-family:ui-monospace,monospace;font-size:14px;">\${escapeHtml(k.name)}</span>
              <span class="vis pub" style="font-family:ui-monospace,monospace;font-size:11px;">\${escapeHtml(k.prefix)}…</span>
            </div>
            <div class="my-card-meta" style="font-size:11.5px;">\${t.apiKeyRename}: \${new Date(k.createdAt).toLocaleString()} · \${t.apiKeyLast}: \${k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString() : t.apiKeyNever}</div>
            <div class="page-actions">
              <button class="del" data-id="\${k.id}">\${t.apiKeyRevoke}</button>
            </div>
          </div>
        </li>\`).join("")}</ul>\`
    : \`<p class="muted">\${t.apiKeyEmpty}</p>\`;
  box.innerHTML = \`
    <div class="row" style="gap:8px;">
      <input id="key-name" placeholder="\${t.apiKeyNamePh}" style="flex:1;" maxlength="60" />
      <button id="key-create" class="btn" style="padding:9px 16px;">\${t.apiKeyCreate}</button>
    </div>
    <div id="key-new" style="display:none;background:rgba(79,140,255,.08);border:1px solid rgba(79,140,255,.35);border-radius:10px;padding:12px 14px;"></div>
    <div id="key-list-wrap">\${list}</div>\`;
  document.getElementById("key-create").onclick = async () => {
    const name = (document.getElementById("key-name").value || "").trim();
    try {
      const res = await api("/api/keys", { method: "POST", body: JSON.stringify({ name }) });
      toast(t.apiKeyCreated);
      document.getElementById("key-name").value = "";
      showNewKey(res.token.key, res.token.name, res.token.prefix);
      loadApiTokens();
    } catch (err) {
      toast(t.error + err.message);
    }
  };
  document.querySelectorAll("#pf-key-list .del").forEach((b) => {
    b.onclick = async () => {
      if (!(await uiConfirm(t.apiKeyRevokeConfirm, { danger: true, okText: t.apiKeyRevoke, cancelText: t.dlgCancel }))) return;
      try {
        await api(\`/api/keys/\${b.dataset.id}\`, { method: "DELETE" });
        toast(t.apiKeyRevoked);
        loadApiTokens();
      } catch (err) { toast(t.error + err.message); }
    };
  });
}

function showNewKey(raw, name, prefix) {
  const el = document.getElementById("key-new");
  if (!el) return;
  el.style.display = "";
  el.innerHTML = \`
    <div style="font-weight:600;margin-bottom:6px;">🔐 \${t.apiKeyNewTitle} <span class="muted" style="font-family:ui-monospace,monospace;font-size:12px;">(\${escapeHtml(name)})</span></div>
    <div style="font-size:12px;color:#ef4444;margin-bottom:8px;">⚠ \${t.apiKeyNewWarn}</div>
    <div class="row" style="gap:8px;">
      <input id="key-raw" readonly value="\${escapeHtml(raw)}" style="flex:1;font-family:ui-monospace,monospace;font-size:12.5px;" onfocus="this.select()" />
      <button id="key-raw-copy" class="btn" style="padding:8px 14px;">\${t.apiKeyCopy}</button>
    </div>
    <div class="muted" style="margin-top:6px;font-size:11.5px;">Prefix <code>\${escapeHtml(prefix)}…</code></div>\`;
  document.getElementById("key-raw-copy").onclick = () => copyText(raw, t.apiKeyCopied);
}

async function loadPages() {
  const list = document.getElementById("page-list");
  list.innerHTML = \`<li class="muted">\${t.loading}</li>\`;
  try {
    const { pages } = await api("/api/pages");
    if (!pages.length) {
      list.innerHTML = \`<li class="muted">\${t.noPages}</li>\`;
      return;
    }
    const copiedMsg = LANG === "zh" ? "链接已复制 📋" : "Link copied 📋";
    // User-level subdomain, for pages that don't set their own.
    let userSub = null;
    try { userSub = JSON.parse(sessionStorage.getItem("user") || "{}").subdomain || null; } catch (e) {}
    list.innerHTML = pages
      .map(
        (p) => {
          const pageUrl = p.subdomain
            ? "https://" + p.subdomain + ".hosthtml.online"
            : userSub
              ? "https://" + userSub + ".hosthtml.online/" + p.slug
              : window.location.origin + "/p/" + p.id;
          return \`
        <li class="my-card">
          <div class="my-card-cover" \${p.cover ? \`style="background-image:url('https://hosthtml.online/covers/\${p.id}')"\` : ""}>\${p.cover ? "" : '<span class="my-card-cover-ph">&lt;/&gt;</span>'}</div>
          <div class="my-card-body">
            <div class="my-card-top">
              <a href="#" data-id="\${p.id}" class="my-card-title" title="\${escapeHtml(p.title)}">\${escapeHtml(p.title) || "(untitled)"}</a>
              <span class="vis \${p.isPublic ? "pub" : "priv"}">\${p.isPublic ? t.pub : t.priv}</span>
              \${p.hasPassword ? \`<span class="vis priv" title="\${t.badgePw}">\${t.badgePw}</span>\` : ""}
              \${p.expiresAt ? \`<span class="vis priv" title="\${t.badgeExp} \${new Date(p.expiresAt).toLocaleString()}">\${t.badgeExp} \${new Date(p.expiresAt).toLocaleDateString()}</span>\` : ""}
            </div>
            \${p.description ? \`<div class="my-card-desc">\${escapeHtml(p.description)}</div>\` : ""}
            <div class="my-card-url">
              <span class="my-url-text" title="\${escapeHtml(pageUrl)}">\${escapeHtml(pageUrl)}</span>
              <button class="my-url-copy" data-url="\${escapeHtml(pageUrl)}" title="copy">📋</button>
            </div>
            <div class="my-card-meta">\${fmtSize(p.size)} · \${new Date(p.updatedAt).toLocaleString()}</div>
            <div class="page-actions">
              <button class="edit" data-id="\${p.id}">\${t.actEdit}</button>
              <button class="view" data-id="\${p.id}">\${t.actView}</button>
              <button class="pub-toggle" data-id="\${p.id}" data-pub="\${p.isPublic}">\${p.isPublic ? t.actPriv : t.actPub}</button>
              <button class="stats" data-id="\${p.id}" data-title="\${escapeHtml(p.title || "")}">\${t.actStats}</button>
              <button class="del" data-id="\${p.id}">🗑</button>
            </div>
            <div class="my-card-stats" style="display:none"></div>
          </div>
        </li>\`;
        },
      )
      .join("");
    list.querySelectorAll(".my-card-title, .view").forEach((el) => {
      el.onclick = (e) => {
        e.preventDefault();
        const id = el.dataset.id;
        location.href = "/p/" + id;
      };
    });
    list.querySelectorAll(".my-url-copy").forEach((b) => {
      b.onclick = () => copyText(b.dataset.url, copiedMsg);
    });
    list.querySelectorAll(".edit").forEach((b) => {
      b.onclick = () => { location.href = "/app/editor?pageId=" + b.dataset.id + (LANG === "zh" ? "&lang=zh" : ""); };
    });
    list.querySelectorAll(".pub-toggle").forEach((b) => {
      b.onclick = async () => {
        const isPublic = b.dataset.pub === "true" ? false : true;
        try {
          await api(\`/api/pages/\${b.dataset.id}\`, { method: "PUT", body: JSON.stringify({ isPublic }) });
          toast(isPublic ? (LANG === "zh" ? "已发布 🌍" : "Published 🌍") : (LANG === "zh" ? "已设为私有 🔒" : "Made private 🔒"));
          loadPages();
        } catch (err) { toast(t.error + err.message); }
      };
    });
    list.querySelectorAll(".stats").forEach((b) => {
      b.onclick = async () => {
        const card = b.closest(".my-card");
        const box = card.querySelector(".my-card-stats");
        try {
          const { stats } = await api(\`/api/pages/\${b.dataset.id}/stats\`);
          queueDemandClick(b.dataset.id, b.dataset.title || "");
          box.textContent = LANG === "zh"
            ? \`📊 累计浏览 \${stats.pv} · 访客 \${stats.uv} · 近 7 天 \${stats.pv7} 次（极简测试数据）\`
            : \`📊 \${stats.pv} views · \${stats.uv} visitors · \${stats.pv7} in last 7 days (minimal beta)\`;
          box.style.display = "block";
        } catch (err) { toast(t.error + err.message); }
      };
    });
    list.querySelectorAll(".del").forEach((b) => {
      b.onclick = async () => {
        if (!(await uiConfirm(t.delConfirm, { danger: true, okText: t.dlgDelete, cancelText: t.dlgCancel }))) return;
        try {
          await api(\`/api/pages/\${b.dataset.id}\`, { method: "DELETE" });
          toast(LANG === "zh" ? "已删除" : "Deleted");
          loadPages();
        } catch (err) { toast(t.error + err.message); }
      };
    });
  } catch (err) {
    list.innerHTML = \`<li>\${t.error} \${escapeHtml(err.message)}</li>\`;
  }
}

// Demand probe for the "Stats" button: clicks are queued in localStorage and
// uploaded in one batch (pagehide / visibilitychange / every 10 clicks), so
// clicking the button does not write to the server each time.
const DEMAND_KEY = "hh_demand_q";
const DEMAND_BATCH = 10;

function queueDemandClick(pageId, pageTitle) {
  if (!pageId) return;
  let q = [];
  try { q = JSON.parse(localStorage.getItem(DEMAND_KEY) || "[]") || []; } catch (e) { q = []; }
  q.push({ pageId, pageTitle, ts: Date.now() });
  try { localStorage.setItem(DEMAND_KEY, JSON.stringify(q.slice(-100))); } catch (e) {}
  if (q.length >= DEMAND_BATCH) flushDemand();
}

function flushDemand() {
  let q = [];
  try { q = JSON.parse(localStorage.getItem(DEMAND_KEY) || "[]") || []; } catch (e) { q = []; }
  if (!q.length) return;
  const body = JSON.stringify({ events: q });
  try { localStorage.removeItem(DEMAND_KEY); } catch (e) {}
  let sent = false;
  if (navigator.sendBeacon) {
    try { sent = navigator.sendBeacon("/api/demand/batch", new Blob([body], { type: "application/json" })); } catch (e) { sent = false; }
  }
  if (!sent) {
    fetch("/api/demand/batch", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      credentials: "same-origin",
      keepalive: true,
    })
      .then((r) => {
        if (r.ok || r.status === 401) return; // 401 = not logged in; drop the queue
        throw new Error("http " + r.status);
      })
      .catch(() => {
        // Put the events back so the next flush retries (bounded queue).
        try {
          const cur = JSON.parse(localStorage.getItem(DEMAND_KEY) || "[]") || [];
          localStorage.setItem(DEMAND_KEY, JSON.stringify(q.concat(cur).slice(-100)));
        } catch (e) {}
      });
  }
}

window.addEventListener("pagehide", flushDemand);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushDemand(); });
// Flush any leftovers from a previous visit when the app shell loads.
if (document.readyState !== "loading") flushDemand();
else document.addEventListener("DOMContentLoaded", flushDemand);

// Upload an existing HTML file (default action).
// Create a private page from an HTML file, then jump to the editor.
async function createPageFromFile(file) {
  const content = await file.text();
  const title = file.name.replace(/\\.(html?)$/i, "") || "Untitled";
  // Auto-extract description + cover image from the HTML.
  const { description, cover } = extractPageMeta(content);
  let coverData = null;
  if (cover) {
    try {
      if (cover.startsWith("data:image/")) {
        // Inline image already — use it directly (it's already small enough).
        coverData = cover;
      } else {
        // External URL — fetch (same-origin/relative resolved) and compress.
        const abs = new URL(cover, window.location.origin).href;
        const blob = await (await fetch(abs)).blob();
        coverData = await compressImage(new File([blob], "cover", { type: blob.type || "image/png" }));
      }
    } catch (e) { /* cover extraction failed — ignore */ }
  }
  const { page } = await api("/api/pages", {
    method: "POST",
    body: JSON.stringify({ title, content, description, cover: coverData || undefined }),
    timeout: 60000,
  });
  toast(t.uploaded);
  location.href = "/app/editor?pageId=" + page.id + (LANG === "zh" ? "&lang=zh" : "");
  return page;
}

function uploadPage() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".html,.htm,text/html";
  input.onchange = async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    let maxFile = 2 * 1024 * 1024;
    try { const u = JSON.parse(sessionStorage.getItem("usage") || "null"); if (u && u.maxFileBytes) maxFile = u.maxFileBytes; } catch (e) {}
    if (file.size > maxFile) { toast(\`\${LANG === "zh" ? "文件太大" : "File too big"} (\${LANG === "zh" ? "上限" : "limit"} \${Math.round(maxFile / (1024 * 1024))} MB)\`); return; }
    try {
      await createPageFromFile(file);
    } catch (err) { toast(t.uploadFailed + err.message); }
  };
  input.click();
}

// Login dialog shown on the landing page when an anonymous visitor tries to
// upload. Mirrors the /app login box and sends the user through Google OAuth
// (returns to /app afterwards).
function openLoginModal() {
  const overlay = document.createElement("div");
  overlay.className = "dlg-overlay";
  overlay.innerHTML = \`
    <div class="dlg" role="dialog" aria-modal="true">
      <div class="dlg-title">\${t.loginTitle}</div>
      <div class="dlg-msg">\${t.loginSub}</div>
      <div style="margin-top:16px;">
        <button class="provider-btn" style="width:100%;" data-act="google">
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.6 8.4 6.3 14.7z"/>
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.4-4.5 2.4-7.2 2.4-5.1 0-9.5-3.3-11.2-7.9l-6.5 5C9.6 39.6 16.3 44 24 44z"/>
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8c-.8 2.3-2.3 4.2-4.1 5.6l6.2 5.2C41.4 35.7 44 30.4 44 24c0-1.3-.1-2.4-.4-3.5z"/>
          </svg>
          \${t.loginGoogle}
        </button>
      </div>
      <div class="dlg-actions">
        <button class="dlg-btn" data-act="cancel">\${LANG === "zh" ? "取消" : "Cancel"}</button>
      </div>
    </div>\`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("open"));
  const close = () => {
    overlay.classList.remove("open");
    overlay.classList.add("closing");
    setTimeout(() => overlay.remove(), 160);
    document.removeEventListener("keydown", onKey);
  };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  overlay.addEventListener("mousedown", (e) => { if (e.target === overlay) close(); });
  overlay.querySelector('[data-act="cancel"]').onclick = close;
  overlay.querySelector('[data-act="google"]').onclick = () => { close(); signInWith("google"); };
}

// Landing page upload zone: pick/drop an HTML file; anonymous visitors get the
// login dialog first (the file is not kept across OAuth — they re-pick after).
function initLandingUpload() {
  const drop = document.getElementById("landing-drop");
  const input = document.getElementById("landing-file");
  const errEl = document.getElementById("landing-err");
  if (!drop || !input) return;
  const showErr = (m) => { if (errEl) { errEl.textContent = m || ""; errEl.hidden = !m; } };
  const pick = async (file) => {
    showErr("");
    if (!file) return;
    if (!/\\.html?$/i.test(file.name)) {
      showErr(LANG === "zh" ? "请选择 .html / .htm 文件" : "Please choose an .html / .htm file");
      return;
    }
    let me;
    try {
      me = await api("/api/me");
    } catch (e) {
      if (e && e.status === 401) { openLoginModal(); return; }
      showErr((LANG === "zh" ? "出错了：" : "Error: ") + (e && e.message ? e.message : e));
      return;
    }
    try {
      sessionStorage.setItem("user", JSON.stringify(me.user));
      sessionStorage.setItem("usage", JSON.stringify(me.usage || null));
    } catch (e2) {}
    const maxFile = (me.usage && me.usage.maxFileBytes) || 2 * 1024 * 1024;
    if (file.size > maxFile) {
      showErr(\`\${LANG === "zh" ? "文件太大，当前套餐上限 " : "File too big — plan limit is "}\${Math.round(maxFile / (1024 * 1024))} MB\`);
      return;
    }
    try {
      drop.classList.add("busy");
      await createPageFromFile(file);
    } catch (err) {
      drop.classList.remove("busy");
      showErr((LANG === "zh" ? "上传失败：" : "Upload failed: ") + (err && err.message ? err.message : err));
    }
  };
  drop.onclick = () => input.click();
  drop.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } };
  input.onchange = () => { const f = input.files && input.files[0]; pick(f); input.value = ""; };
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; pick(f); });
}

// Create a blank page and open the editor.
async function blankPage() {
  const title = await uiPrompt({
    title: t.dlgBlankTitle,
    message: t.noTitle,
    placeholder: t.dlgTitlePh,
    okText: t.dlgCreate,
    cancelText: t.dlgCancel,
  });
  if (!title) return;
  try {
    const { page } = await api("/api/pages", {
      method: "POST",
      body: JSON.stringify({ title, content: "<!doctype html>\\n<html>\\n<head>\\n<meta charset=\\"utf-8\\" />\\n<title>" + title + "</title>\\n</head>\\n<body>\\n\\n</body>\\n</html>" }),
    });
    location.href = "/app/editor?pageId=" + page.id + (LANG === "zh" ? "&lang=zh" : "");
  } catch (err) { toast(t.error + err.message); }
}

// --- Editor view (loaded on /app/editor?pageId=...) ---
async function renderEditor(pageId) {
  let page = null;
  try {
    const res = await api(\`/api/pages/\${pageId}\`, { timeout: 30000 });
    page = res.page;
  } catch (err) {
    root.innerHTML = \`<p>\${t.loadFailed} \${escapeHtml(err.message)}</p>\`;
    return;
  }
  const moreLabel = LANG === "zh" ? "更多设置 ▾" : "More settings ▾";
  root.innerHTML = \`
    <div class="row" style="justify-content:space-between; align-items:center;">
      <input id="ed-title" class="ed-title-input" value="\${escapeHtml(page.title)}" placeholder="\${LANG === "zh" ? "页面标题" : "Page title"}" />
      <div class="row">
        <button id="ed-open" class="btn ghost" style="padding:8px 14px;">\${t.open}</button>
        <button id="ed-back" class="btn ghost" style="padding:8px 14px;">\${t.back}</button>
        <button id="ed-save" class="btn" style="padding:8px 14px;">\${t.save}</button>
      </div>
    </div>
    <div class="muted" style="margin-bottom:10px;">
      <span class="vis \${page.isPublic ? "pub" : "priv"}">\${page.isPublic ? t.pub : t.priv}</span>
      <label style="margin-left:12px;"><input type="checkbox" id="ed-pub" \${page.isPublic ? "checked" : ""} /> \${LANG === "zh" ? "公开" : "Public"}</label>
    </div>
    <button id="ed-more" class="btn ghost" style="padding:6px 12px; font-size:13px; margin-bottom:12px;">\${moreLabel}</button>
    <div id="ed-advanced" class="ed-advanced" style="display:none;">
      <div class="muted" style="margin-bottom:12px;">
        <label>\${t.subLabel}：<input id="ed-sub" style="width:220px;" value="\${escapeHtml(page.subdomain || "")}" placeholder="\${t.subPlaceholder}" /> .hosthtml.online</label>
        <button id="ed-copy-sub" style="margin-left:8px; padding:5px 11px; font-size:12.5px; border-radius:7px; border:1px solid var(--border); background:transparent; color:var(--text); cursor:pointer;">\${t.subCopy}</button>
      </div>
      <div class="muted" style="margin-bottom:12px;">
        <label>\${t.descLabel}：<input id="ed-desc" style="width:70%;" value="\${escapeHtml(page.description || "")}" placeholder="\${t.descPlaceholder}" maxlength="200" /></label>
      </div>
      <div class="muted" style="margin-bottom:12px; display:flex; gap:16px; flex-wrap:wrap; align-items:flex-end;">
        <label>\${t.pwLabel}：<input id="ed-pw" type="text" style="width:190px;" placeholder="\${page.hasPassword ? t.pwPhSet : t.pwPhNone}" autocomplete="off" /></label>
        \${page.hasPassword ? \`<label style="display:inline-flex;align-items:center;gap:4px;"><input type="checkbox" id="ed-pw-clear" /> \${t.pwClear}</label>\` : ""}
        <label>\${t.expLabel}：<input id="ed-exp" type="datetime-local" value="\${page.expiresAt ? new Date(page.expiresAt - new Date(page.expiresAt).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ""}" /></label>
      </div>
      <div class="muted" style="margin-bottom:12px; display:flex; align-items:center; gap:12px;">
        <span>\${t.coverLabel}：</span>
        <img id="ed-cover-preview" style="width:120px; height:68px; object-fit:cover; border-radius:8px; border:1px solid var(--border); \${page.cover ? "" : "display:none;"}" src="https://hosthtml.online/covers/\${page.id}" alt="" />
        <button id="ed-cover-pick" style="padding:5px 11px; font-size:12.5px; border-radius:7px; border:1px solid var(--border); background:transparent; color:var(--text); cursor:pointer;">\${t.coverUpload}</button>
        <button id="ed-cover-remove" style="padding:5px 11px; font-size:12.5px; border-radius:7px; border:1px solid var(--border); background:transparent; color:#f85149; cursor:pointer; \${page.cover ? "" : "display:none;"}">\${t.coverRemove}</button>
      </div>
    </div>
    <textarea id="ed-content" spellcheck="false">\${escapeHtml(page.content || "")}</textarea>\`;
  // Toggle the advanced settings (subdomain, description, cover).
  const adv = document.getElementById("ed-advanced");
  const advBtn = document.getElementById("ed-more");
  let advOpen = false;
  advBtn.onclick = () => {
    advOpen = !advOpen;
    adv.style.display = advOpen ? "" : "none";
    advBtn.textContent = advOpen ? (LANG === "zh" ? "收起设置 ▴" : "Hide settings ▴") : moreLabel;
  };
  document.getElementById("ed-copy-sub").onclick = () => {
    const sub = (document.getElementById("ed-sub").value.trim() || "").toLowerCase().replace(/[^a-z0-9-]/g, "-");
    const url = sub ? "https://" + sub + ".hosthtml.online" : window.location.origin + "/p/" + pageId;
    const text = page.isPublic ? url : url + t.pubNotYet;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => toast(t.copied)).catch(() => toast(text));
    } else {
      toast(text);
    }
  };
  // Track a newly-picked cover (data URL) so save can upload it; '' removes.
  let coverDataUrl = null; // null = unchanged, '' = remove, else new data URL
  document.getElementById("ed-cover-pick").onclick = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = async () => {
      const f = input.files && input.files[0];
      if (!f) return;
      try { coverDataUrl = await compressImage(f); }
      catch (e) { toast(t.coverFailed + e.message); return; }
      const img = document.getElementById("ed-cover-preview");
      img.src = coverDataUrl; img.style.display = "";
      document.getElementById("ed-cover-remove").style.display = "";
      toast(t.coverReady);
    };
    input.click();
  };
  document.getElementById("ed-cover-remove").onclick = () => {
    coverDataUrl = "";
    const img = document.getElementById("ed-cover-preview");
    img.style.display = "none";
    document.getElementById("ed-cover-remove").style.display = "none";
  };

  document.getElementById("ed-save").onclick = async () => {
    const content = document.getElementById("ed-content").value;
    const isPublic = document.getElementById("ed-pub").checked;
    const title = (document.getElementById("ed-title").value.trim() || page.title) ;
    const subdomain = document.getElementById("ed-sub").value.trim();
    const description = document.getElementById("ed-desc").value.trim();
    const payload = { content, isPublic, title, subdomain, description };
    if (coverDataUrl !== null) payload.cover = coverDataUrl; // new data URL or '' to remove
    // Pro link controls: only send when changed (free users can still save).
    const pwEl = document.getElementById("ed-pw");
    const pwClear = document.getElementById("ed-pw-clear");
    if (pwEl && pwEl.value) payload.password = pwEl.value;
    else if (pwClear && pwClear.checked) payload.password = null;
    const expEl = document.getElementById("ed-exp");
    if (expEl) {
      const expVal = expEl.value ? new Date(expEl.value).getTime() : null;
      if (expVal !== (page.expiresAt ?? null)) payload.expiresAt = expVal;
    }
    try {
      await api(\`/api/pages/\${pageId}\`, { method: "PUT", body: JSON.stringify(payload), timeout: 60000 });
      toast(t.saved);
      coverDataUrl = null;
    } catch (err) {
      // 409 subdomain_taken → friendly message.
      if (err.status === 409 && /subdomain_taken/.test(String(err.message))) toast(t.subTakenMsg);
      else toast(t.saveFailed + err.message);
    }
  };
  document.getElementById("ed-open").onclick = () => { location.href = "/p/" + pageId; };
  document.getElementById("ed-back").onclick = () => { location.href = "/app" + (LANG === "zh" ? "?lang=zh" : ""); };
  // Ctrl/Cmd+S to save
  document.getElementById("ed-content").addEventListener("keydown", (e) => {
    if (e.key === "s" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); document.getElementById("ed-save").click(); }
  });
}

async function main() {
  const path = location.pathname;
  const params = new URLSearchParams(location.search);
  const oauthError = params.get("error") || params.get("error_description");

  if (path === "/") {
    // Home page: bind the copy button on each published-page card.
    const copiedMsg = LANG === "zh" ? "链接已复制 📋" : "Link copied 📋";
    document.querySelectorAll(".pub-url-copy").forEach((b) => {
      b.onclick = () => copyText(b.dataset.url, copiedMsg);
    });
    initLandingUpload();
    return;
  }
  // /p/:id is served server-side (raw HTML), no client shell needed.
  if (path.startsWith("/p/")) return;

  // Profile page (requires auth).
  if (path === "/profile") {
    let user;
    try {
      const res = await api("/api/me");
      user = res.user;
      sessionStorage.setItem("user", JSON.stringify(user));
    } catch (e) {
      if (e?.status === 401) return renderLogin(oauthError || null);
      return renderLogin(oauthError || (e?.message || null));
    }
    return renderProfilePage();
  }

  if (path.startsWith("/app")) {
    // Editor page needs auth + a page id.
    const pageId = params.get("pageId");
    if (path === "/app/editor" && pageId) {
      let user;
      try {
        const res = await api("/api/me");
        user = res.user;
      } catch (e) {
        if (e?.status === 401) return renderLogin(oauthError || null);
        return renderLogin(oauthError || (e?.message || null));
      }
      return renderEditor(pageId);
    }
    let user;
    try {
      const res = await api("/api/me");
      user = res.user;
      sessionStorage.setItem("user", JSON.stringify(user));
      try { sessionStorage.setItem("usage", JSON.stringify(res.usage || null)); } catch (e2) {}
    } catch (e) {
      if (e?.status === 401) return renderLogin(oauthError || null);
      return renderLogin(oauthError || (e?.message || null));
    }
    return renderShell(user);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", main);
} else {
  main();
}
`;

const esc = (s: string): string =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// --- SEO ---
export const SITE_URL = "https://hosthtml.online";
export const SITE_NAME = "HostHTML.Online";

// --- i18n ---
const LANG_EN = {
  htmlLang: "en",
  navManage: "My Pages",
  heroEyebrow: "HTML HOSTING",
  heroTitle: "Write HTML.\nShip a live page.",
  heroTagline:
    "Make your own WebApp, personal page or landing page — just upload the HTML. Get it live instantly at your own subdomain, no server setup, no build step. Public or private, viewable in any browser.",
  heroCta: "Start building — it’s free",
  heroSecondary: "View public pages",
  termPrompt: "index.html",
  termLive: "live",
  termDone: "✓ live at",
  termCmd: "hosthtml.online",
  pubTitle: "Recently published",
  pubEmpty: "No public pages yet. Sign in and publish your first HTML page.",
  prev: "← Prev",
  next: "Next →",
  fSubdomainT: "Your own subdomain",
  fSubdomainD: "Every public page gets a unique address like my-page.hosthtml.online. Share it anywhere.",
  fPrivT: "Private or public",
  fPrivD: "Keep pages private for yourself, or publish them publicly with one click. Private pages are never served.",
  fEditT: "Edit in the browser",
  fEditD: "Edit your HTML right in the app with a source editor. Ctrl/Cmd+S to save, instant updates.",
  fNoServerT: "No server setup",
  fNoServerD: "Hosted on Cloudflare's global edge. No servers to manage, no builds, just upload and go.",
  appTitle: "HostHTML.Online · Manage Your Hosted HTML Pages",
  appDesc: "Sign in and manage your hosted HTML pages on HostHTML.Online: create, edit, publish or make pages private.",
  appLoading: "Loading…",
  dateLocale: "en-US",
};
const LANG_ZH: typeof LANG_EN = {
  htmlLang: "zh-CN",
  navManage: "我的页面",
  heroEyebrow: "HTML 托管",
  heroTitle: "写一段 HTML，\n它就是一个活的网页。",
  heroTagline: "用它做你的网页工具、个人介绍页或落地页——上传 HTML 即刻上线，自动获得专属子域名。无需服务器、无需构建，公开或私有，任何浏览器都能打开。",
  heroCta: "开始创建 —— 免费",
  heroSecondary: "浏览公开页面",
  termPrompt: "index.html",
  termLive: "在线",
  termDone: "✓ 已上线：",
  termCmd: "hosthtml.online",
  pubTitle: "最新发布",
  pubEmpty: "还没有公开页面。登录并发布你的第一个 HTML 页面吧。",
  prev: "← 上一页",
  next: "下一页 →",
  fSubdomainT: "专属子域名",
  fSubdomainD: "每个公开页面都有专属地址，如 my-page.hosthtml.online。随处分享。",
  fPrivT: "私有或公开",
  fPrivD: "页面可设为仅自己可见，也可一键公开分享。私有页面永不被访问。",
  fEditT: "浏览器内编辑",
  fEditD: "在应用内用源码编辑器直接编辑 HTML。Ctrl/Cmd+S 保存，即时生效。",
  fNoServerT: "无需服务器",
  fNoServerD: "托管在 Cloudflare 全球边缘。无需管理服务器、无需构建，上传即用。",
  appTitle: "HostHTML.Online 应用 · 管理你的托管页面",
  appDesc: "登录 HostHTML.Online 管理你的托管 HTML 页面：创建、编辑、发布或设为私有。",
  appLoading: "加载中…",
  dateLocale: "zh-CN",
};

// Redirect to the persisted language (localStorage "hh-lang") if the current
// URL doesn't carry a ?lang= override and the persisted language differs from
// the server-rendered one. Runs early in <head> to avoid a flash.
const LANG_REDIRECT_JS = `(function () {
  try {
    var saved = localStorage.getItem("hh-lang");
    if (saved !== "zh" && saved !== "en") return;
    var params = new URLSearchParams(location.search);
    if (params.has("lang")) return; // explicit override wins
    var cur = ${JSON.stringify("${IS_ZH}")} === "zh" ? "zh" : "en";
    if (saved !== cur) {
      params.set("lang", saved);
      location.replace(location.pathname + "?" + params.toString());
    }
  } catch (e) {}
})();`;

const SEO_KEYWORDS =
  "html hosting, free html hosting, host html page, share html online, html editor online, publish html, html web hosting, online html host, static html hosting, hosthtml";

/** Standard meta + Open Graph + Twitter + canonical for a page. */
function seoMeta(opts: { title: string; desc: string; path: string; type?: string }): string {
  const url = SITE_URL + opts.path;
  const type = opts.type || "website";
  const img = SITE_URL + "/og-image.png";
  return `\n<meta name="keywords" content="${SEO_KEYWORDS}" />
<link rel="canonical" href="${url}" />
<meta property="og:site_name" content="${SITE_NAME}" />
<meta property="og:title" content="${esc(opts.title)}" />
<meta property="og:description" content="${esc(opts.desc)}" />
<meta property="og:type" content="${type}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${img}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(opts.title)}" />
<meta name="twitter:description" content="${esc(opts.desc)}" />
<meta name="twitter:image" content="${img}" />`;
}

/** JSON-LD WebSite structured data. */
const JSONLD_WEBSITE = `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "HostHTML.Online",
  "url": "${SITE_URL}",
  "description": "Free HTML hosting. Turn your HTML into a WebApp, personal page or landing page — upload to go live instantly on your own subdomain, public or private.",
  "potentialAction": {
    "@type": "SearchAction",
    "target": "${SITE_URL}/?q={search_term_string}",
    "query-input": "required name=search_term_string"
  }
}
</script>`;

const BASE_CSS = `
  :root { color-scheme: light; --bg:#fff; --fg:#1f2328; --text:#1f2328; --border:#d8dee4; --muted:#59636e; --accent:#0969da; --bg-elev:#fff; --bg-soft:rgba(0,0,0,.04); --nav-bg:rgba(255,255,255,.85); --hero-grad:linear-gradient(90deg,#4f8cff,#7c5cff); }
  @media (prefers-color-scheme: dark) { :root { color-scheme: dark; --bg:#0d1117; --fg:#e6edf3; --text:#e6edf3; --border:#30363d; --muted:#8b949e; --accent:#4f8cff; --bg-elev:#161b22; --bg-soft:rgba(255,255,255,.05); --nav-bg:rgba(13,17,23,.85); } }
  html[data-theme="light"] { color-scheme: light; --bg:#fff; --fg:#1f2328; --text:#1f2328; --border:#d8dee4; --muted:#59636e; --accent:#0969da; --bg-elev:#fff; --bg-soft:rgba(0,0,0,.04); }
  html[data-theme="dark"] { color-scheme: dark; --bg:#0d1117; --fg:#e6edf3; --text:#e6edf3; --border:#30363d; --muted:#8b949e; --accent:#4f8cff; --bg-elev:#161b22; --bg-soft:rgba(255,255,255,.05); }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--fg); font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif; line-height:1.6; -webkit-font-smoothing:antialiased; }
  a { color: var(--accent); }
  .nav-wrap { position: sticky; top: 0; z-index: 50; background: var(--nav-bg); backdrop-filter: blur(12px); border-bottom: 1px solid var(--border); }
  nav { width: 100%; padding: 12px 24px; display: flex; align-items: center; gap: 10px; }
  nav .brand { font-weight: 700; font-size: 16px; color: var(--text); text-decoration: none; display: flex; align-items: center; gap: 8px; }
  nav .brand .logo { width: 26px; height: 26px; border-radius: 7px; background: var(--hero-grad); display: inline-flex; align-items: center; justify-content: center; font-size: 14px; color: #fff; font-weight: 800; }
  nav .center { margin: 0 auto; display: flex; gap: 4px; }
  nav .right { display: flex; gap: 8px; align-items: center; }
  .btn { display: inline-flex; align-items: center; gap: 8px; background: var(--accent); color: #fff !important; border: 0; border-radius: 9px; padding: 9px 18px; font-size: 14px; font-weight: 600; cursor: pointer; text-decoration: none !important; }
  .btn:hover { filter: brightness(1.08); }
  .btn.ghost { background: transparent; color: var(--text) !important; border: 1px solid var(--border); }
  .icon-btn { display: inline-flex; align-items: center; justify-content: center; min-width: 34px; height: 34px; padding: 0 10px; border-radius: 9px; border: 1px solid var(--border); background: var(--bg-elev); color: var(--text); font-size: 12.5px; font-weight: 600; cursor: pointer; text-decoration: none !important; transition: background .12s; }
  .icon-btn:hover { background: var(--bg-soft); }
  .wrap { max-width: 860px; margin: 0 auto; padding: 32px 24px 60px; }
  .card { border: 1px solid var(--border); border-radius: 12px; padding: 20px; background: var(--bg-elev); }
  .muted { opacity: .7; font-size: 13px; }
  textarea, input { padding: 10px 12px; border-radius: 9px; border: 1px solid var(--border); background: transparent; color: inherit; font-family: inherit; font-size: 14px; }
  textarea { width: 100%; min-height: 60vh; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; line-height: 1.6; resize: vertical; }
  .row { display: flex; gap: 10px; align-items: center; }
  /* my pages card grid */
  ul.pages { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
  ul.pages a { font-weight: 600; color: var(--text); text-decoration: none; }
  ul.pages a:hover { color: var(--accent); }
  .my-card { border: 1px solid var(--border); border-radius: 12px; overflow: hidden; background: var(--bg-elev); transition: transform .12s, box-shadow .12s, border-color .12s; display: flex; flex-direction: column; }
  .my-card:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,.08); border-color: var(--accent); }
  .my-card-cover { aspect-ratio: 16 / 9; width: 100%; background-color: var(--bg-soft); background-size: cover; background-position: center; display: flex; align-items: center; justify-content: center; flex: none; }
  .my-card-cover-ph { font-size: 26px; color: var(--muted); font-family: ui-monospace, monospace; }
  .my-card-body { padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
  .my-card-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .my-card-title { font-weight: 650; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .my-card-desc { color: var(--muted); font-size: 13px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .my-card-url { display: flex; align-items: center; gap: 6px; background: var(--bg-soft); border-radius: 7px; padding: 4px 8px; }
  .my-url-text { font-size: 11.5px; color: var(--muted); font-family: ui-monospace, monospace; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .my-url-copy { flex: none; border: 0; background: transparent; color: var(--muted); cursor: pointer; font-size: 13px; padding: 2px; }
  .my-url-copy:hover { color: var(--accent); }
  .my-card-meta { font-size: 12px; color: var(--muted); }
  .vis { font-size: 12px; padding: 2px 8px; border-radius: 20px; flex: none; }
  .vis.pub { background: rgba(46,160,67,.15); color: #2da44e; }
  .vis.priv { background: rgba(177,186,196,.2); color: var(--muted); }
  .plan-pill { display:inline-block; font-size:11px; font-weight:600; padding:1px 7px; border-radius:999px; vertical-align:1px; }
  .plan-pill.free { background: var(--bg-soft); color: var(--muted); border: 1px solid var(--border); }
  .plan-pill.pro { background: color-mix(in srgb, #7c5cff 14%, transparent); color: #7c5cff; border: 1px solid rgba(124,92,255,.45); }
  .page-actions { display: flex; gap: 6px; flex-wrap: wrap; }
  .page-actions button { padding: 5px 11px; font-size: 12.5px; border-radius: 7px; border: 1px solid var(--border); background: transparent; color: var(--text); cursor: pointer; }
  .page-actions button:hover { background: var(--bg-soft); }
  .page-actions button.edit { border-color: rgba(47,129,247,.5); color: #2f81f7; }
  .page-actions button.pub-toggle { border-color: rgba(46,160,67,.5); color: #2da44e; }
  .page-actions button.del { border-color: rgba(248,81,73,.5); color: #f85149; }
  .page-actions button.stats { border-color: rgba(124,92,255,.55); color: #7c5cff; }
  .my-card-stats { margin-top: 8px; padding: 7px 10px; border-radius: 8px; background: var(--bg-soft); border: 1px dashed var(--border); font-size: 12.5px; color: var(--text); line-height: 1.5; }
  /* editor title input + advanced settings */
  .ed-title-input { flex: 1; font-size: 20px; font-weight: 700; border: 1px solid var(--border); border-radius: 9px; padding: 8px 12px; background: transparent; color: var(--text); min-width: 0; }
  .ed-advanced { border: 1px dashed var(--border); border-radius: 10px; padding: 12px 14px; margin-bottom: 12px; }
  .hero { text-align: center; padding: 60px 20px 40px; }
  .hero h1 { font-size: 40px; margin: 0 0 12px; letter-spacing: -.02em; }
  .hero p { font-size: 17px; color: var(--muted); max-width: 640px; margin: 0 auto 28px; }
  .provider-btn { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 11px 16px; border-radius: 9px; border: 1px solid var(--border); background: var(--bg-elev); color: var(--text); text-decoration: none; font-weight: 500; cursor: pointer; font-size: 15px; }
  .provider-btn:hover { background: var(--bg-soft); }
  .login-box { max-width: 380px; margin: 40px auto; }
  .toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background: #161b22; color: #e6edf3; padding: 12px 20px; border-radius: 10px; font-size: 14px; box-shadow: 0 8px 30px rgba(0,0,0,.4); display: none; z-index: 100; }
  .toast.show { display: block; }
  /* in-page dialogs (replace native confirm/prompt) */
  .dlg-overlay { position: fixed; inset: 0; z-index: 200; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(0,0,0,.45); backdrop-filter: blur(2px); opacity: 0; transition: opacity .16s ease; }
  .dlg-overlay.open { opacity: 1; }
  .dlg-overlay.closing { opacity: 0; }
  .dlg { width: 100%; max-width: 400px; background: var(--bg-elev); border: 1px solid var(--border); border-radius: 14px; padding: 22px; box-shadow: 0 16px 48px rgba(0,0,0,.25); transform: translateY(8px) scale(.97); transition: transform .16s ease; }
  .dlg-overlay.open .dlg { transform: translateY(0) scale(1); }
  .dlg-title { font-weight: 650; font-size: 16px; margin-bottom: 6px; color: var(--text); }
  .dlg-msg { color: var(--muted); font-size: 14px; line-height: 1.5; }
  .dlg-input { width: 100%; box-sizing: border-box; margin-top: 12px; padding: 10px 12px; border-radius: 9px; border: 1px solid var(--border); background: var(--bg); color: var(--text); font-size: 14px; }
  .dlg-input:focus { outline: none; border-color: var(--accent); }
  .dlg-input.dlg-input-err { border-color: #ef4444; }
  .dlg-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 18px; }
  .dlg-btn { padding: 9px 16px; border-radius: 9px; border: 1px solid var(--border); background: var(--bg-elev); color: var(--text); font-size: 14px; cursor: pointer; transition: background .12s, border-color .12s, filter .12s; }
  .dlg-btn:hover { background: var(--bg-soft); }
  .dlg-btn-ok { background: var(--accent); border-color: var(--accent); color: #fff; font-weight: 550; }
  .dlg-btn-ok:hover { background: var(--accent); filter: brightness(1.08); }
  .dlg-btn-danger { background: #ef4444; border-color: #ef4444; }
  .dlg-btn-danger:hover { background: #ef4444; filter: brightness(1.08); }
  @media (prefers-reduced-motion: reduce) { .dlg-overlay, .dlg, .dlg-btn { transition: none; } }
  .features { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px; margin-top: 30px; }
  .feature { border: 1px solid var(--border); border-radius: 14px; padding: 22px; background: var(--bg-elev); }
  .feature h3 { margin: 0 0 8px; font-size: 17px; }
  .feature p { margin: 0; color: var(--muted); font-size: 14px; }
  .feature .icon { font-size: 22px; margin-bottom: 10px; }
  .subdomain-demo { display: inline-flex; align-items: center; gap: 6px; background: var(--bg-soft); border-radius: 8px; padding: 3px 10px; font-family: ui-monospace, monospace; font-size: 13px; color: var(--accent); }
  /* recently published cards */
  .pub-section { margin-top: 44px; }
  .pub-section h2 { font-size: 20px; margin: 0 0 14px; }
  .pub-search { display: flex; gap: 8px; max-width: 460px; margin: 0 0 18px; }
  .pub-search input { flex: 1; padding: 9px 12px; border-radius: 9px; border: 1px solid var(--border); background: var(--bg-elev); color: var(--text); font-size: 14px; }
  .pub-search input:focus { outline: none; border-color: var(--accent); }
  .pub-search button { padding: 9px 16px; border-radius: 9px; border: 1px solid var(--border); background: var(--bg-elev); color: var(--text); font-size: 14px; cursor: pointer; }
  .pub-search button:hover { background: var(--bg-soft); border-color: var(--accent); color: var(--accent); }
  .pub-list { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
  .pub-card { border: 1px solid var(--border); border-radius: 12px; overflow: hidden; background: var(--bg-elev); transition: transform .12s, box-shadow .12s, border-color .12s; }
  .pub-card:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,.08); border-color: var(--accent); }
  .pub-card-link { text-decoration: none !important; display: block; }
  .pub-cover { aspect-ratio: 16 / 9; width: 100%; background-color: var(--bg-soft); background-size: cover; background-position: center; display: flex; align-items: center; justify-content: center; }
  .pub-cover-placeholder { font-size: 28px; color: var(--muted); font-family: ui-monospace, monospace; }
  .pub-card-body { padding: 12px 14px 8px; }
  .pub-card-title { font-weight: 650; color: var(--text); font-size: 15px; margin-bottom: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pub-card-desc { color: var(--muted); font-size: 13px; margin-bottom: 8px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .pub-card-footer { padding: 0 14px 14px; }
  .pub-card-url { display: flex; align-items: center; gap: 6px; background: var(--bg-soft); border-radius: 7px; padding: 4px 8px; margin-bottom: 6px; }
  .pub-url-text { font-size: 11.5px; color: var(--muted); font-family: ui-monospace, monospace; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pub-url-copy { flex: none; border: 0; background: transparent; color: var(--muted); cursor: pointer; font-size: 13px; padding: 2px; }
  .pub-url-copy:hover { color: var(--accent); }
  .pub-card-meta { font-size: 12px; color: var(--muted); }
  .pub-list li.empty { grid-column: 1 / -1; justify-self: center; color: var(--muted); padding: 20px; }
  .pager { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 22px; }
  .pager .pg { padding: 6px 14px; border: 1px solid var(--border); border-radius: 8px; color: var(--text); text-decoration: none; font-size: 13px; }
  .pager .pg:hover { background: var(--bg-soft); border-color: var(--accent); color: var(--accent); }
  .pager .pg.off { opacity: .4; pointer-events: none; }
  .pager .pg-now { font-size: 13px; color: var(--muted); }
  @media (max-width: 640px) { .hero h1 { font-size: 30px; } ul.pages { grid-template-columns: 1fr; } }
`;

/** Landing (home) page only — terminal-style hero, distinctive typography. */
const LANDING_CSS = `
  .wrap.landing { max-width: 940px; }
  .hero { text-align: center; padding: 56px 0 8px; }
  .hero-eyebrow { display:inline-block; font-family:'JetBrains Mono',ui-monospace,monospace; font-size:12px; font-weight:500; letter-spacing:.14em; text-transform:uppercase; color:var(--accent); border:1px solid var(--border); padding:4px 12px; border-radius:999px; margin:0 0 18px; background:var(--bg-soft); }
  .hero-title { font-family:'Space Grotesk',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif; font-size:clamp(40px,7vw,66px); line-height:1.03; letter-spacing:-.03em; font-weight:600; margin:0 0 18px; color:var(--text); }
  .hero-sub { font-size:17px; color:var(--muted); max-width:600px; margin:0 auto 30px; line-height:1.65; }
  .hero-actions { display:flex; gap:12px; justify-content:center; flex-wrap:wrap; margin-bottom:44px; }
  .hero-actions .btn { padding:11px 22px; font-size:15px; }
  /* terminal window */
  .term { max-width:560px; margin:0 auto 0; text-align:left; border:1px solid var(--border); border-radius:14px; overflow:hidden; background:var(--bg-elev); box-shadow:0 20px 50px rgba(0,0,0,.08); }
  .term-bar { display:flex; align-items:center; gap:6px; padding:10px 14px; border-bottom:1px solid var(--border); background:var(--bg-soft); }
  .term-dot { width:11px; height:11px; border-radius:50%; }
  .term-dot.r { background:#ff5f57; } .term-dot.y { background:#febc2e; } .term-dot.g { background:#28c840; }
  .term-file { margin-left:10px; font-family:'JetBrains Mono',ui-monospace,monospace; font-size:12px; color:var(--muted); }
  .term-body { padding:18px 20px 20px; }
  .term-code { margin:0 0 14px; font-family:'JetBrains Mono',ui-monospace,monospace; font-size:14px; line-height:1.7; white-space:pre; overflow-x:auto; color:var(--text); }
  .term-code .tag { color:var(--accent); }
  .term-code .hl { color:var(--brand-2,#7c5cff); font-weight:500; }
  .term-status { display:flex; align-items:center; gap:8px; font-family:'JetBrains Mono',ui-monospace,monospace; font-size:13px; color:var(--muted); border-top:1px solid var(--border); padding-top:14px; }
  .term-live { width:9px; height:9px; border-radius:50%; background:#2da44e; box-shadow:0 0 0 0 rgba(45,164,78,.6); animation:pulse 2.4s infinite; }
  .term-url { color:var(--accent); }
  @keyframes pulse { 0%{box-shadow:0 0 0 0 rgba(45,164,78,.55);} 70%{box-shadow:0 0 0 8px rgba(45,164,78,0);} 100%{box-shadow:0 0 0 0 rgba(45,164,78,0);} }
  /* features */
  .features { display:grid; grid-template-columns:repeat(auto-fit,minmax(230px,1fr)); gap:14px; margin-top:56px; border-top:1px solid var(--border); padding-top:40px; }
  .feature { border:0; border-radius:0; padding:0; background:transparent; border-top:1px solid var(--border); padding-top:16px; }
  .feature-no { display:block; font-family:'JetBrains Mono',ui-monospace,monospace; font-size:12px; color:var(--muted); letter-spacing:.08em; margin-bottom:8px; }
  .feature h3 { font-family:'Space Grotesk',-apple-system,sans-serif; margin:0 0 6px; font-size:16px; letter-spacing:-.01em; }
  .feature p { margin:0; color:var(--muted); font-size:13.5px; line-height:1.6; }
  .feature .icon { display:none; }
  /* published section */
  .pub-section { margin-top:48px; }
  .pub-head h2 { font-family:'Space Grotesk',-apple-system,sans-serif; font-size:22px; letter-spacing:-.02em; margin:0 0 14px; }
  .pub-card { transition:transform .15s ease, box-shadow .15s ease, border-color .15s ease; }
  .pub-card:hover { transform:translateY(-3px); box-shadow:0 12px 30px rgba(0,0,0,.1); }
  @media (prefers-reduced-motion: reduce) { .term-live{animation:none;} .pub-card,.term{transition:none;} }
  @media (max-width:640px){ .hero{padding-top:40px;} .hero-title{font-size:38px;} .hero-actions{flex-direction:column;} .hero-actions .btn{width:100%;justify-content:center;} .term-body{overflow-x:auto;} }
  /* upload zone on the landing page */
  .upload-section { margin: 8px 0 10px; }
  .upload-drop { display:flex; align-items:center; gap:16px; flex-wrap:wrap; border:1.5px dashed var(--border); border-radius:16px; padding:18px 22px; background:var(--bg-elev); cursor:pointer; transition:border-color .15s, background .15s, transform .15s; }
  .upload-drop:hover, .upload-drop.over { border-color:var(--accent); background:var(--bg-soft); }
  .upload-drop:focus-visible { outline:none; border-color:var(--accent); box-shadow:0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent); }
  .upload-drop.busy { opacity:.6; pointer-events:none; }
  .upload-ico { width:44px; height:44px; flex:none; border-radius:12px; background:var(--hero-grad); display:flex; align-items:center; justify-content:center; color:#fff; }
  .upload-ico svg { width:22px; height:22px; }
  .upload-txt { flex:1; min-width:220px; }
  .upload-txt strong { display:block; font-size:16px; margin-bottom:3px; letter-spacing:-.01em; }
  .upload-txt span { color:var(--muted); font-size:13px; line-height:1.5; }
  .upload-btn { flex:none; padding:9px 16px; font-size:14px; pointer-events:none; }
  .upload-err { color:#ef4444; font-size:13px; margin:8px 2px 0; }
  /* login dialog (same look as the app dialog) */
  .provider-btn { display:flex; align-items:center; justify-content:center; gap:10px; padding:11px 16px; border-radius:9px; border:1px solid var(--border); background:var(--bg-elev); color:var(--text); font-weight:500; cursor:pointer; font-size:15px; }
  .provider-btn:hover { background:var(--bg-soft); }
  .dlg-overlay { position:fixed; inset:0; z-index:200; display:flex; align-items:center; justify-content:center; padding:20px; background:rgba(0,0,0,.45); backdrop-filter:blur(2px); opacity:0; transition:opacity .16s ease; }
  .dlg-overlay.open { opacity:1; }
  .dlg-overlay.closing { opacity:0; }
  .dlg { width:100%; max-width:400px; background:var(--bg-elev); border:1px solid var(--border); border-radius:14px; padding:22px; box-shadow:0 16px 48px rgba(0,0,0,.25); transform:translateY(8px) scale(.97); transition:transform .16s ease; }
  .dlg-overlay.open .dlg { transform:translateY(0) scale(1); }
  .dlg-title { font-weight:650; font-size:16px; margin-bottom:6px; color:var(--text); }
  .dlg-msg { color:var(--muted); font-size:14px; line-height:1.5; }
  .dlg-actions { display:flex; justify-content:flex-end; gap:8px; margin-top:18px; }
  .dlg-btn { padding:9px 16px; border-radius:9px; border:1px solid var(--border); background:var(--bg-elev); color:var(--text); font-size:14px; cursor:pointer; }
  .dlg-btn:hover { background:var(--bg-soft); }
  @media (max-width:640px){ .upload-drop{ padding:16px; } .upload-btn{ width:100%; text-align:center; } }
`;

export interface AppProps {
  path: string;
  lang?: string;
}

function NAVBAR(isZh: boolean): string {
  const L = isZh ? LANG_ZH : LANG_EN;
  const other = isZh ? "en" : "zh";
  return `
  <div class="nav-wrap">
    <nav>
      <a href="/" class="brand"><span class="logo">&lt;/&gt;</span> HostHTML.Online</a>
      <div class="center">
        <a class="nav-link" href="/about${isZh ? "?lang=zh" : ""}" style="color:var(--text);text-decoration:none;font-size:14px;padding:6px 10px;border-radius:7px;">${isZh ? "关于" : "About"}</a>
        <a class="nav-link" href="/contact${isZh ? "?lang=zh" : ""}" style="color:var(--text);text-decoration:none;font-size:14px;padding:6px 10px;border-radius:7px;">${isZh ? "联系" : "Contact"}</a>
        <a class="nav-link" href="/auth.md" style="color:var(--text);text-decoration:none;font-size:14px;padding:6px 10px;border-radius:7px;">auth.md</a>
        <a class="nav-link" href="/docs${isZh ? "?lang=zh" : ""}" style="color:var(--text);text-decoration:none;font-size:14px;padding:6px 10px;border-radius:7px;">API</a>
      </div>
      <div class="right">
        <a class="btn ghost" href="/app${isZh ? "?lang=zh" : ""}">⬆ ${L.navManage}</a>
        <a class="icon-btn lang-btn" id="lang-toggle" href="#" title="${other === "zh" ? "中文" : "English"}" aria-label="language">${isZh ? "EN" : "中文"}</a>
      </div>
    </nav>
  </div>
  <script>
  (function () {
    var btn = document.getElementById("lang-toggle");
    if (!btn) return;
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      var to = ${JSON.stringify(other)};
      try { localStorage.setItem("hh-lang", to); } catch (err) {}
      var p = location.pathname;
      var q = new URLSearchParams(location.search);
      q.set("lang", to);
      location.href = p + "?" + q.toString();
    });
  })();
  </script>`;
}

/** Generic app shell — the client app.js decides login vs dashboard. */
export function renderApp(props: AppProps): string {
  const isZh = props.lang === "zh";
  const L = isZh ? LANG_ZH : LANG_EN;
  const title = L.appTitle;
  const desc = L.appDesc;
  return `<!doctype html>
<html lang="${L.htmlLang}">
<head>
${GTM_HEAD}
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<meta name="description" content="${desc}" />
<meta name="robots" content="noindex, nofollow" />
${seoMeta({ title, desc, path: props.path, type: "webapp" })}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%234f8cff'/%3E%3Cstop offset='1' stop-color='%237c5cff'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='14' fill='url(%23g)'/%3E%3Cpath d='M20 20h24v6H26v6h14v6H26v6h18v6H20z' fill='%23fff'/%3E%3C/svg%3E" />
<script>
(function () {
  try {
    var t = localStorage.getItem("hh-theme");
    if (t !== "light" && t !== "dark") t = (window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches) ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", t);
  } catch (e) {}
})();
</script>
<script>${LANG_REDIRECT_JS.replace(/\$\{IS_ZH\}/g, isZh ? "zh" : "en")}</script>
<style>
${BASE_CSS}
</style>
</head>
<body>
${GTM_BODY}
  ${NAVBAR(isZh)}
  <main id="root" class="wrap">${L.appLoading}</main>
  <div class="toast" id="toast"></div>
  <script>${CLIENT_JS}</script>
</body>
</html>`;
}

export interface PublicPage {
  id: string;
  title: string;
  subdomain: string | null;
  cover: string | null;
  description: string | null;
  updatedAt: number;
  slug: string;
}

/** Landing page. */
export function renderLanding(
  opts: { pages: PublicPage[]; page: number; totalPages: number; lang?: string; q?: string } = { pages: [], page: 1, totalPages: 1 },
): string {
  const isZh = opts.lang === "zh";
  const L = isZh ? LANG_ZH : LANG_EN;
  const searchQuery = opts.q || "";
  const title = isZh ? "HostHTML.Online · 免费 HTML 托管、编辑与分享" : "HostHTML.Online · Free HTML Hosting, Editor & Sharing";
  const desc = isZh
    ? "免费 HTML 托管，把 HTML 变成你的网页工具、个人介绍页或落地页。上传即刻上线，自动获得专属子域名；可公开分享或设为私有，无需服务器，任何浏览器都能打开。"
    : "Free HTML hosting to turn your HTML into a WebApp, personal page or landing page. Upload to go live instantly on your own subdomain — public or private, no server setup, works in any browser.";

  // Paginated list of recently published pages, shown as cards.
  const listItems = opts.pages.length
    ? opts.pages
        .map(
          (p) => `
        <li class="pub-card">
          <a class="pub-card-link" href="/p/${esc(p.id)}">
            <div class="pub-cover" ${p.cover ? `style="background-image:url('https://hosthtml.online/covers/${esc(p.id)}')"` : ""}>${p.cover ? "" : '<span class="pub-cover-placeholder">&lt;/&gt;</span>'}</div>
            <div class="pub-card-body">
              <div class="pub-card-title">${esc(p.title) || "(untitled)"}</div>
              ${p.description ? `<div class="pub-card-desc">${esc(p.description)}</div>` : ""}
            </div>
          </a>
          <div class="pub-card-footer">
            <div class="pub-card-url">${p.subdomain ? `<span class="pub-url-text">${esc(p.subdomain)}.hosthtml.online</span>` : `<span class="pub-url-text">hosthtml.online/p/${esc(p.id)}</span>`}<button class="pub-url-copy" data-url="${esc(p.subdomain ? "https://" + p.subdomain + ".hosthtml.online" : "/p/" + p.id)}" title="copy">📋</button></div>
            <div class="pub-card-meta">${new Date(p.updatedAt).toLocaleDateString(L.dateLocale)}</div>
          </div>
        </li>`,
        )
        .join("")
    : `<li class="empty">${L.pubEmpty}</li>`;

  // Pagination controls (keep the search query).
  const qs = searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : "";
  let pager = "";
  if (opts.totalPages > 1) {
    const prevHref = opts.page > 1 ? `/?lang=${isZh ? "zh" : "en"}&page=${opts.page - 1}${qs}` : null;
    const nextHref = opts.page < opts.totalPages ? `/?lang=${isZh ? "zh" : "en"}&page=${opts.page + 1}${qs}` : null;
    pager = `<div class="pager">
      ${prevHref ? `<a class="pg" href="${prevHref}">${L.prev}</a>` : `<span class="pg off">${L.prev}</span>`}
      <span class="pg-now">${opts.page} / ${opts.totalPages}</span>
      ${nextHref ? `<a class="pg" href="${nextHref}">${L.next}</a>` : `<span class="pg off">${L.next}</span>`}
    </div>`;
  }

  // Search box + result heading.
  const searchBox = `<form class="pub-search" action="/" method="get">
    <input type="hidden" name="lang" value="${isZh ? "zh" : "en"}" />
    <input type="text" name="q" value="${esc(searchQuery)}" placeholder="${isZh ? "搜索公开页面名称或描述…" : "Search public pages by name or description…"}" />
    <button type="submit">${isZh ? "搜索" : "Search"}</button>
  </form>`;

  return `<!doctype html>
<html lang="${L.htmlLang}">
<head>
${GTM_HEAD}
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<meta name="description" content="${desc}" />
${seoMeta({ title, desc, path: "/" })}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%234f8cff'/%3E%3Cstop offset='1' stop-color='%237c5cff'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='14' fill='url(%23g)'/%3E%3Cpath d='M20 20h24v6H26v6h14v6H26v6h18v6H20z' fill='%23fff'/%3E%3C/svg%3E" />
${JSONLD_WEBSITE}
<script>${LANG_REDIRECT_JS.replace(/\$\{IS_ZH\}/g, isZh ? "zh" : "en")}</script>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
<style>
${BASE_CSS}
${LANDING_CSS}
</style>
</head>
<body>
${GTM_BODY}
  ${NAVBAR(isZh)}
  <main class="wrap landing">
    <section class="hero">
      <p class="hero-eyebrow">${L.heroEyebrow}</p>
      <h1 class="hero-title">${(L.heroTitle || "HostHTML.Online").replace(/\n/g, "<br />")}</h1>
      <p class="hero-sub">${L.heroTagline}</p>
      <div class="hero-actions">
        <a class="btn" href="/app${isZh ? "?lang=zh" : ""}">${L.heroCta}</a>
        <a class="btn ghost" href="#pub">${L.heroSecondary}</a>
      </div>

      <div class="term" role="presentation">
        <div class="term-bar">
          <span class="term-dot r"></span><span class="term-dot y"></span><span class="term-dot g"></span>
          <span class="term-file">${L.termPrompt}</span>
        </div>
        <div class="term-body">
<pre class="term-code"><span class="tag">&lt;!doctype html&gt;</span>
<span class="tag">&lt;title&gt;</span>Hello, world<span class="tag">&lt;/title&gt;</span>
<span class="tag">&lt;h1&gt;</span>Your idea, <span class="hl">live</span>.<span class="tag">&lt;/h1&gt;</span>
<span class="tag">&lt;p&gt;</span>Uploaded in 0.4s. No server. No build.<span class="tag">&lt;/p&gt;</span></pre>
          <div class="term-status">
            <span class="term-live"></span> ${L.termLive} — <span class="term-url">${esc("your-page")}.hosthtml.online</span>
          </div>
        </div>
      </div>
    </section>

    <section class="upload-section" id="upload" aria-label="${isZh ? "上传 HTML" : "Upload HTML"}">
      <input id="landing-file" type="file" accept=".html,.htm,text/html" hidden />
      <div class="upload-drop" id="landing-drop" role="button" tabindex="0">
        <span class="upload-ico"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13V4M6.5 7.2L10 3.7l3.5 3.5M4 13.5v1.7A1.8 1.8 0 005.8 17h8.4a1.8 1.8 0 001.8-1.8v-1.7"/></svg></span>
        <span class="upload-txt">
          <strong>${isZh ? "上传 HTML，立刻上线" : "Upload HTML, go live instantly"}</strong>
          <span>${isZh ? "把 .html 文件拖到这里，或点击选择。未登录会先弹出登录框（Google 一键登录）。" : "Drop an .html file here or click to choose. Not signed in? The sign-in box pops up (Google one-click)."}</span>
        </span>
        <span class="btn upload-btn">${isZh ? "选择 HTML 文件" : "Choose HTML file"}</span>
      </div>
      <p class="upload-err" id="landing-err" hidden></p>
    </section>

    <section class="pub-section" id="pub">
      ${searchBox}
      <div class="pub-head">
        <h2>${searchQuery ? (isZh ? `搜索结果：${esc(searchQuery)}` : `Results for “${esc(searchQuery)}”`) : L.pubTitle}</h2>
      </div>
      <ul class="pub-list">${listItems}</ul>
      ${pager}
    </section>

    <section class="features">
      <div class="feature">
        <span class="feature-no">01</span>
        <h3>${L.fSubdomainT}</h3>
        <p>${L.fSubdomainD}</p>
      </div>
      <div class="feature">
        <span class="feature-no">02</span>
        <h3>${L.fPrivT}</h3>
        <p>${L.fPrivD}</p>
      </div>
      <div class="feature">
        <span class="feature-no">03</span>
        <h3>${L.fEditT}</h3>
        <p>${L.fEditD}</p>
      </div>
      <div class="feature">
        <span class="feature-no">04</span>
        <h3>${L.fNoServerT}</h3>
        <p>${L.fNoServerD}</p>
      </div>
    </section>
  </main>
  <script>${CLIENT_JS}</script>
</body>
</html>`;
}

/** A user's public profile page (served at <userSub>.hosthtml.online). */
export function renderProfile(opts: {
  name: string;
  image: string | null;
  subdomain: string;
  pages: PublicPage[];
}): string {
  const pubCards = opts.pages.length
    ? opts.pages
        .map(
          (p) => `
        <li class="pub-card">
          <a class="pub-card-link" href="https://${esc(opts.subdomain)}.hosthtml.online/p/${esc(p.id)}">
            <div class="pub-cover" ${p.cover ? `style="background-image:url('https://hosthtml.online/covers/${esc(p.id)}')"` : ""}>${p.cover ? "" : '<span class="pub-cover-placeholder">&lt;/&gt;</span>'}</div>
            <div class="pub-card-body">
              <div class="pub-card-title">${esc(p.title) || "(untitled)"}</div>
              ${p.description ? `<div class="pub-card-desc">${esc(p.description)}</div>` : ""}
            </div>
          </a>
          <div class="pub-card-footer">
            <div class="pub-card-url"><span class="pub-url-text">${esc(opts.subdomain)}.hosthtml.online/${esc(p.slug || p.id)}</span><button class="pub-url-copy" data-url="https://${esc(opts.subdomain)}.hosthtml.online/${esc(p.slug || p.id)}" title="copy">📋</button></div>
            <div class="pub-card-meta">${new Date(p.updatedAt).toLocaleDateString()}</div>
          </div>
        </li>`,
        )
        .join("")
    : `<li class="empty">No public pages yet.</li>`;

  return `<!doctype html>
<html lang="en">
<head>
${GTM_HEAD}
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(opts.name)} · ${esc(opts.subdomain)}.hosthtml.online</title>
<meta name="description" content="Published pages and profile of ${esc(opts.name)} on HostHTML.Online." />
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%234f8cff'/%3E%3Cstop offset='1' stop-color='%237c5cff'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='14' fill='url(%23g)'/%3E%3Cpath d='M20 20h24v6H26v6h14v6H26v6h18v6H20z' fill='%23fff'/%3E%3C/svg%3E" />
<style>
${BASE_CSS}
.pf-header { text-align: center; padding: 40px 20px 10px; }
.pf-avatar { width: 84px; height: 84px; border-radius: 50%; object-fit: cover; border: 3px solid var(--border); margin: 0 auto 14px; display: block; }
.pf-avatar-ph { width: 84px; height: 84px; border-radius: 50%; background: var(--bg-soft); display: flex; align-items: center; justify-content: center; font-size: 34px; color: var(--muted); margin: 0 auto 14px; }
.pf-name { font-size: 24px; font-weight: 700; margin: 0 0 6px; }
.pf-url { font-size: 14px; color: var(--accent); font-family: ui-monospace, monospace; }
</style>
</head>
<body>
${GTM_BODY}
  <main class="wrap">
    <section class="pf-header">
      ${opts.image ? `<img class="pf-avatar" src="${esc(opts.image)}" alt="" />` : '<div class="pf-avatar-ph">👤</div>'}
      <h1 class="pf-name">${esc(opts.name)}</h1>
      <div class="pf-url">${esc(opts.subdomain)}.hosthtml.online</div>
    </section>
    <section class="pub-section" style="margin-top:30px;">
      <h2>${LANG_EN.pubTitle}</h2>
      <ul class="pub-list">${pubCards}</ul>
    </section>
  </main>
  <script>${CLIENT_JS}</script>
</body>
</html>`;
}

/** Public page: renders the hosted HTML. This returns the HTML *content* inline
 *  when the user opens /p/:id, so the document is fully served. */
export function renderPublicShell(title: string): string {
  return `<!doctype html>
<html lang="en">
<head>
${GTM_HEAD}
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)} · HostHTML.Online</title>
<script>${CLIENT_JS}</script>
</head>
<body>
${GTM_BODY}
</body>
</html>`;
}

/** Shared navbar for static information pages (/docs, /about, /contact). */
function STATIC_NAV(isZh: boolean): string {
  return `<div class="nav-wrap">
    <nav>
      <a href="/" class="brand"><span class="logo">&lt;/&gt;</span> HostHTML.Online</a>
      <div class="center">
        <a class="nav-link" href="/about${isZh ? "?lang=zh" : ""}" style="color:var(--text);text-decoration:none;font-size:14px;padding:6px 10px;border-radius:7px;">${isZh ? "关于" : "About"}</a>
        <a class="nav-link" href="/contact${isZh ? "?lang=zh" : ""}" style="color:var(--text);text-decoration:none;font-size:14px;padding:6px 10px;border-radius:7px;">${isZh ? "联系" : "Contact"}</a>
        <a class="nav-link" href="/auth.md" style="color:var(--text);text-decoration:none;font-size:14px;padding:6px 10px;border-radius:7px;">auth.md</a>
        <a class="nav-link" href="/docs${isZh ? "?lang=zh" : ""}" style="color:var(--text);text-decoration:none;font-size:14px;padding:6px 10px;border-radius:7px;">API</a>
      </div>
      <div class="right">
        <a class="btn ghost" href="/app${isZh ? "?lang=zh" : ""}">⬆ ${isZh ? "我的页面" : "My Pages"}</a>
      </div>
    </nav>
  </div>`;
}

/** API reference page at /docs. Static-ish content, server-rendered, bilingual. */
export function renderDocs(opts: { lang?: string } = {}): string {
  const isZh = opts.lang === "zh";
  const title = isZh ? "HostHTML API · 开发者文档" : "HostHTML API · Developer Docs";
  const desc = isZh
    ? "HostHTML.Online 的 REST API 文档：使用 API Key 以编程方式上传、编辑、发布 HTML 页面。"
    : "REST API for HostHTML.Online — upload, edit and publish hosted HTML pages programmatically using API keys.";
  const t = isZh
    ? {
        navDocs: "API 文档",
        intro: "HostHTML 提供简洁的 REST API，让你可以用 API Key 以编程方式管理你的 HTML 页面。所有请求都必须通过 HTTPS，base URL 为 ",
        auth: "认证",
        authBody: "所有 v1 API 请求都需要 Bearer token。你可以在 ",
        profileLink: "个人主页",
        authBody2: " 里创建 API Key。HTTP 头有任意一种即可：",
        tokensH: "管理 Token",
        tokensB: "Tokens 通过 session cookie 认证的端点管理。",
        endH: "Endpoints",
        rate: "速率限制",
        rateB: "当前没有强制限速，但单个请求的 HTML 内容建议不超过 2MB。所有响应都是 JSON。",
        examples: "示例",
        curlB: "Bash / curl",
        jsB: "JavaScript (fetch)",
        pyB: "Python (requests)",
        copied: "已复制 📋",
        copy: "复制",
      }
    : {
        navDocs: "API Docs",
        intro: "HostHTML offers a small REST API so you can manage your HTML pages programmatically with an API key. All requests must go over HTTPS. The base URL is ",
        auth: "Authentication",
        authBody: "Every v1 request requires a Bearer token. You can create keys from your ",
        profileLink: "profile page",
        authBody2: ". Either header works:",
        tokensH: "Managing tokens",
        tokensB: "Tokens are listed, created and revoked via the session-authenticated endpoints.",
        endH: "Endpoints",
        rate: "Rate limiting",
        rateB: "There is no hard rate limit today, but please keep page content under 2 MB per request. All responses are JSON.",
        examples: "Examples",
        curlB: "Bash / curl",
        jsB: "JavaScript (fetch)",
        pyB: "Python (requests)",
        copied: "Copied 📋",
        copy: "Copy",
      };

  const baseUrl = "https://hosthtml.online/api/v1";
  const exampleKey = "hh_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx";

  // Code blocks (highlighted minimally with <pre><code>).
  const epAuth = `<pre><code><span class="cmt"># Authorization: Bearer header</span>
<span class="kw">curl</span> https://hosthtml.online/api/v1/me \\
  -H <span class="str">"Authorization: Bearer ${exampleKey}"</span>

<span class="cmt"># ...or X-API-Key</span>
<span class="kw">curl</span> https://hosthtml.online/api/v1/me \\
  -H <span class="str">"X-API-Key: ${exampleKey}"</span></code></pre>`;

  const epList = `<pre><code><span class="kw">GET</span> <span class="url">/api/v1/pages</span>            <span class="cmt"># list your pages (newest first)</span>
  ?limit=<span class="num">30</span>                  <span class="cmt"># 1..100 (default 30)</span>
  &amp;offset=<span class="num">0</span>                <span class="cmt"># pagination offset</span>
  &amp;q=hello                  <span class="cmt"># optional title/description search</span>

<span class="kw">GET</span>    <span class="url">/api/v1/pages/:id</span>      <span class="cmt"># get one page (with content)</span>
<span class="kw">POST</span>   <span class="url">/api/v1/pages</span>          <span class="cmt"># create</span>
<span class="kw">PUT</span>    <span class="url">/api/v1/pages/:id</span>      <span class="cmt"># partial update (any of title/content/...)</span>
<span class="kw">DELETE</span> <span class="url">/api/v1/pages/:id</span>      <span class="cmt"># delete (also removes R2 objects)</span>

<span class="kw">GET</span>    <span class="url">/api/v1/pages/:id/stats</span> <span class="cmt"># minimal visit stats (beta)</span>
<span class="kw">GET</span>    <span class="url">/api/v1/me</span>             <span class="cmt"># current authenticated user</span></code></pre>`;

  const ex1 = `<pre><code><span class="kw">curl</span> -X POST https://hosthtml.online/api/v1/pages \\
  -H <span class="str">"Authorization: Bearer $HH_KEY"</span> \\
  -H <span class="str">"Content-Type: application/json"</span> \\
  -d <span class="str">'{
    "title": "My page",
    "content": "&lt;!doctype html&gt;…",
    "isPublic": true,
    "subdomain": "my-page",            <span class="cmt"># optional; must be unique site-wide</span>
    "description": "Optional short description",
    "cover": "data:image/png;base64,iVBOR…"   <span class="cmt"># optional cover (data URL)</span>
  }'</span></code></pre>`;
  const ex2 = `<pre><code><span class="kw">const</span> res = <span class="kw">await</span> <span class="fn">fetch</span>(<span class="str">"https://hosthtml.online/api/v1/pages"</span>, {
  <span class="kw">method</span>: <span class="str">"POST"</span>,
  <span class="kw">headers</span>: {
    <span class="str">"Authorization"</span>: <span class="str">"Bearer "</span> + process.env.HH_KEY,
    <span class="str">"Content-Type"</span>: <span class="str">"application/json"</span>,
  },
  <span class="kw">body</span>: <span class="fn">JSON.stringify</span>({
    <span class="kw">title</span>: <span class="str">"My page"</span>,
    <span class="kw">content</span>: <span class="str">"&lt;!doctype html&gt;&lt;h1&gt;Hi&lt;/h1&gt;"</span>,
    <span class="kw">isPublic</span>: <span class="kw">true</span>,
    <span class="kw">subdomain</span>: <span class="str">"my-page"</span>,
    <span class="kw">cover</span>: <span class="str">"data:image/png;base64,iVBOR…"</span>,
  }),
});
<span class="kw">const</span> { page } = <span class="kw">await</span> res.<span class="fn">json</span>();
<span class="fn">console</span>.log(page.url); <span class="cmt">// → https://&lt;subdomain&gt;.hosthtml.online  (if assigned)</span></code></pre>`;
  const ex3 = `<pre><code><span class="kw">import</span> requests, os
r = requests.<span class="fn">get</span>(
    <span class="str">"https://hosthtml.online/api/v1/pages"</span>,
    <span class="kw">headers</span>={<span class="str">"Authorization"</span>: <span class="str">f"Bearer {os.environ['HH_KEY']}"</span>},
    <span class="kw">params</span>={<span class="str">"q"</span>: <span class="str">"demo"</span>, <span class="str">"limit"</span>: <span class="num">10</span>},
    <span class="kw">timeout</span>=<span class="num">10</span>,
)
r.<span class="fn">raise_for_status</span>()
<span class="kw">for</span> page <span class="kw">in</span> r.json()[<span class="str">"pages"</span>]:
    <span class="fn">print</span>(page[<span class="str">"id"</span>], page[<span class="str">"url"</span>])</code></pre>`;

  // Page body.
  const body = `
  <div class="doc-hero">
    <h1>${isZh ? "HostHTML API" : "HostHTML API"}</h1>
    <p class="muted">${esc(desc)}</p>
  </div>

  <section class="doc-section">
    <p>${t.intro}<code>${baseUrl}</code>。${isZh ? "响应为 JSON。错误返回 4xx/5xx 加 JSON <code>{error,message}</code>。" : "Responses are JSON. Errors return 4xx/5xx with a JSON <code>{error,message}</code> body."}</p>
  </section>

  <section class="doc-section">
    <h2>${t.auth}</h2>
    <p>${t.authBody}<a href="/profile">${t.profileLink}</a>${t.authBody2}</p>
    ${epAuth}
  </section>

  <section class="doc-section">
    <h2>${isZh ? "Agent 自助注册 (Auth.md)" : "Agent self-registration (Auth.md)"}</h2>
    <p>${isZh
      ? "AI 代理可通过 Auth.md 标准发现并自助注册：无需账号，POST 注册端点即可获得专属 API Key。注册端点与元数据见 <code>/auth.md</code> 与 <code>/.well-known/oauth-protected-resource</code>。限速为每 IP 每小时 5 次。"
      : "AI agents can discover and self-register via the Auth.md standard — no account needed; POST the registration endpoint to receive a dedicated API key. See <code>/auth.md</code> and <code>/.well-known/oauth-protected-resource</code> for discovery metadata. Rate limited to 5 registrations per IP per hour."}</p>
    <pre><code><span class="kw">curl</span> -X POST https://hosthtml.online/api/v1/agent/register \\
  -H <span class="str">"Content-Type: application/json"</span> \\
  -d <span class="str">'{
  "name": "my-agent",
  "email": "optional@example.com",
  "description": "What this agent does"
}'</span>

<span class="cmt"># 201 → { "agent": {...}, "api_key": "hh_live_...", "prefix": "..." }</span>
<span class="cmt"># The api_key is shown exactly once — store it in your secrets manager.</span>
<span class="kw">curl</span> https://hosthtml.online/api/v1/me \\
  -H <span class="str">"Authorization: Bearer hh_live_..."</span></code></pre>
  </section>

  <section class="doc-section">
    <h2>${t.endH}</h2>
    ${epList}
    <table class="doc-tbl">
      <thead><tr><th>${isZh ? "方法" : "Method"}</th><th>${isZh ? "路径" : "Path"}</th><th>${isZh ? "说明" : "Description"}</th></tr></thead>
      <tbody>
        <tr><td>GET</td><td>/api/v1/me</td><td>${isZh ? "返回当前通过 token 认证的用户信息。" : "Returns the authenticated user behind the token."}</td></tr>
        <tr><td>GET</td><td>/api/v1/pages</td><td>${isZh ? "列出当前用户的所有页面，支持分页与 q 关键字过滤。" : "List all of the user's pages; supports pagination and an optional <code>q</code> filter."}</td></tr>
        <tr><td>GET</td><td>/api/v1/pages/:id</td><td>${isZh ? "返回单个页面对象（含 content 字段）。" : "Returns one page object including its <code>content</code>."}</td></tr>
        <tr><td>POST</td><td>/api/v1/pages</td><td>${isZh ? "创建新页面。必填 title 与 content；可选 isPublic/subdomain/description/cover。" : "Create a page. Requires <code>title</code> + <code>content</code>; accepts <code>isPublic</code>, <code>subdomain</code>, <code>description</code>, <code>cover</code> (data URL)."}</td></tr>
        <tr><td>PUT</td><td>/api/v1/pages/:id</td><td>${isZh ? "局部更新。任意字段：title/content/isPublic/subdomain/description/cover。" : "Partial update. Any of: <code>title</code>, <code>content</code>, <code>isPublic</code>, <code>subdomain</code>, <code>description</code>, <code>cover</code>."}</td></tr>
        <tr><td>DELETE</td><td>/api/v1/pages/:id</td><td>${isZh ? "删除页面及其 R2 中的内容。" : "Delete the page and its R2 content."}</td></tr>
        <tr><td>GET</td><td>/api/v1/pages/:id/stats</td><td>${isZh ? "（beta）单个页面的极简访问统计：总 PV、UV、近 7 天 PV。" : "(beta) Minimal visit stats for one page: total PV, UV, last-7-day PV."}</td></tr>
      </tbody>
    </table>
    <p class="muted doc-note">${isZh ? "cover 字段：data URL 形式的图片（image/png|jpeg|gif|webp），保存为约 800px 的压缩版本。" : "The <code>cover</code> field is a <code>data:image/...</code> URL, stored as a ~800px compressed version."}</p>
    <p class="muted doc-note">${isZh
      ? "subdomain 字段：全局唯一，只允许小写字母、数字与连字符（-）。若你想要的名称已被占用，API 会自动追加 <code>-1</code>、<code>-2</code>… 以保证唯一。你也可以不设置——系统会按标题自动生成一个可用的子域名。"
      : "The <code>subdomain</code> field is globally unique and may only contain lowercase letters, digits and hyphens. If the name you want is already taken, the API auto-appends <code>-1</code>, <code>-2</code>… to keep it unique. You may also omit it — a usable subdomain is generated from the title automatically."}</p>
  </section>

  <section class="doc-section">
    <h2>${t.tokensH}</h2>
    <p>${t.tokensB}</p>
    <pre><code><span class="kw">GET</span>    <span class="url">/api/keys</span>         <span class="cmt"># list your active tokens  (session auth)</span>
<span class="kw">POST</span>   <span class="url">/api/keys</span>         <span class="cmt"># body: { "name": "my cli" } → returns raw key once</span>
<span class="kw">DELETE</span> <span class="url">/api/keys/:id</span>     <span class="cmt"># revoke (soft delete)</span></code></pre>
  </section>

  <section class="doc-section">
    <h2>${t.examples}</h2>
    <h3>${t.curlB}</h3>
    ${ex1}
    <h3>${t.jsB}</h3>
    ${ex2}
    <h3>${t.pyB}</h3>
    ${ex3}
  </section>

  <section class="doc-section">
    <h2>${t.rate}</h2>
    <p class="muted">${t.rateB}</p>
  </section>`;

  return `<!doctype html>
<html lang="${isZh ? "zh-CN" : "en"}">
<head>
${GTM_HEAD}
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${SITE_URL}/docs" />
<meta property="og:site_name" content="${SITE_NAME}" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${SITE_URL}/docs" />
<meta property="og:image" content="${SITE_URL}/og-image.png" />
<meta name="twitter:card" content="summary" />
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%234f8cff'/%3E%3Cstop offset='1' stop-color='%237c5cff'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='14' fill='url(%23g)'/%3E%3Cpath d='M20 20h24v6H26v6h14v6H26v6h18v6H20z' fill='%23fff'/%3E%3C/svg%3E" />
<script>
(function () {
  try {
    var t = localStorage.getItem("hh-theme");
    if (t !== "light" && t !== "dark") t = (window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches) ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", t);
  } catch (e) {}
})();
</script>
<style>
:root { color-scheme: light; --bg:#fff; --fg:#1f2328; --text:#1f2328; --border:#d8dee4; --muted:#59636e; --accent:#0969da; --bg-elev:#fff; --bg-soft:rgba(0,0,0,.04); --nav-bg:rgba(255,255,255,.85); --code-bg:#f6f8fa; }
@media (prefers-color-scheme: dark) { :root { color-scheme: dark; --bg:#0d1117; --fg:#e6edf3; --text:#e6edf3; --border:#30363d; --muted:#8b949e; --accent:#4f8cff; --bg-elev:#161b22; --bg-soft:rgba(255,255,255,.05); --nav-bg:rgba(13,17,23,.85); --code-bg:#161b22; } }
html[data-theme="light"] { color-scheme: light; --bg:#fff; --fg:#1f2328; --text:#1f2328; --border:#d8dee4; --muted:#59636e; --accent:#0969da; --bg-elev:#fff; --bg-soft:rgba(0,0,0,.04); --code-bg:#f6f8fa; }
html[data-theme="dark"] { color-scheme: dark; --bg:#0d1117; --fg:#e6edf3; --text:#e6edf3; --border:#30363d; --muted:#8b949e; --accent:#4f8cff; --bg-elev:#161b22; --bg-soft:rgba(255,255,255,.05); --nav-bg:rgba(13,17,23,.85); --code-bg:#161b22; }
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--fg); font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif; line-height:1.6; -webkit-font-smoothing:antialiased; }
a { color: var(--accent); }
.nav-wrap { position: sticky; top: 0; z-index: 50; background: var(--nav-bg); backdrop-filter: blur(12px); border-bottom: 1px solid var(--border); }
nav { width: 100%; padding: 12px 24px; display: flex; align-items: center; gap: 10px; }
nav .brand { font-weight: 700; font-size: 16px; color: var(--text); text-decoration: none; display: flex; align-items: center; gap: 8px; }
nav .brand .logo { width: 26px; height: 26px; border-radius: 7px; background: linear-gradient(90deg,#4f8cff,#7c5cff); display: inline-flex; align-items: center; justify-content: center; font-size: 14px; color: #fff; font-weight: 800; }
nav .center { margin: 0 auto; display: flex; gap: 4px; }
nav .right { display: flex; gap: 8px; align-items: center; }
.btn { display: inline-flex; align-items: center; gap: 8px; background: var(--accent); color: #fff !important; border: 0; border-radius: 9px; padding: 9px 18px; font-size: 14px; font-weight: 600; cursor: pointer; text-decoration: none !important; }
.btn:hover { filter: brightness(1.08); }
.btn.ghost { background: transparent; color: var(--text) !important; border: 1px solid var(--border); }
.icon-btn { display: inline-flex; align-items: center; justify-content: center; min-width: 34px; height: 34px; padding: 0 10px; border-radius: 9px; border: 1px solid var(--border); background: var(--bg-elev); color: var(--text); font-size: 12.5px; font-weight: 600; cursor: pointer; text-decoration: none !important; transition: background .12s; }
.icon-btn:hover { background: var(--bg-soft); }
.wrap { max-width: 860px; margin: 0 auto; padding: 32px 24px 60px; }
.doc-hero { padding: 30px 0 10px; border-bottom: 1px solid var(--border); margin-bottom: 20px; }
.doc-hero h1 { margin: 0 0 8px; font-size: 32px; letter-spacing: -.02em; }
.doc-hero .muted { font-size: 16px; max-width: 640px; }
.doc-section { margin: 28px 0; }
.doc-section h2 { font-size: 19px; margin: 0 0 10px; padding-bottom: 6px; border-bottom: 1px solid var(--border); }
.doc-section h3 { font-size: 15px; margin: 14px 0 6px; color: var(--muted); font-weight: 600; }
pre { background: var(--code-bg); padding: 14px 16px; border-radius: 10px; overflow-x: auto; font-size: 13.5px; line-height: 1.55; border: 1px solid var(--border); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; margin: 10px 0; }
code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.92em; background: var(--bg-soft); padding: 1px 6px; border-radius: 5px; }
pre code { background: transparent; padding: 0; font-size: inherit; }
.kw { color: #cf222e; font-weight: 600; }
.url { color: var(--accent); }
.str { color: #0a3069; }
.num { color: #0550ae; }
.cmt { color: var(--muted); font-style: italic; }
.fn { color: #8250df; }
.doc-tbl { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 14px; }
.doc-tbl th, .doc-tbl td { padding: 8px 12px; text-align: left; border: 1px solid var(--border); }
.doc-tbl th { background: var(--bg-soft); font-weight: 600; }
.doc-tbl code { font-size: 0.88em; }
.doc-note { margin-top: 12px; font-size: 13px; }
.muted { opacity: .7; font-size: 13px; }
</style>
</head>
<body>
${GTM_BODY}
  ${STATIC_NAV(isZh)}
  <main class="wrap">
    ${body}
  </main>
</body>
</html>`;
}

/** Shared stylesheet for static info pages (/docs, /about, /contact). */
const DOCS_CSS = `
:root { color-scheme: light; --bg:#fff; --fg:#1f2328; --text:#1f2328; --border:#d8dee4; --muted:#59636e; --accent:#0969da; --bg-elev:#fff; --bg-soft:rgba(0,0,0,.04); --nav-bg:rgba(255,255,255,.85); --code-bg:#f6f8fa; }
@media (prefers-color-scheme: dark) { :root { color-scheme: dark; --bg:#0d1117; --fg:#e6edf3; --text:#e6edf3; --border:#30363d; --muted:#8b949e; --accent:#4f8cff; --bg-elev:#161b22; --bg-soft:rgba(255,255,255,.05); --nav-bg:rgba(13,17,23,.85); --code-bg:#161b22; } }
html[data-theme="light"] { color-scheme: light; --bg:#fff; --fg:#1f2328; --text:#1f2328; --border:#d8dee4; --muted:#59636e; --accent:#0969da; --bg-elev:#fff; --bg-soft:rgba(0,0,0,.04); --code-bg:#f6f8fa; }
html[data-theme="dark"] { color-scheme: dark; --bg:#0d1117; --fg:#e6edf3; --text:#e6edf3; --border:#30363d; --muted:#8b949e; --accent:#4f8cff; --bg-elev:#161b22; --bg-soft:rgba(255,255,255,.05); --nav-bg:rgba(13,17,23,.85); --code-bg:#161b22; }
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--fg); font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif; line-height:1.6; -webkit-font-smoothing:antialiased; }
a { color: var(--accent); }
.nav-wrap { position: sticky; top: 0; z-index: 50; background: var(--nav-bg); backdrop-filter: blur(12px); border-bottom: 1px solid var(--border); }
nav { width: 100%; padding: 12px 24px; display: flex; align-items: center; gap: 10px; }
nav .brand { font-weight: 700; font-size: 16px; color: var(--text); text-decoration: none; display: flex; align-items: center; gap: 8px; }
nav .brand .logo { width: 26px; height: 26px; border-radius: 7px; background: linear-gradient(90deg,#4f8cff,#7c5cff); display: inline-flex; align-items: center; justify-content: center; font-size: 14px; color: #fff; font-weight: 800; }
nav .center { margin: 0 auto; display: flex; gap: 4px; }
nav .right { display: flex; gap: 8px; align-items: center; }
.btn { display: inline-flex; align-items: center; gap: 8px; background: var(--accent); color: #fff !important; border: 0; border-radius: 9px; padding: 9px 18px; font-size: 14px; font-weight: 600; cursor: pointer; text-decoration: none !important; }
.btn:hover { filter: brightness(1.08); }
.btn.ghost { background: transparent; color: var(--text) !important; border: 1px solid var(--border); }
.wrap { max-width: 860px; margin: 0 auto; padding: 32px 24px 60px; }
.doc-hero { padding: 30px 0 10px; border-bottom: 1px solid var(--border); margin-bottom: 20px; }
.doc-hero h1 { margin: 0 0 8px; font-size: 32px; letter-spacing: -.02em; }
.doc-hero .muted { font-size: 16px; max-width: 640px; }
.doc-section { margin: 28px 0; }
.doc-section h2 { font-size: 19px; margin: 0 0 10px; padding-bottom: 6px; border-bottom: 1px solid var(--border); }
.doc-section h3 { font-size: 15px; margin: 14px 0 6px; color: var(--muted); font-weight: 600; }
code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.92em; background: var(--bg-soft); padding: 1px 6px; border-radius: 5px; }
.doc-tbl { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 14px; }
.doc-tbl th, .doc-tbl td { padding: 8px 12px; text-align: left; border: 1px solid var(--border); }
.doc-tbl th { background: var(--bg-soft); font-weight: 600; }
.doc-tbl code { font-size: 0.88em; }
.muted { opacity: .7; font-size: 13px; }
`;

/** About page — product story, tech stack, privacy. Bilingual, static. */
export function renderAbout(opts: { lang?: string } = {}): string {
  const isZh = opts.lang === "zh";
  const title = isZh ? "关于 HostHTML.Online" : "About HostHTML.Online";
  const desc = isZh
    ? "HostHTML.Online 是一个免费的 HTML 托管平台——把 HTML 变成你的网页工具、个人介绍页或落地页，即刻上线到专属子域名。"
    : "HostHTML.Online is a free HTML hosting platform that turns your HTML into a WebApp, personal page or landing page, live instantly on your own subdomain.";

  const body = `
  <div class="doc-hero">
    <h1>${isZh ? "关于 HostHTML" : "About HostHTML"}</h1>
    <p class="muted">${isZh ? "写一段 HTML，它就是一个活的网页。" : "Write HTML. Ship a live page."}</p>
  </div>

  <section class="doc-section">
    <h2>${isZh ? "我们做什么" : "What we do"}</h2>
    <p>${isZh
      ? "HostHTML.Online 是一个面向所有人的 HTML 托管平台。上传一段 HTML，几秒内它就会出现在你自己的子域名（如 <code>your-page.hosthtml.online</code>）上——无需服务器、无需构建、无需运维。页面可以公开分享，也可以仅自己可见。"
      : "HostHTML.Online is an HTML hosting platform for everyone. Upload a piece of HTML and within seconds it is live at your own subdomain (e.g. <code>your-page.hosthtml.online</code>) — no server, no build step, no ops. Pages can be public for sharing, or private for your eyes only."}</p>
  </section>

  <section class="doc-section">
    <h2>${isZh ? "为什么这么做" : "Why we built it"}</h2>
    <p>${isZh
      ? "我们相信，把想法变成可在任何浏览器打开的网页，应该像写一个文件一样简单。很多工具要求配置域名、构建管线或后端——而我们想让你只关心 HTML 本身。"
      : "We believe turning an idea into a page anyone can open should be as simple as writing a file. Too many tools demand domain setup, build pipelines, or a backend — we want you to focus on the HTML itself."}</p>
  </section>

  <section class="doc-section">
    <h2>${isZh ? "技术栈" : "Built on"}</h2>
    <p>${isZh
      ? "HostHTML.Online 构建在 <strong>Cloudflare Workers</strong> 之上，使用 <strong>D1</strong> 作为元数据数据库、<strong>R2</strong> 存储页面内容、<strong>Better Auth</strong>（Google 登录）处理认证。所有页面都由全球边缘网络即时分发。"
      : "HostHTML.Online is built on <strong>Cloudflare Workers</strong>, with <strong>D1</strong> for metadata, <strong>R2</strong> for page content, and <strong>Better Auth</strong> (Google sign-in) for authentication. Every page is served instantly from the global edge network."}</p>
    <table class="doc-tbl">
      <thead><tr><th>${isZh ? "组件" : "Component"}</th><th>${isZh ? "用途" : "Role"}</th></tr></thead>
      <tbody>
        <tr><td>Cloudflare Workers</td><td>${isZh ? "运行时与边缘分发" : "Runtime & edge delivery"}</td></tr>
        <tr><td>D1</td><td>${isZh ? "页面与用户元数据" : "Page & user metadata"}</td></tr>
        <tr><td>R2</td><td>${isZh ? "HTML 内容与封面图存储" : "HTML content & cover storage"}</td></tr>
        <tr><td>Better Auth</td><td>${isZh ? "Google 登录与认证" : "Google sign-in & auth"}</td></tr>
      </tbody>
    </table>
  </section>

  <section class="doc-section">
    <h2>${isZh ? "隐私" : "Privacy"}</h2>
    <p>${isZh
      ? "你的页面内容属于你。公开页面会被搜索引擎索引（这是它的目的）；私有页面绝不会被访问或展示。登录仅用于关联和管理你的页面。"
      : "Your page content belongs to you. Public pages are indexed by search engines — that is their purpose; private pages are never served or shown. Sign-in is only used to associate and manage your pages."}</p>
  </section>

  <section class="doc-section">
    <h2>${isZh ? "链接" : "Links"}</h2>
    <ul style="padding-left:20px;line-height:2;">
      <li><a href="/docs${isZh ? "?lang=zh" : ""}">${isZh ? "开发者文档" : "Developer docs"}</a></li>
      <li><a href="/auth.md">Auth.md</a> — ${isZh ? "AI 代理接入指南" : "agent registration guide"}</li>
      <li><a href="/contact${isZh ? "?lang=zh" : ""}">${isZh ? "联系我们" : "Contact us"}</a></li>
    </ul>
  </section>`;

  return `<!doctype html>
<html lang="${isZh ? "zh-CN" : "en"}">
<head>
${GTM_HEAD}
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${SITE_URL}/about" />
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%234f8cff'/%3E%3Cstop offset='1' stop-color='%237c5cff'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='14' fill='url(%23g)'/%3E%3Cpath d='M20 20h24v6H26v6h14v6H26v6h18v6H20z' fill='%23fff'/%3E%3C/svg%3E" />
<style>${DOCS_CSS}</style>
</head>
<body>
${GTM_BODY}
  ${STATIC_NAV(isZh)}
  <main class="wrap">${body}</main>
</body>
</html>`;
}

/** Contact page — email + support channels. Bilingual, static. */
export function renderContact(opts: { lang?: string } = {}): string {
  const isZh = opts.lang === "zh";
  const title = isZh ? "联系 HostHTML.Online" : "Contact HostHTML.Online";
  const desc = isZh
    ? "联系 HostHTML.Online —— 提交反馈、报告问题或咨询。"
    : "Get in touch with HostHTML.Online — send feedback, report an issue, or ask a question.";
  const email = "dean.sinaean@gmail.com";

  const body = `
  <div class="doc-hero">
    <h1>${isZh ? "联系我们" : "Contact us"}</h1>
    <p class="muted">${isZh ? "有问题？发封邮件给我们。" : "Got a question? Send us an email."}</p>
  </div>

  <section class="doc-section" style="text-align:center;">
    <div style="margin:14px 0 24px;">
      <div style="font-size:13px;color:var(--muted);margin-bottom:12px;">${isZh ? "邮箱" : "Email"}</div>
      <a class="btn" href="mailto:${email}?subject=${encodeURIComponent(isZh ? "关于 HostHTML.Online" : "About HostHTML.Online")}" style="font-size:16px;padding:13px 24px;">✉️ ${email}</a>
    </div>
    <p class="muted" style="max-width:520px;margin:0 auto;">${isZh
      ? "我们通常会在 1–2 个工作日内回复。发信时请尽量包含：你做了什么、期望的结果，以及遇到的错误信息，这样我们能更快帮你。"
      : "We usually reply within 1–2 business days. When emailing, it helps to include: what you were doing, what you expected, and any error message you saw."}</p>
  </section>

  <section class="doc-section">
    <h2>${isZh ? "其它支持渠道" : "Other channels"}</h2>
    <table class="doc-tbl">
      <thead><tr><th>${isZh ? "渠道" : "Channel"}</th><th>${isZh ? "用途" : "Purpose"}</th></tr></thead>
      <tbody>
        <tr><td><a href="/docs${isZh ? "?lang=zh" : ""}">${isZh ? "开发者文档" : "Developer docs"}</a></td><td>${isZh ? "API 参考与用法" : "API reference & usage"}</td></tr>
        <tr><td><a href="/auth.md">Auth.md</a></td><td>${isZh ? "AI 代理接入指南" : "Agent registration guide"}</td></tr>
        <tr><td><a href="/">${isZh ? "首页" : "Home"}</a></td><td>${isZh ? "浏览公开页面" : "Browse public pages"}</td></tr>
      </tbody>
    </table>
  </section>`;

  return `<!doctype html>
<html lang="${isZh ? "zh-CN" : "en"}">
<head>
${GTM_HEAD}
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${SITE_URL}/contact" />
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%234f8cff'/%3E%3Cstop offset='1' stop-color='%237c5cff'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='14' fill='url(%23g)'/%3E%3Cpath d='M20 20h24v6H26v6h14v6H26v6h18v6H20z' fill='%23fff'/%3E%3C/svg%3E" />
<style>${DOCS_CSS}</style>
</head>
<body>
${GTM_BODY}
  ${STATIC_NAV(isZh)}
  <main class="wrap">${body}</main>
</body>
</html>`;
}
// ===========================================================================
// Admin dashboard (/admin, /admin/users, /admin/agents, /admin/pages)
// ===========================================================================

export interface AdminStatsData {
  range: { days: number; from: string; to: string };
  daily: { date: string; pv: number; uv: number; newUsers: number }[];
  totals: { pvAllTime: number; uvAllTime: number; users: number; activeAgents: number; publicPages: number };
}

export type AdminActive = "overview" | "traffic" | "users" | "agents" | "pages";

const ADMIN_CSS = `
  /* ---------- Admin console ---------- */
  body.adm { background: var(--bg); }
  .adm-top { display:flex; align-items:center; gap:12px; height:56px; padding:0 22px; border-bottom:1px solid var(--border); background:var(--bg-elev); position:sticky; top:0; z-index:60; }
  .adm-brand { display:flex; align-items:center; gap:9px; font-weight:700; font-size:15px; color:var(--text); text-decoration:none; letter-spacing:-.01em; }
  .adm-brand .logo { width:26px; height:26px; border-radius:8px; background:var(--hero-grad); color:#fff; display:inline-flex; align-items:center; justify-content:center; font-size:12px; font-weight:800; font-family:'JetBrains Mono',ui-monospace,monospace; }
  .adm-badge { font-size:11px; font-weight:600; letter-spacing:.04em; text-transform:uppercase; color:var(--accent); background:color-mix(in srgb, var(--accent) 12%, transparent); padding:3px 9px; border-radius:999px; }
  .adm-top .spacer { flex:1; }
  .adm-top-link { font-size:13px; color:var(--muted); text-decoration:none; padding:6px 10px; border-radius:8px; }
  .adm-top-link:hover { color:var(--text); background:var(--bg-soft); }
  .adm-lang { font-size:12px; font-weight:600; color:var(--text); text-decoration:none; border:1px solid var(--border); padding:5px 10px; border-radius:8px; }
  .adm-lang:hover { background:var(--bg-soft); }

  .adm-shell { display:grid; grid-template-columns: 228px minmax(0, 1fr); min-height: calc(100vh - 56px); }
  .adm-side { border-right:1px solid var(--border); padding:18px 12px; position:sticky; top:56px; height:calc(100vh - 56px); box-sizing:border-box; }
  .adm-side .lbl { font-size:11px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); padding:6px 12px 10px; }
  .adm-side a { display:flex; align-items:center; gap:10px; padding:9px 12px; border-radius:9px; color:var(--text); text-decoration:none; font-size:13.5px; font-weight:500; margin-bottom:2px; transition:background .12s, color .12s; }
  .adm-side a svg { width:16px; height:16px; flex:none; opacity:.65; }
  .adm-side a:hover { background:var(--bg-soft); }
  .adm-side a.cur { background:color-mix(in srgb, var(--accent) 12%, transparent); color:var(--accent); font-weight:600; }
  .adm-side a.cur svg { opacity:1; }
  .adm-side .foot { margin-top:22px; padding:12px; border-top:1px solid var(--border); font-size:11.5px; color:var(--muted); line-height:1.6; }

  .adm-main { padding:28px 32px 56px; min-width:0; }
  .adm-inner { max-width:1120px; margin:0 auto; }
  .adm-head { display:flex; align-items:flex-end; gap:14px; flex-wrap:wrap; margin-bottom:20px; }
  .adm-head h1 { margin:0; font-size:24px; font-weight:700; letter-spacing:-.02em; line-height:1.2; }
  .adm-head p { margin:0 0 2px; font-size:13px; color:var(--muted); }
  .adm-head .fill { flex:1; }

  /* KPI cards */
  .adm-kpis { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:12px; margin-bottom:22px; }
  .adm-kpi { border:1px solid var(--border); border-radius:12px; padding:14px 16px 13px; background:var(--bg-elev); }
  .adm-kpi .k { font-size:11.5px; font-weight:600; letter-spacing:.05em; text-transform:uppercase; color:var(--muted); }
  .adm-kpi .v { font-size:24px; font-weight:700; letter-spacing:-.02em; margin-top:6px; font-variant-numeric:tabular-nums; line-height:1.1; }
  .adm-kpi .s { font-size:12px; color:var(--muted); margin-top:4px; }

  /* Panels */
  .adm-panel { border:1px solid var(--border); border-radius:14px; background:var(--bg-elev); overflow:hidden; margin-bottom:20px; }
  .adm-panel-h { display:flex; align-items:center; gap:12px; padding:14px 18px; border-bottom:1px solid var(--border); flex-wrap:wrap; }
  .adm-panel-h h2 { margin:0; font-size:14.5px; font-weight:650; letter-spacing:-.01em; }
  .adm-panel-h .sub { font-size:12.5px; color:var(--muted); }
  .adm-panel-h .fill { flex:1; }
  .adm-panel-b { padding:16px 18px; }
  .adm-panel-b.flush { padding:0; }
  .adm-panel-b .adm-kpis { margin-bottom:0; }

  /* Segmented control */
  .adm-seg { display:inline-flex; border:1px solid var(--border); border-radius:9px; padding:2px; gap:2px; background:var(--bg-soft); }
  .adm-seg a { font-size:12.5px; font-weight:500; padding:4px 10px; border-radius:7px; color:var(--muted); text-decoration:none; line-height:1.4; }
  .adm-seg a:hover { color:var(--text); }
  .adm-seg a.cur { background:var(--bg-elev); color:var(--text); font-weight:650; box-shadow:0 1px 2px rgba(0,0,0,.14), 0 0 0 1px var(--border); }

  /* Chart */
  .adm-chart { display:flex; align-items:flex-end; gap:3px; height:168px; padding:18px 18px 14px; background-image:linear-gradient(to bottom, transparent calc(25% - 1px), var(--border) 25%, transparent calc(25% + 1px), transparent calc(50% - 1px), var(--border) 50%, transparent calc(50% + 1px), transparent calc(75% - 1px), var(--border) 75%, transparent calc(75% + 1px)); background-size:100% 130px; background-position:0 18px; background-repeat:no-repeat; }
  .adm-chart .bar { flex:1 1 0; min-width:3px; border-radius:4px 4px 2px 2px; background:linear-gradient(180deg, var(--accent), color-mix(in srgb, var(--accent) 62%, #7c5cff)); opacity:.88; transition:opacity .1s; }
  .adm-chart .bar:hover { opacity:1; }
  .adm-chart .bar.zero { background:var(--border); opacity:.7; }
  .adm-chart-x { display:flex; justify-content:space-between; padding:0 18px 12px; font-size:11px; color:var(--muted); font-family:'JetBrains Mono',ui-monospace,monospace; }

  /* Tables */
  table.adm-tbl { width:100%; border-collapse:collapse; font-size:13.5px; }
  table.adm-tbl th { text-align:left; font-size:11px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; color:var(--muted); padding:10px 14px; border-bottom:1px solid var(--border); background:var(--bg-soft); white-space:nowrap; }
  table.adm-tbl th a { color:var(--muted); text-decoration:none; }
  table.adm-tbl th a:hover { color:var(--text); }
  table.adm-tbl th a.cur { color:var(--accent); }
  table.adm-tbl td { padding:11px 14px; border-bottom:1px solid var(--border); vertical-align:middle; }
  table.adm-tbl tbody tr:last-child td { border-bottom:0; }
  table.adm-tbl tbody tr:hover td { background:var(--bg-soft); }
  table.adm-tbl .r { text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
  table.adm-tbl th.r { text-align:right; }
  table.adm-tbl .main { font-weight:600; color:var(--text); }
  table.adm-tbl .sub { font-size:12px; color:var(--muted); margin-top:2px; }
  .adm-scroll { overflow-x:auto; }

  /* Bits inside tables */
  .adm-who { display:flex; align-items:center; gap:10px; }
  .adm-av { width:30px; height:30px; border-radius:9px; flex:none; display:inline-flex; align-items:center; justify-content:center; font-size:12px; font-weight:700; color:#fff; background:var(--hero-grad); letter-spacing:.02em; }
  .adm-av.bot { background:linear-gradient(135deg,#64748b,#334155); }
  .adm-mono { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:11.5px; color:var(--muted); }
  .adm-code { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:11.5px; background:var(--bg-soft); border:1px solid var(--border); border-radius:6px; padding:2px 7px; color:var(--text); white-space:nowrap; }
  .adm-pill { display:inline-flex; align-items:center; gap:5px; font-size:11.5px; font-weight:600; padding:3px 9px; border-radius:999px; white-space:nowrap; }
  .adm-pill::before { content:""; width:6px; height:6px; border-radius:50%; background:currentColor; }
  .adm-pill.pub { color:#1a7f37; background:rgba(26,127,55,.12); }
  .adm-pill.priv { color:var(--muted); background:var(--bg-soft); }
  .adm-pill.rev { color:#cf222e; background:rgba(207,34,46,.12); }
  @media (prefers-color-scheme: dark) {
    .adm-pill.pub { color:#4ac26b; background:rgba(74,194,107,.14); }
    .adm-pill.rev { color:#ff7b72; background:rgba(255,123,114,.14); }
  }
  .adm-size { display:flex; align-items:center; gap:10px; justify-content:flex-end; }
  .adm-size .track { width:64px; height:5px; border-radius:3px; background:var(--bg-soft); overflow:hidden; flex:none; }
  .adm-size .fillbar { height:100%; border-radius:3px; background:var(--accent); }
  .adm-size .num { min-width:62px; text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .adm-count { display:inline-block; min-width:26px; text-align:center; font-variant-numeric:tabular-nums; font-weight:600; font-size:12.5px; padding:2px 8px; border-radius:7px; background:var(--bg-soft); border:1px solid var(--border); }
  .adm-count.zero { color:var(--muted); font-weight:500; }
  .adm-empty { padding:34px 18px; text-align:center; color:var(--muted); font-size:13.5px; }

  /* Pager */
  .adm-pager { display:flex; align-items:center; gap:10px; padding:12px 16px; border-top:1px solid var(--border); justify-content:flex-end; font-size:12.5px; color:var(--muted); }
  .adm-pager a { padding:5px 11px; border:1px solid var(--border); border-radius:8px; color:var(--text); text-decoration:none; font-size:12.5px; background:var(--bg-elev); }
  .adm-pager a:hover { background:var(--bg-soft); }
  .adm-pager a.off { opacity:.45; pointer-events:none; }

  /* Filters */
  .adm-filters { display:flex; align-items:flex-end; gap:10px; flex-wrap:wrap; padding:12px 18px; border-bottom:1px solid var(--border); }
  .adm-field { display:flex; flex-direction:column; gap:4px; font-size:10.5px; font-weight:600; letter-spacing:.05em; text-transform:uppercase; color:var(--muted); }
  .adm-input { box-sizing:border-box; height:32px; padding:0 10px; font-size:13px; font-family:inherit; border:1px solid var(--border); border-radius:8px; background:var(--bg); color:var(--text); min-width:210px; }
  .adm-input:focus { outline:none; border-color:var(--accent); box-shadow:0 0 0 3px color-mix(in srgb, var(--accent) 16%, transparent); }
  .adm-btn { box-sizing:border-box; height:32px; padding:0 14px; font-size:13px; font-weight:600; font-family:inherit; border-radius:8px; border:1px solid var(--accent); background:var(--accent); color:#fff; cursor:pointer; }
  .adm-btn:hover { filter:brightness(1.08); }
  .adm-clear { height:32px; display:inline-flex; align-items:center; padding:0 6px; font-size:12.5px; color:var(--muted); text-decoration:none; }
  .adm-clear:hover { color:var(--text); }

  /* Traffic analytics */
  .adm-src { display:flex; flex-direction:column; gap:2px; }
  .adm-src-row { display:grid; grid-template-columns: 132px 1fr 66px 56px 44px; align-items:center; gap:12px; padding:8px 0; font-size:13px; border-bottom:1px solid var(--border); }
  .adm-src-row:last-child { border-bottom:0; }
  .adm-src-row .nm { display:flex; align-items:center; gap:7px; font-weight:600; white-space:nowrap; }
  .adm-dot { width:8px; height:8px; border-radius:50%; flex:none; background:var(--accent); }
  .adm-dot.direct { background:#8b949e; }
  .adm-dot.internal { background:#8473ff; }
  .adm-dot.search { background:#1a7f37; }
  .adm-dot.social { background:#d29922; }
  .adm-dot.ai { background:#cf222e; }
  .adm-dot.referral { background:#0969da; }
  .adm-dot.unknown { background:#d8dee4; }
  .adm-src-row .track { height:6px; border-radius:3px; background:var(--bg-soft); overflow:hidden; }
  .adm-src-row .fill { height:100%; border-radius:3px; background:var(--accent); opacity:.85; }
  .adm-src-row .n { text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .adm-src-row .n.muted { color:var(--muted); }
  .adm-day { display:grid; grid-template-columns: 108px 92px 1fr; gap:12px; padding:11px 14px; border-bottom:1px solid var(--border); font-size:13px; align-items:start; }
  .adm-day:last-child { border-bottom:0; }
  .adm-day .d { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:12px; color:var(--text); padding-top:2px; }
  .adm-day .tot { font-size:12px; color:var(--muted); padding-top:3px; white-space:nowrap; }
  .adm-day .tot b { color:var(--text); font-weight:600; }
  .adm-chips { display:flex; flex-wrap:wrap; gap:6px; }
  .adm-chip { display:inline-flex; align-items:center; gap:6px; max-width:100%; font-size:12px; padding:3px 9px; border-radius:8px; border:1px solid var(--border); background:var(--bg); color:var(--text); text-decoration:none; line-height:1.5; }
  .adm-chip b { font-weight:650; font-variant-numeric:tabular-nums; color:var(--accent); }
  a.adm-chip:hover { border-color:var(--accent); }
  .adm-chip .h { color:var(--muted); font-family:'JetBrains Mono',ui-monospace,monospace; font-size:10.5px; }
  .adm-page-link { color:var(--text); text-decoration:none; font-weight:600; }
  .adm-page-link:hover { color:var(--accent); }
  .adm-page-plain { font-weight:600; }

  /* Country pie */
  .adm-pie { display:grid; grid-template-columns: 200px minmax(0, 1fr); gap:28px; align-items:center; }
  .adm-pie svg { width:188px; height:188px; display:block; margin:0 auto; }
  .adm-pie .c-total { font-family:'Space Grotesk',sans-serif; font-size:7px; font-weight:700; fill:var(--text); }
  .adm-pie .c-sub { font-family:'JetBrains Mono',monospace; font-size:2.6px; fill:var(--muted); letter-spacing:.04em; }
  .adm-legend { display:flex; flex-direction:column; gap:2px; }
  .adm-legend-row { display:grid; grid-template-columns: 12px minmax(90px, 1fr) 46px 46px 50px; align-items:center; gap:10px; font-size:13px; padding:6px 0; border-bottom:1px solid var(--border); }
  .adm-legend-row:last-child { border-bottom:0; }
  .adm-legend-row .sw { width:10px; height:10px; border-radius:3px; }
  .adm-legend-row .nm { font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .adm-legend-row .nm small { font-family:'JetBrains Mono',monospace; font-weight:400; color:var(--muted); font-size:11px; margin-left:6px; }
  .adm-legend-row .n { text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .adm-legend-row .n.muted { color:var(--muted); }
  .adm-legend-head { display:grid; grid-template-columns: 12px minmax(90px, 1fr) 46px 46px 50px; gap:10px; font-size:10.5px; font-weight:600; letter-spacing:.05em; text-transform:uppercase; color:var(--muted); padding:0 0 6px; border-bottom:1px solid var(--border); }
  .adm-legend-head .n { text-align:right; }
  @media (max-width: 720px) { .adm-pie { grid-template-columns: 1fr; } }

  /* Gate */
  .adm-gate { max-width:420px; margin:90px auto; text-align:center; border:1px solid var(--border); border-radius:16px; padding:40px 30px; background:var(--bg-elev); }
  .adm-gate .ico { width:46px; height:46px; border-radius:13px; margin:0 auto 14px; background:var(--hero-grad); display:flex; align-items:center; justify-content:center; color:#fff; }
  .adm-gate h1 { font-size:19px; margin:0 0 8px; letter-spacing:-.01em; }

  @media (max-width: 820px) {
    .adm-shell { grid-template-columns: 1fr; }
    .adm-side { position:static; height:auto; border-right:0; border-bottom:1px solid var(--border); display:flex; gap:4px; overflow-x:auto; padding:10px 12px; }
    .adm-side .lbl, .adm-side .foot { display:none; }
    .adm-side a { margin:0; white-space:nowrap; }
    .adm-main { padding:20px 16px 44px; }
  }
`;

function admIcon(name: AdminActive): string {
  const p: Record<AdminActive, string> = {
    overview: '<path d="M3 14V10M7.5 14V6M12 14V8.5M16.5 14V3"/>',
    traffic: '<circle cx="10" cy="10" r="7"/><path d="M3 10h14M10 3c2.2 2 3.3 4.4 3.3 7S12.2 15 10 17c-2.2-2-3.3-4.4-3.3-7S7.8 5 10 3z"/>',
    users: '<circle cx="9" cy="6.5" r="3"/><path d="M2.5 17c.6-3 3.2-4.6 6.5-4.6s5.9 1.6 6.5 4.6"/><path d="M16 5.2a2.8 2.8 0 010 5.2M17.5 16.9c-.2-1.8-.9-3.2-2-4.2"/>',
    agents: '<rect x="4" y="7" width="12" height="9" rx="2.5"/><path d="M12 7V4.5M9 11.5h.01M13 11.5h.01M2 10.5v2M18 10.5v2"/>',
    pages: '<path d="M5 3h7l4 4v10a1 1 0 01-1 1H5a1 1 0 01-1-1V4a1 1 0 011-1z"/><path d="M12 3v4h4M7 11h6M7 14h4"/>',
  };
  return `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${p[name]}</svg>`;
}

/** "YYYY-MM-DD HH:MM" in UTC for tables. */
function fmtTime(ms: number): string {
  // Guard against 0 / pre-2000 values (bad or missing timestamps).
  if (!ms || ms < 946684800000) return "—";
  return new Date(ms).toISOString().slice(0, 16).replace("T", " ");
}

/** Human-readable byte size. */
function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

/** Initials for the avatar chip. */
function initials(name: string, email?: string | null): string {
  const src = (name || email || "?").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return src.slice(0, 2).toUpperCase();
}

/** Shared admin page shell: top bar + left sidebar + right content. */
function admLayout(opts: { lang?: string; title: string; active: AdminActive; content: string }): string {
  const isZh = opts.lang === "zh";
  const q = isZh ? "?lang=zh" : "";
  const otherLang = isZh ? "" : "?lang=zh";
  const navItem = (key: AdminActive, href: string, label: string): string =>
    `<a class="${opts.active === key ? "cur" : ""}" href="${href}${q}">${admIcon(key)}<span>${label}</span></a>`;
  const fonts = `<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />`;
  return `<!doctype html>
<html lang="${isZh ? "zh-CN" : "en"}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<title>${esc(opts.title)}</title>
${fonts}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%234f8cff'/%3E%3Cstop offset='1' stop-color='%237c5cff'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='14' fill='url(%23g)'/%3E%3Cpath d='M20 20h24v6H26v6h14v6H26v6h18v6H20z' fill='%23fff'/%3E%3C/svg%3E" />
<style>
${BASE_CSS}
body { font-family:'Space Grotesk',-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif; }
${ADMIN_CSS}
</style>
</head>
<body class="adm">
  <header class="adm-top">
    <a class="adm-brand" href="/"><span class="logo">&lt;/&gt;</span>HostHTML.Online</a>
    <span class="adm-badge">${isZh ? "管理后台" : "Admin"}</span>
    <span class="spacer"></span>
    <a class="adm-top-link" href="/">${isZh ? "打开网站 ↗" : "View site ↗"}</a>
    <a class="adm-lang" href="?lang=${isZh ? "en" : "zh"}">${isZh ? "EN" : "中文"}</a>
  </header>
  <div class="adm-shell">
    <aside class="adm-side">
      <div class="lbl">${isZh ? "导航" : "Manage"}</div>
      ${navItem("overview", "/admin", isZh ? "概览" : "Overview")}
      ${navItem("traffic", "/admin/traffic", isZh ? "流量分析" : "Traffic")}
      ${navItem("users", "/admin/users", isZh ? "用户" : "Users")}
      ${navItem("agents", "/admin/agents", "Agents")}
      ${navItem("pages", "/admin/pages", isZh ? "文档" : "Pages")}
    </aside>
    <main class="adm-main"><div class="adm-inner">${opts.content}</div></main>
  </div>
</body>
</html>`;
}

/** Sign-in gate shown to anonymous / non-admin visitors instead of data. */
function adminGate(lang?: string): string {
  const isZh = lang === "zh";
  const body = `<div class="adm-gate">
      <div class="ico"><svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="9" width="11" height="7.5" rx="2"/><path d="M7 9V6.5a3 3 0 016 0V9"/></svg></div>
      <h1>${isZh ? "仅管理员可访问" : "Admins only"}</h1>
      <p class="muted">${isZh
        ? "请使用管理员 Google 账号登录，然后刷新本页。"
        : "Sign in with an admin Google account, then reload this page."}</p>
      <p style="margin-top:20px;"><a class="btn" href="/app${isZh ? "?lang=zh" : ""}">${isZh ? "去登录" : "Sign in"}</a></p>
    </div>`;
  return `<!doctype html>
<html lang="${isZh ? "zh-CN" : "en"}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<title>${isZh ? "管理后台" : "Admin"} · HostHTML.Online</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />
<style>
${BASE_CSS}
body { font-family:'Space Grotesk',-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif; }
${ADMIN_CSS}
</style>
</head>
<body class="adm">
  <main class="adm-main">${body}</main>
</body>
</html>`;
}

/** Overview (/admin): KPI cards + bar chart + daily table. */
export function renderAdmin(opts: {
  lang?: string;
  admin?: boolean;
  stats?: AdminStatsData | null;
  demand?: DemandSummary | null;
} = {}): string {
  const isZh = opts.lang === "zh";
  if (!opts.admin || !opts.stats) return adminGate(opts.lang);
  const s = opts.stats;
  const maxPv = Math.max(1, ...s.daily.map((d) => d.pv));
  const bars = s.daily
    .map((d) => {
      const pct = d.pv === 0 ? 1.5 : Math.max(4, Math.round((d.pv / maxPv) * 100));
      return `<div class="bar${d.pv === 0 ? " zero" : ""}" style="height:${pct}%" title="${d.date} · PV ${d.pv} · UV ${d.uv} · +${d.newUsers}"></div>`;
    })
    .join("");
  const rangeSumPv = s.daily.reduce((a, d) => a + d.pv, 0);
  const rangeSumUv = s.daily.reduce((a, d) => a + d.uv, 0);
  const rangeLinks = [7, 30, 90, 180]
    .map((n) => `<a class="${s.range.days === n ? "cur" : ""}" href="/admin?days=${n}${isZh ? "&lang=zh" : ""}">${n}${isZh ? " 天" : "d"}</a>`)
    .join("");
  const kpi = (k: string, v: number | string, sub = "") =>
    `<div class="adm-kpi"><div class="k">${k}</div><div class="v">${v}</div>${sub ? `<div class="s">${sub}</div>` : ""}</div>`;
  const rows = [...s.daily]
    .reverse()
    .map(
      (d) =>
        `<tr><td class="adm-mono">${d.date}</td><td class="r"${d.pv === 0 ? ' style="color:var(--muted)"' : ""}>${d.pv}</td><td class="r"${d.uv === 0 ? ' style="color:var(--muted)"' : ""}>${d.uv}</td><td class="r"${d.newUsers === 0 ? ' style="color:var(--muted)"' : ""}>${d.newUsers ? `+${d.newUsers}` : "0"}</td></tr>`,
    )
    .join("");
  const firstDate = s.daily[0]?.date ?? s.range.from;
  const lastDate = s.daily[s.daily.length - 1]?.date ?? s.range.to;

  // Demand probe panel: how many users clicked the per-page Stats button and
  // how many API clients / agents fetched page stats.
  const dm = opts.demand;
  const demandKind = (k: string): string =>
    k === "user_stats_click"
      ? (isZh ? "用户点击按钮" : "User button click")
      : k === "agent_stats_fetch"
        ? (isZh ? "Agent 获取" : "Agent fetch")
        : (isZh ? "API Key 获取" : "API key fetch");
  const demandPanel = dm
    ? `<div class="adm-panel">
        <div class="adm-panel-h">
          <h2>${isZh ? "统计功能需求（探测）" : "Stats demand (probe)"}</h2>
          <span class="sub">${isZh ? "每篇文档的「📊 统计」按钮点击 + /api/v1/pages/:id/stats 调用次数；只提供极简数据" : "Per-page 📊 Stats button clicks + /api/v1/pages/:id/stats calls; minimal data only"}</span>
        </div>
        <div class="adm-panel-b">
          <div class="adm-kpis">
            ${kpi(isZh ? "用户点击「统计」" : "User button clicks", dm.userClicks, isZh ? `${dm.userClickers} 位用户 · ${dm.clickedPages} 篇文档` : `${dm.userClickers} users · ${dm.clickedPages} pages`)}
            ${kpi(isZh ? "Agent 获取统计" : "Agent stats fetches", dm.agentFetches, isZh ? `${dm.agentFetchers} 个 Agent` : `${dm.agentFetchers} agents`)}
            ${kpi(isZh ? "人类 API Key 获取" : "Human API fetches", dm.userApiFetches, isZh ? `${dm.userApiFetchers} 个账号` : `${dm.userApiFetchers} accounts`)}
            ${kpi(isZh ? "合计" : "Total", dm.total, isZh ? "全部探测事件" : "all probe events")}
          </div>
        </div>
        ${dm.recent.length
          ? `<div class="adm-scroll"><table class="adm-tbl">
              <thead><tr>
                <th>${isZh ? "时间 (UTC)" : "Time (UTC)"}</th>
                <th>${isZh ? "类型" : "Kind"}</th>
                <th>${isZh ? "谁" : "Who"}</th>
                <th>${isZh ? "文档" : "Page"}</th>
                <th>${isZh ? "备注" : "Meta"}</th>
              </tr></thead>
              <tbody>${dm.recent
                .slice(0, 15)
                .map(
                  (r) => `<tr>
                    <td class="adm-mono">${fmtTime(r.ts)}</td>
                    <td><span class="adm-pill ${r.kind === "user_stats_click" ? "pub" : r.kind === "agent_stats_fetch" ? "rev" : "priv"}">${esc(demandKind(r.kind))}</span></td>
                    <td><div class="main">${esc(r.actorLabel || r.actorId || "—")}</div><div class="sub adm-mono">${esc(r.actorKind || "")}</div></td>
                    <td><div class="main">${esc(r.pageTitle || "—")}</div><div class="sub adm-mono">${esc(r.pageId || "")}</div></td>
                    <td class="adm-mono">${esc(r.meta || "—")}</td>
                  </tr>`,
                )
                .join("")}</tbody>
            </table></div>`
          : `<div class="adm-empty">${isZh ? "还没有人点击或调用统计接口" : "No clicks or stats fetches yet"}</div>`}
      </div>`
    : "";

  const content = `
    <div class="adm-head">
      <h1>${isZh ? "概览" : "Overview"}</h1>
      <p>${s.range.from} → ${s.range.to} (UTC)</p>
    </div>
    <div class="adm-kpis">
      ${kpi(isZh ? "总 PV" : "Total PV", s.totals.pvAllTime)}
      ${kpi(isZh ? "总 UV" : "Total UV", s.totals.uvAllTime)}
      ${kpi(isZh ? "注册用户" : "Users", s.totals.users)}
      ${kpi(isZh ? "有效 Agent" : "Active agents", s.totals.activeAgents)}
      ${kpi(isZh ? "公开页面" : "Public pages", s.totals.publicPages)}
    </div>
    ${demandPanel}
    <div class="adm-panel">
      <div class="adm-panel-h">
        <h2>${isZh ? "每日访问量" : "Daily visits"}</h2>
        <span class="sub">${isZh ? `区间 PV ${rangeSumPv} · UV ${rangeSumUv} · 峰值 ${maxPv}/天` : `range PV ${rangeSumPv} · UV ${rangeSumUv} · peak ${maxPv}/day`}</span>
        <span class="fill"></span>
        <div class="adm-seg">${rangeLinks}</div>
      </div>
      <div class="adm-chart">${bars}</div>
      <div class="adm-chart-x"><span>${firstDate}</span><span>${lastDate}</span></div>
    </div>
    <div class="adm-panel">
      <div class="adm-panel-h">
        <h2>${isZh ? "每日明细" : "Daily detail"}</h2>
        <span class="fill"></span>
        <span class="sub">${isZh ? "JSON API：" : "JSON API: "}<a href="/api/admin/stats?days=${s.range.days}" style="color:var(--accent);text-decoration:none;font-family:'JetBrains Mono',monospace;font-size:12px;">/api/admin/stats?days=${s.range.days}</a></span>
      </div>
      <div class="adm-scroll">
        <table class="adm-tbl">
          <thead><tr>
            <th>${isZh ? "日期 (UTC)" : "Date (UTC)"}</th>
            <th class="r">PV</th>
            <th class="r">UV</th>
            <th class="r">${isZh ? "新增用户" : "New users"}</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>`;
  return admLayout({ lang: opts.lang, title: isZh ? "概览 · HostHTML 管理" : "Overview · HostHTML Admin", active: "overview", content });
}

/** Users list (/admin/users): every real user and how many pages they own. */
export function renderAdminUsers(opts: {
  lang?: string;
  admin?: boolean;
  /** Echo of the applied search query. */
  q?: string;
  users?: Array<{
    id: string;
    name: string;
    email: string;
    subdomain: string | null;
    plan?: string;
    createdAt: number;
    pageCount: number;
    totalSize: number;
  }>;
}): string {
  const isZh = opts.lang === "zh";
  if (!opts.admin || !opts.users) return adminGate(opts.lang);
  const totalPages = opts.users.reduce((a, u) => a + u.pageCount, 0);
  const withPages = opts.users.filter((u) => u.pageCount > 0).length;
  const rows = opts.users
    .map(
      (u) => `<tr>
        <td>
          <div class="adm-who">
            <span class="adm-av">${esc(initials(u.name, u.email))}</span>
            <div><div class="main">${esc(u.name || "—")} ${u.plan === "pro" ? '<span class="adm-pill pub">Pro</span>' : '<span class="adm-pill priv">Free</span>'}</div><div class="sub">${esc(u.email)}</div></div>
          </div>
        </td>
        <td>${u.subdomain
          ? `<a href="https://${esc(u.subdomain)}.hosthtml.online" target="_blank" rel="noopener" class="adm-code">${esc(u.subdomain)}.hosthtml.online</a>`
          : '<span class="muted">—</span>'}</td>
        <td class="r"><span class="adm-count${u.pageCount === 0 ? " zero" : ""}">${u.pageCount}</span></td>
        <td class="r" title="${u.totalSize} B">${fmtBytes(u.totalSize)}</td>
        <td class="adm-mono">${fmtTime(u.createdAt)}</td>
      </tr>`,
    )
    .join("");
  const q = opts.q || "";
  const content = `
    <div class="adm-head">
      <h1>${isZh ? "用户" : "Users"}</h1>
      <p>${q
        ? (isZh
            ? `搜索 “${esc(q)}” 匹配 ${opts.users.length} 个用户 · 其中 ${withPages} 个有文档 · 共 ${totalPages} 篇`
            : `${opts.users.length} users match “${esc(q)}” · ${withPages} with pages · ${totalPages} pages`)
        : (isZh
            ? `${opts.users.length} 个用户 · ${withPages} 个有文档 · 共 ${totalPages} 篇 · 按注册时间倒序`
            : `${opts.users.length} users · ${withPages} with pages · ${totalPages} pages · newest first`)}</p>
    </div>
    <div class="adm-panel">
      <form class="adm-filters" method="get" action="/admin/users">
        ${isZh ? '<input type="hidden" name="lang" value="zh" />' : ""}
        <label class="adm-field">${isZh ? "用户名 / 邮箱" : "Name / email"}
          <input class="adm-input" type="search" name="q" value="${esc(q)}" placeholder="${isZh ? "搜索用户名或邮箱" : "Search name or email"}" />
        </label>
        <button class="adm-btn" type="submit">${isZh ? "搜索" : "Search"}</button>
        ${q ? `<a class="adm-clear" href="/admin/users${isZh ? "?lang=zh" : ""}">${isZh ? "清除" : "Clear"}</a>` : ""}
      </form>
      <div class="adm-scroll">
        <table class="adm-tbl">
          <thead><tr>
            <th>${isZh ? "用户" : "User"}</th>
            <th>${isZh ? "子域名" : "Subdomain"}</th>
            <th class="r">${isZh ? "文档数" : "Pages"}</th>
            <th class="r">${isZh ? "总大小" : "Total size"}</th>
            <th>${isZh ? "注册时间 (UTC)" : "Joined (UTC)"}</th>
          </tr></thead>
          <tbody>${rows || `<tr><td colspan="5" class="adm-empty">${isZh ? "暂无用户" : "No users yet"}</td></tr>`}</tbody>
        </table>
      </div>
    </div>`;
  return admLayout({ lang: opts.lang, title: isZh ? "用户 · HostHTML 管理" : "Users · HostHTML Admin", active: "users", content });
}

/** Agents list (/admin/agents): self-registered agents and their page counts. */
export function renderAdminAgents(opts: {
  lang?: string;
  admin?: boolean;
  agents?: Array<{
    id: string;
    name: string;
    email: string | null;
    description: string | null;
    tokenPrefix: string;
    lastUsedAt: number | null;
    createdAt: number;
    revokedAt: number | null;
    pageCount: number;
  }>;
}): string {
  const isZh = opts.lang === "zh";
  if (!opts.admin || !opts.agents) return adminGate(opts.lang);
  const active = opts.agents.filter((a) => !a.revokedAt).length;
  const totalPages = opts.agents.reduce((a, g) => a + g.pageCount, 0);
  const rows = opts.agents
    .map(
      (a) => `<tr>
        <td>
          <div class="adm-who">
            <span class="adm-av bot">${esc(initials(a.name))}</span>
            <div><div class="main">${esc(a.name)}</div><div class="adm-mono">${esc(a.id)}</div></div>
          </div>
        </td>
        <td>${a.email ? `<div class="main" style="font-weight:500;">${esc(a.email)}</div>` : '<span class="muted">—</span>'}${a.description ? `<div class="sub">${esc(a.description)}</div>` : ""}</td>
        <td><span class="adm-code">${esc(a.tokenPrefix)}…</span></td>
        <td class="r"><span class="adm-count${a.pageCount === 0 ? " zero" : ""}">${a.pageCount}</span></td>
        <td class="adm-mono">${a.lastUsedAt ? fmtTime(a.lastUsedAt) : "—"}</td>
        <td>${a.revokedAt ? `<span class="adm-pill rev">${isZh ? "已撤销" : "revoked"}</span>` : `<span class="adm-pill pub">${isZh ? "有效" : "active"}</span>`}</td>
        <td class="adm-mono">${fmtTime(a.createdAt)}</td>
      </tr>`,
    )
    .join("");
  const content = `
    <div class="adm-head">
      <h1>Agents</h1>
      <p>${isZh
        ? `${opts.agents.length} 个 Agent · ${active} 个有效 · 共 ${totalPages} 篇 · 按注册时间倒序`
        : `${opts.agents.length} agents · ${active} active · ${totalPages} pages · newest first`}</p>
    </div>
    <div class="adm-panel">
      <div class="adm-scroll">
        <table class="adm-tbl">
          <thead><tr>
            <th>Agent</th>
            <th>${isZh ? "联系 / 说明" : "Contact / description"}</th>
            <th>Token</th>
            <th class="r">${isZh ? "文档数" : "Pages"}</th>
            <th>${isZh ? "最近使用 (UTC)" : "Last used (UTC)"}</th>
            <th>${isZh ? "状态" : "Status"}</th>
            <th>${isZh ? "创建时间 (UTC)" : "Created (UTC)"}</th>
          </tr></thead>
          <tbody>${rows || `<tr><td colspan="7" class="adm-empty">${isZh ? "暂无 Agent" : "No agents yet"}</td></tr>`}</tbody>
        </table>
      </div>
    </div>`;
  return admLayout({ lang: opts.lang, title: "Agents · HostHTML Admin", active: "agents", content });
}

type AdminPageSortKey = "size" | "updated" | "created" | "title";

/** Pages list (/admin/pages): every hosted document with size, sortable + paged. */
export function renderAdminPages(opts: {
  lang?: string;
  admin?: boolean;
  list?: {
    rows: Array<{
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
    }>;
    total: number;
    page: number;
    perPage: number;
    totalPages: number;
    sort: AdminPageSortKey;
    dir: "asc" | "desc";
    /** Echo of the applied filters. */
    q: string;
    user: string;
  };
}): string {
  const isZh = opts.lang === "zh";
  if (!opts.admin || !opts.list) return adminGate(opts.lang);
  const L = opts.list;
  const href = (sort: AdminPageSortKey, dir: "asc" | "desc", page = 1, keepFilters = true): string => {
    const p = new URLSearchParams();
    p.set("sort", sort);
    p.set("dir", dir);
    if (page > 1) p.set("page", String(page));
    if (L.perPage !== 50) p.set("per", String(L.perPage));
    if (keepFilters) {
      if (L.q) p.set("q", L.q);
      if (L.user) p.set("user", L.user);
    }
    if (isZh) p.set("lang", "zh");
    return `/admin/pages?${p.toString()}`;
  };
  // Clicking the active sort column flips direction; another column starts desc
  // (asc for title).
  const sortHeader = (key: AdminPageSortKey, label: string, numeric = false): string => {
    const cur = L.sort === key;
    const nextDir: "asc" | "desc" = cur ? (L.dir === "asc" ? "desc" : "asc") : key === "title" ? "asc" : "desc";
    const arrow = cur ? `<span style="font-size:10px;"> ${L.dir === "asc" ? "▲" : "▼"}</span>` : "";
    return `<th class="${numeric ? "r" : ""}"><a class="${cur ? "cur" : ""}" href="${href(key, nextDir)}">${label}${arrow}</a></th>`;
  };
  const quick = ([
    ["size", "desc", isZh ? "大小 ↓" : "Size ↓"],
    ["size", "asc", isZh ? "大小 ↑" : "Size ↑"],
    ["updated", "desc", isZh ? "最近更新" : "Updated"],
    ["created", "desc", isZh ? "最新创建" : "Created"],
  ] as Array<[AdminPageSortKey, "asc" | "desc", string]>)
    .map(([s, d, label]) => `<a class="${L.sort === s && L.dir === d ? "cur" : ""}" href="${href(s, d)}">${label}</a>`)
    .join("");

  const rows = L.rows
    .map((p) => {
      const owner = p.ownerEmail || p.ownerName;
      return `<tr>
        <td>
          <a href="/p/${esc(p.id)}" target="_blank" rel="noopener" class="main" style="color:var(--text);text-decoration:none;">${esc(p.title || "(untitled)")}</a>
          <div class="adm-mono">${esc(p.id)}${p.subdomain ? ` · ${esc(p.subdomain)}.hosthtml.online` : ""}</div>
        </td>
        <td>${owner
          ? `<div class="adm-who"><span class="adm-av" style="width:26px;height:26px;font-size:11px;border-radius:8px;">${esc(initials(p.ownerName || "", p.ownerEmail))}</span><div><div class="main" style="font-weight:500;">${esc(p.ownerName || "—")}</div><div class="sub">${esc(p.ownerEmail || "")}</div></div></div>`
          : '<span class="muted">—</span>'}</td>
        <td class="r" title="${p.size} B">${fmtBytes(p.size)}</td>
        <td>${p.isPublic ? `<span class="adm-pill pub">${isZh ? "公开" : "public"}</span>` : `<span class="adm-pill priv">${isZh ? "私有" : "private"}</span>`}</td>
        <td class="adm-mono">${fmtTime(p.createdAt)}</td>
        <td class="adm-mono">${fmtTime(p.updatedAt)}</td>
      </tr>`;
    })
    .join("");

  const pageLink = (n: number, label: string, off: boolean): string =>
    off ? `<a class="off">${label}</a>` : `<a href="${href(L.sort, L.dir, n)}">${label}</a>`;
  const pager =
    L.totalPages > 1
      ? `<div class="adm-pager">
          ${pageLink(L.page - 1, isZh ? "← 上一页" : "← Prev", L.page <= 1)}
          <span>${isZh ? `第 ${L.page} / ${L.totalPages} 页` : `Page ${L.page} / ${L.totalPages}`}</span>
          ${pageLink(L.page + 1, isZh ? "下一页 →" : "Next →", L.page >= L.totalPages)}
        </div>`
      : "";

  const filtered = !!(L.q || L.user);
  const filterBits: string[] = [];
  if (L.q) filterBits.push(isZh ? `名称含 “${esc(L.q)}”` : `title ~ “${esc(L.q)}”`);
  if (L.user) filterBits.push(isZh ? `所有者含 “${esc(L.user)}”` : `owner ~ “${esc(L.user)}”`);
  const content = `
    <div class="adm-head">
      <h1>${isZh ? "文档" : "Pages"}</h1>
      <p>${isZh
        ? `${filtered ? "匹配 " : "共 "}${L.total} 篇${filterBits.length ? `（${filterBits.join("，")}）` : ""} · 当前按 ${L.sort} ${L.dir === "asc" ? "升序" : "降序"} · 每页 ${L.perPage} 条`
        : `${L.total} ${filtered ? "matching " : ""}pages${filtered ? ` (${filterBits.join(", ")})` : ""} · sorted by ${L.sort} ${L.dir} · ${L.perPage} per page`}</p>
    </div>
    <div class="adm-panel">
      <div class="adm-panel-h">
        <h2>${isZh ? "全部文档" : "All pages"}</h2>
        <span class="fill"></span>
        <div class="adm-seg">${quick}</div>
      </div>
      <form class="adm-filters" method="get" action="/admin/pages">
        <input type="hidden" name="sort" value="${L.sort}" />
        <input type="hidden" name="dir" value="${L.dir}" />
        ${L.perPage !== 50 ? `<input type="hidden" name="per" value="${L.perPage}" />` : ""}
        ${isZh ? '<input type="hidden" name="lang" value="zh" />' : ""}
        <label class="adm-field">${isZh ? "文档名称" : "Page name"}
          <input class="adm-input" type="search" name="q" value="${esc(L.q)}" placeholder="${isZh ? "搜索标题 / slug" : "Search title / slug"}" />
        </label>
        <label class="adm-field">${isZh ? "用户名" : "User"}
          <input class="adm-input" type="search" name="user" value="${esc(L.user)}" placeholder="${isZh ? "按所有者名称 / 邮箱过滤" : "Filter by owner name / email"}" />
        </label>
        <button class="adm-btn" type="submit">${isZh ? "搜索" : "Search"}</button>
        ${filtered ? `<a class="adm-clear" href="${href(L.sort, L.dir, 1, false)}">${isZh ? "清除筛选" : "Clear"}</a>` : ""}
      </form>
      <div class="adm-scroll">
        <table class="adm-tbl">
          <thead><tr>
            ${sortHeader("title", isZh ? "文档" : "Page")}
            <th>${isZh ? "所有者" : "Owner"}</th>
            ${sortHeader("size", isZh ? "大小" : "Size", true)}
            <th>${isZh ? "状态" : "Status"}</th>
            ${sortHeader("created", isZh ? "创建时间 (UTC)" : "Created (UTC)")}
            ${sortHeader("updated", isZh ? "更新时间 (UTC)" : "Updated (UTC)")}
          </tr></thead>
          <tbody>${rows || `<tr><td colspan="6" class="adm-empty">${filtered ? (isZh ? "没有匹配的文档" : "No pages match these filters") : (isZh ? "暂无文档" : "No pages yet")}</td></tr>`}</tbody>
        </table>
      </div>
      ${pager}
    </div>`;
  return admLayout({ lang: opts.lang, title: isZh ? "文档 · HostHTML 管理" : "Pages · HostHTML Admin", active: "pages", content });
}


const SOURCE_LABELS: Record<string, { zh: string; en: string }> = {
  direct: { zh: "直接访问", en: "Direct" },
  internal: { zh: "站内跳转", en: "Internal" },
  search: { zh: "搜索引擎", en: "Search engines" },
  social: { zh: "社交网络", en: "Social" },
  ai: { zh: "AI 助手", en: "AI assistants" },
  referral: { zh: "外部推荐", en: "Referrals" },
  unknown: { zh: "未知（旧数据）", en: "Unknown (older)" },
};

function srcName(k: string, isZh: boolean): string {
  return SOURCE_LABELS[k]?.[isZh ? "zh" : "en"] ?? k;
}

function pageLabel(p: TrafficPageRow, isZh: boolean): string {
  const t = p.title || p.path || "/";
  return t;
}

function pageHostLine(p: TrafficPageRow): string {
  const host = p.host.toLowerCase().replace(/^www\./, "");
  if (host === "hosthtml.online") return p.path;
  const sub = host.endsWith(".hosthtml.online") ? host.slice(0, -".hosthtml.online".length) : host;
  return `${sub}.hosthtml.online${p.path === "/" ? "" : p.path}`;
}

const COUNTRY_NAMES: Record<string, [string, string]> = {
  US: ["美国", "United States"], CN: ["中国", "China"], HK: ["中国香港", "Hong Kong"], TW: ["中国台湾", "Taiwan"],
  MO: ["中国澳门", "Macao"], JP: ["日本", "Japan"], KR: ["韩国", "South Korea"], SG: ["新加坡", "Singapore"],
  GB: ["英国", "United Kingdom"], DE: ["德国", "Germany"], FR: ["法国", "France"], CA: ["加拿大", "Canada"],
  AU: ["澳大利亚", "Australia"], IN: ["印度", "India"], BR: ["巴西", "Brazil"], RU: ["俄罗斯", "Russia"],
  NL: ["荷兰", "Netherlands"], ES: ["西班牙", "Spain"], IT: ["意大利", "Italy"], SE: ["瑞典", "Sweden"],
  CH: ["瑞士", "Switzerland"], PL: ["波兰", "Poland"], UA: ["乌克兰", "Ukraine"], TR: ["土耳其", "Türkiye"],
  VN: ["越南", "Vietnam"], TH: ["泰国", "Thailand"], MY: ["马来西亚", "Malaysia"], ID: ["印度尼西亚", "Indonesia"],
  PH: ["菲律宾", "Philippines"], MX: ["墨西哥", "Mexico"], AR: ["阿根廷", "Argentina"], ZA: ["南非", "South Africa"],
  AE: ["阿联酋", "United Arab Emirates"], SA: ["沙特阿拉伯", "Saudi Arabia"], IL: ["以色列", "Israel"],
  EG: ["埃及", "Egypt"], NG: ["尼日利亚", "Nigeria"], KE: ["肯尼亚", "Kenya"], NZ: ["新西兰", "New Zealand"],
  IE: ["爱尔兰", "Ireland"], PT: ["葡萄牙", "Portugal"], GR: ["希腊", "Greece"],
  RO: ["罗马尼亚", "Romania"], HU: ["匈牙利", "Hungary"], AT: ["奥地利", "Austria"], BE: ["比利时", "Belgium"],
  DK: ["丹麦", "Denmark"], NO: ["挪威", "Norway"], FI: ["芬兰", "Finland"], CL: ["智利", "Chile"],
  CO: ["哥伦比亚", "Colombia"], PE: ["秘鲁", "Peru"], PK: ["巴基斯坦", "Pakistan"], BD: ["孟加拉国", "Bangladesh"],
  IR: ["伊朗", "Iran"], IQ: ["伊拉克", "Iraq"], KZ: ["哈萨克斯坦", "Kazakhstan"], LU: ["卢森堡", "Luxembourg"],
  CZ: ["捷克", "Czechia"], SK: ["斯洛伐克", "Slovakia"], BG: ["保加利亚", "Bulgaria"], HR: ["克罗地亚", "Croatia"],
  RS: ["塞尔维亚", "Serbia"], LT: ["立陶宛", "Lithuania"], LV: ["拉脱维亚", "Latvia"], EE: ["爱沙尼亚", "Estonia"],
  SI: ["斯洛文尼亚", "Slovenia"], IS: ["冰岛", "Iceland"], CY: ["塞浦路斯", "Cyprus"], MA: ["摩洛哥", "Morocco"],
  TN: ["突尼斯", "Tunisia"], DZ: ["阿尔及利亚", "Algeria"], GH: ["加纳", "Ghana"], ET: ["埃塞俄比亚", "Ethiopia"],
  TZ: ["坦桑尼亚", "Tanzania"], UG: ["乌干达", "Uganda"], LK: ["斯里兰卡", "Sri Lanka"], NP: ["尼泊尔", "Nepal"],
  MM: ["缅甸", "Myanmar"], KH: ["柬埔寨", "Cambodia"], LA: ["老挝", "Laos"], MN: ["蒙古", "Mongolia"],
  T1: ["Tor 网络", "Tor network"],
};

function countryName(code: string, isZh: boolean): string {
  if (code === "unknown") return isZh ? "未知" : "Unknown";
  const hit = COUNTRY_NAMES[code];
  return hit ? (isZh ? hit[0] : hit[1]) : code;
}

const PIE_COLORS = ["#4f8cff", "#7c5cff", "#1a7f37", "#d29922", "#cf222e", "#0969da", "#bf3989", "#0f766e", "#953800"];

function pieLabel(code: string, isZh: boolean): string {
  if (code === "other") return isZh ? "其他" : "Other";
  if (code === "unknown") return isZh ? "未知" : "Unknown";
  const name = countryName(code, isZh);
  return isZh ? `${name} ${code}` : name;
}

/** Traffic analytics page (/admin/traffic): sources, referrers, top pages, daily page detail. */
export function renderTraffic(opts: { lang?: string; admin?: boolean; data?: TrafficData | null } = {}): string {
  const isZh = opts.lang === "zh";
  if (!opts.admin || !opts.data) return adminGate(opts.lang);
  const D = opts.data;
  const days = D.range.days;
  const rangeLinks = [7, 30, 90, 180]
    .map((n) => `<a class="${days === n ? "cur" : ""}" href="/admin/traffic?days=${n}${isZh ? "&lang=zh" : ""}">${n}${isZh ? " 天" : "d"}</a>`)
    .join("");

  const kpi = (k: string, v: number | string, s = "") =>
    `<div class="adm-kpi"><div class="k">${k}</div><div class="v">${v}</div>${s ? `<div class="s">${s}</div>` : ""}</div>`;
  const perVisitor = D.totals.uv > 0 ? (D.totals.pv / D.totals.uv).toFixed(1) : "0";
  const topSource = D.sources[0];

  // --- Source distribution ---
  const srcRows = D.sources.length
    ? D.sources
        .map((s) => {
          const pct = Math.round(s.share * 1000) / 10;
          return `<div class="adm-src-row">
            <span class="nm"><span class="adm-dot ${esc(s.source)}"></span>${esc(srcName(s.source, isZh))}</span>
            <div class="track"><div class="fill" style="width:${Math.max(pct, 1.5)}%"></div></div>
            <span class="n">${s.pv} PV</span>
            <span class="n">${s.uv} UV</span>
            <span class="n muted">${pct}%</span>
          </div>`;
        })
        .join("")
    : `<div class="adm-empty">${isZh ? "所选时间段内还没有访问数据" : "No visits in this period yet"}</div>`;

  // --- Country pie (donut, top 8 + Other) ---
  const cList = D.countries;
  const topC = cList.slice(0, 8);
  const restC = cList.slice(8);
  const pieSlices: { key: string; label: string; pv: number; uv: number; share: number; color: string }[] = topC.map((c, i) => ({
    key: c.code,
    label: pieLabel(c.code, isZh),
    pv: c.pv,
    uv: c.uv,
    share: c.share,
    color: PIE_COLORS[i % PIE_COLORS.length],
  }));
  if (restC.length) {
    const pv = restC.reduce((a, c) => a + c.pv, 0);
    const uv = restC.reduce((a, c) => a + c.uv, 0);
    pieSlices.push({
      key: "other",
      label: pieLabel("other", isZh),
      pv,
      uv,
      share: D.totals.pv > 0 ? pv / D.totals.pv : 0,
      color: "#8b949e",
    });
  }
  let accPct = 0;
  const pieSegs = pieSlices
    .map((sl) => {
      const p = Math.max(0, Math.min(100, sl.share * 100));
      const seg = `<circle cx="21" cy="21" r="15.9155" fill="none" stroke="${sl.color}" stroke-width="5.2" stroke-dasharray="${(p - 0.35 > 0.6 ? p - 0.35 : p).toFixed(3)} ${(100 - (p - 0.35 > 0.6 ? p - 0.35 : p)).toFixed(3)}" stroke-dashoffset="${(-accPct).toFixed(3)}" transform="rotate(-90 21 21)"><title>${esc(sl.label)} · ${sl.pv} PV · ${(sl.share * 100).toFixed(1)}%</title></circle>`;
      accPct += p;
      return seg;
    })
    .join("");
  const pieHtml = pieSlices.length
    ? `<div class="adm-pie">
        <svg viewBox="0 0 42 42" role="img" aria-label="${isZh ? "访问来源国家饼图" : "Visits by country pie chart"}">
          <circle cx="21" cy="21" r="15.9155" fill="none" stroke="var(--bg-soft)" stroke-width="5.2" />
          ${pieSegs}
          <text x="21" y="20.4" text-anchor="middle" class="c-total">${D.totals.pv}</text>
          <text x="21" y="24.3" text-anchor="middle" class="c-sub">PV</text>
        </svg>
        <div class="adm-legend">
          <div class="adm-legend-head"><span></span><span>${isZh ? "国家 / 地区" : "Country / region"}</span><span class="n">PV</span><span class="n">UV</span><span class="n">${isZh ? "占比" : "Share"}</span></div>
          ${pieSlices
            .map(
              (sl) => `<div class="adm-legend-row">
                <span class="sw" style="background:${sl.color}"></span>
                <span class="nm">${esc(sl.label)}${sl.key === "other" || sl.key === "unknown" ? "" : `<small>${esc(sl.key)}</small>`}</span>
                <span class="n">${sl.pv}</span>
                <span class="n">${sl.uv}</span>
                <span class="n muted">${(sl.share * 100).toFixed(1)}%</span>
              </div>`,
            )
            .join("")}
        </div>
      </div>`
    : `<div class="adm-empty">${isZh ? "所选时间段内还没有访问数据" : "No visits in this period yet"}</div>`;

  // --- External referrers ---
  const refRows = D.referrers.length
    ? D.referrers
        .map(
          (r) => `<tr>
            <td><span class="adm-mono" style="color:var(--text);font-size:12.5px;">${esc(r.host)}</span></td>
            <td><span class="adm-pill ${r.source === "search" ? "pub" : r.source === "ai" ? "rev" : "priv"}">${esc(srcName(r.source, isZh))}</span></td>
            <td class="r">${r.pv}</td>
            <td class="r">${r.uv}</td>
          </tr>`,
        )
        .join("")
    : `<tr><td colspan="4" class="adm-empty">${isZh ? "暂无外部来源（直接访问或站内跳转）" : "No external referrers yet (direct / internal only)"}</td></tr>`;

  // --- Top pages ---
  const maxPagePv = Math.max(1, ...D.pages.map((p) => p.pv));
  const pageRowsHtml = D.pages.length
    ? D.pages
        .map((p) => {
          const pct = Math.max(3, Math.round((p.pv / maxPagePv) * 100));
          const titleHtml = p.href
            ? `<a class="adm-page-link" href="${esc(p.href)}" target="_blank" rel="noopener">${esc(pageLabel(p, isZh))}</a>`
            : `<span class="adm-page-plain">${esc(pageLabel(p, isZh))}</span>`;
          return `<tr>
            <td>
              <div>${titleHtml}</div>
              <div class="adm-mono">${esc(pageHostLine(p))}</div>
            </td>
            <td class="r">${p.pv}</td>
            <td class="r">${p.uv}</td>
            <td class="r" style="width:170px;">
              <div class="adm-size" title="${p.pv} PV / ${p.uv} UV">
                <div class="track" style="width:96px;"><div class="fillbar" style="width:${pct}%"></div></div>
              </div>
            </td>
          </tr>`;
        })
        .join("")
    : `<tr><td colspan="4" class="adm-empty">${isZh ? "暂无访问的页面" : "No pages visited yet"}</td></tr>`;

  // --- Daily: which pages were visited each day ---
  const dayHtml = D.daily.length
    ? D.daily
        .map((d) => {
          const chips = d.pages
            .map((p) => {
              const inner = `<span>${esc(pageLabel(p, isZh))}</span><b>×${p.pv}</b>${p.uv < p.pv ? `<span class="h">${p.uv} UV</span>` : ""}`;
              return p.href
                ? `<a class="adm-chip" href="${esc(p.href)}" target="_blank" rel="noopener" title="${esc(pageHostLine(p))}">${inner}</a>`
                : `<span class="adm-chip" title="${esc(pageHostLine(p))}">${inner}</span>`;
            })
            .join("");
          return `<div class="adm-day">
            <span class="d">${d.date}</span>
            <span class="tot"><b>${d.pv}</b> PV · <b>${d.uv}</b> UV</span>
            <div class="adm-chips">${chips || `<span class="muted">—</span>`}</div>
          </div>`;
        })
        .join("")
    : `<div class="adm-empty">${isZh ? "暂无每日访问记录" : "No daily visits yet"}</div>`;

  const content = `
    <div class="adm-head">
      <h1>${isZh ? "流量分析" : "Traffic"}</h1>
      <p>${D.range.from} → ${D.range.to} (UTC)</p>
      <span class="fill"></span>
      <div class="adm-seg">${rangeLinks}</div>
    </div>
    <div class="adm-kpis">
      ${kpi(isZh ? `近 ${days} 天 PV` : `PV · ${days}d`, D.totals.pv)}
      ${kpi(isZh ? `近 ${days} 天 UV` : `UV · ${days}d`, D.totals.uv)}
      ${kpi(isZh ? "被访问的页面" : "Pages visited", D.totals.pages)}
      ${kpi(isZh ? "人均浏览" : "PV per visitor", perVisitor, isZh ? "PV ÷ UV" : "PV ÷ UV")}
      ${kpi(isZh ? "主要来源" : "Top source", topSource ? `${Math.round(topSource.share * 100)}%` : "—", topSource ? srcName(topSource.source, isZh) : "")}
    </div>
    <div class="adm-panel">
      <div class="adm-panel-h">
        <h2>${isZh ? "访问来源" : "Traffic sources"}</h2>
        <span class="sub">${isZh ? "按 Referer 归类：无来源 = 直接访问；站内链接 = 站内跳转" : "Classified from the Referer header: none = direct, same-site = internal"}</span>
      </div>
      <div class="adm-panel-b"><div class="adm-src">${srcRows}</div></div>
    </div>
    <div class="adm-panel">
      <div class="adm-panel-h">
        <h2>${isZh ? "访问来源国家" : "Visitor countries"}</h2>
        <span class="sub">${isZh ? "按 Cloudflare 边缘提供的国家代码统计；旧数据无此字段显示为未知" : "Country from Cloudflare's cf-ipcountry at the edge; older rows show as Unknown"}</span>
      </div>
      <div class="adm-panel-b">${pieHtml}</div>
    </div>
    <div class="adm-panel">
      <div class="adm-panel-h">
        <h2>${isZh ? "外部来源站点" : "External referrers"}</h2>
        <span class="sub">${isZh ? "只记录来源域名，不存完整 URL" : "Hostname only — full URLs and query strings are never stored"}</span>
      </div>
      <div class="adm-scroll">
        <table class="adm-tbl">
          <thead><tr>
            <th>${isZh ? "来源站点" : "Referrer host"}</th>
            <th>${isZh ? "类型" : "Type"}</th>
            <th class="r">PV</th>
            <th class="r">UV</th>
          </tr></thead>
          <tbody>${refRows}</tbody>
        </table>
      </div>
    </div>
    <div class="adm-panel">
      <div class="adm-panel-h">
        <h2>${isZh ? "热门页面" : "Top pages"}</h2>
        <span class="sub">${isZh ? "同一时间段内被访问最多的页面（含站内页面与用户页面）" : "Most visited pages in this period (site pages and hosted user pages)"}</span>
      </div>
      <div class="adm-scroll">
        <table class="adm-tbl">
          <thead><tr>
            <th>${isZh ? "页面" : "Page"}</th>
            <th class="r">PV</th>
            <th class="r">UV</th>
            <th class="r">${isZh ? "相对热度" : "Relative"}</th>
          </tr></thead>
          <tbody>${pageRowsHtml}</tbody>
        </table>
      </div>
    </div>
    <div class="adm-panel">
      <div class="adm-panel-h">
        <h2>${isZh ? "每天被访问的页面" : "Pages visited per day"}</h2>
        <span class="sub">${isZh ? "每天有哪些页面被看过，按 PV 倒序" : "Which pages were viewed each day, highest PV first"}</span>
      </div>
      ${dayHtml}
    </div>`;
  return admLayout({ lang: opts.lang, title: isZh ? "流量分析 · HostHTML 管理" : "Traffic · HostHTML Admin", active: "traffic", content });
}
