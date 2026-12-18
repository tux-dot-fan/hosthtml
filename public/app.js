// HostHTML app shell: login / pages list / create / edit / visibility.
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
      const err = new Error(`${res.status}: ${body}`);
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
    if (opts.title) panel.innerHTML += `<div class="dlg-title">${escapeHtml(opts.title)}</div>`;
    if (opts.message) panel.innerHTML += `<div class="dlg-msg">${escapeHtml(opts.message)}</div>`;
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
    throw new Error(data.message || data.error || `sign-in failed (${res.status})`);
  } catch (err) {
    const msg = err.message || String(err);
    if (root) renderLogin(msg);
    else alert((LANG === "zh" ? "登录失败：" : "Sign-in failed: ") + msg);
  }
}

function renderLogin(error = null) {
  const errBlock = error ? `<p class="muted" style="color:#ef4444">⚠ ${escapeHtml(error)}</p>` : "";
  root.innerHTML = `
    <section class="card login-box">
      <h2>${t.loginTitle}</h2>
      <p class="muted">${t.loginSub}</p>
      ${errBlock}
      <div style="margin-top:14px;">
        <button id="sign-in-google" class="provider-btn" style="width:100%;">
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.6 8.4 6.3 14.7z"/>
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.4-4.5 2.4-7.2 2.4-5.1 0-9.5-3.3-11.2-7.9l-6.5 5C9.6 39.6 16.3 44 24 44z"/>
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.1 5.6l6.2 5.2C41.4 35.7 44 30.4 44 24c0-1.3-.1-2.4-.4-3.5z"/>
          </svg>
          ${t.loginGoogle}
        </button>
      </div>
    </section>`;
  document.getElementById("sign-in-google").onclick = () => signInWith("google");
}

function fmtMB(bytes) {
  return (Number(bytes) / (1024 * 1024)).toFixed(2).replace(/\.?0+$/, "") + " MB";
}

function planLine(usage) {
  if (!usage) return "";
  const pro = usage.plan === "pro";
  const pagesTxt = pro ? `${usage.pages} ${t.unlimited}` : `${usage.pages}/${usage.maxPages}`;
  return ` · <span class="plan-pill ${pro ? "pro" : "free"}">${pro ? t.planPro : t.planFree}</span> ` +
    `${LANG === "zh" ? "页面" : "pages"} ${pagesTxt} · ${fmtMB(usage.totalBytes)} / ${fmtMB(usage.maxTotalBytes)} · ` +
    `${LANG === "zh" ? "单文件上限" : "file limit"} ${fmtMB(usage.maxFileBytes)}`;
}

function renderShell(user) {
  let usage = null;
  try { usage = JSON.parse(sessionStorage.getItem("usage") || "null"); } catch (e) {}
  root.innerHTML = `
    <div class="row" style="justify-content:space-between; align-items:center;">
      <h2 style="margin:0;">${t.myPages}</h2>
      <div class="row">
        <button id="upload-page" class="btn" style="padding:8px 14px;">${t.newUpload}</button>
        <button id="blank-page" class="btn ghost" style="padding:8px 14px;">${t.newBlank}</button>
        <button id="go-profile" class="btn ghost" style="padding:8px 14px;">👤 ${t.profile}</button>
        <button id="sign-out" class="btn ghost" style="padding:8px 14px;">${t.signOut}</button>
      </div>
    </div>
    <p class="muted">${escapeHtml(user.email)}${planLine(usage)}</p>
    <ul class="pages" id="page-list"></ul>`;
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
    root.innerHTML = `<p>${t.error} ${escapeHtml(err.message)}</p>`;
    return;
  }
  const userSub = profile.subdomain ? "https://" + profile.subdomain + ".hosthtml.online" : null;
  root.innerHTML = `
    <div class="row" style="justify-content:space-between; align-items:center;">
      <h2 style="margin:0;">${t.profileTitle}</h2>
      <button id="pf-back" class="btn ghost" style="padding:8px 14px;">${t.back}</button>
    </div>
    <p class="muted">${t.profileSub}</p>
    <section class="card" style="margin-top:16px;">
      <div class="muted" style="margin-bottom:6px;"><strong>${t.userSubLabel}</strong></div>
      <div class="row">
        <input id="pf-sub" style="width:220px;" value="${escapeHtml(profile.subdomain || "")}" placeholder="${t.userSubPlaceholder}" />
        <span class="muted">.hosthtml.online</span>
        <button id="pf-save" class="btn" style="padding:8px 16px;">${t.saveSub}</button>
        ${profile.subdomain ? `<button id="pf-clear" class="btn ghost" style="padding:8px 14px;">${LANG === "zh" ? "移除" : "Remove"}</button>` : ""}
      </div>
      ${userSub ? `<div class="muted" style="margin-top:10px;">${LANG === "zh" ? "你的个人主页：" : "Your profile at: "}<a href="${userSub}" target="_blank">${escapeHtml(profile.subdomain)}.hosthtml.online ↗</a></div>` : ""}
    </section>
    <section style="margin-top:24px;">
      <h3 style="margin:0 0 12px;">${t.profilePublicTitle}</h3>
      <div id="pf-pages"><p class="muted">${t.loading}</p></div>
    </section>
    <section style="margin-top:24px;">
      <h3 style="margin:0 0 6px;">🔑 ${t.apiKeysTitle}</h3>
      <p class="muted" style="margin:0 0 12px;">${t.apiKeysSub}</p>
      <div id="pf-keys" class="card" style="display:flex;flex-direction:column;gap:12px;"><p class="muted">${t.loading}</p></div>
    </section>`;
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
    if (!pub.length) { box.innerHTML = `<p class="muted">${LANG === "zh" ? "暂无公开页面" : "No public pages yet."}</p>`; return; }
    box.innerHTML = `<ul class="pages" id="pf-page-list"></ul>`;
    const list = document.getElementById("pf-page-list");
    list.innerHTML = pub.map((p) => `
      <li class="my-card">
        <div class="my-card-cover" ${p.cover ? `style="background-image:url('https://hosthtml.online/covers/${p.id}')"` : ""}>${p.cover ? "" : '<span class="my-card-cover-ph">&lt;/&gt;</span>'}</div>
        <div class="my-card-body">
          <div class="my-card-title">${escapeHtml(p.title)}</div>
          <div class="my-card-meta">${fmtSize(p.size)} · ${new Date(p.updatedAt).toLocaleString()}</div>
        </div>
      </li>`).join("");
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
    box.innerHTML = `<p style="color:#ef4444;">${t.error} ${escapeHtml(err.message)}</p>`;
    return;
  }
  const list = tokens.length
    ? `<ul class="pages" id="pf-key-list" style="grid-template-columns:1fr;">${tokens.map((k) => `
        <li class="my-card">
          <div class="my-card-body">
            <div class="my-card-top">
              <span class="my-card-title" style="font-family:ui-monospace,monospace;font-size:14px;">${escapeHtml(k.name)}</span>
              <span class="vis pub" style="font-family:ui-monospace,monospace;font-size:11px;">${escapeHtml(k.prefix)}…</span>
            </div>
            <div class="my-card-meta" style="font-size:11.5px;">${t.apiKeyRename}: ${new Date(k.createdAt).toLocaleString()} · ${t.apiKeyLast}: ${k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString() : t.apiKeyNever}</div>
            <div class="page-actions">
              <button class="del" data-id="${k.id}">${t.apiKeyRevoke}</button>
            </div>
          </div>
        </li>`).join("")}</ul>`
    : `<p class="muted">${t.apiKeyEmpty}</p>`;
  box.innerHTML = `
    <div class="row" style="gap:8px;">
      <input id="key-name" placeholder="${t.apiKeyNamePh}" style="flex:1;" maxlength="60" />
      <button id="key-create" class="btn" style="padding:9px 16px;">${t.apiKeyCreate}</button>
    </div>
    <div id="key-new" style="display:none;background:rgba(79,140,255,.08);border:1px solid rgba(79,140,255,.35);border-radius:10px;padding:12px 14px;"></div>
    <div id="key-list-wrap">${list}</div>`;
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
        await api(`/api/keys/${b.dataset.id}`, { method: "DELETE" });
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
  el.innerHTML = `
    <div style="font-weight:600;margin-bottom:6px;">🔐 ${t.apiKeyNewTitle} <span class="muted" style="font-family:ui-monospace,monospace;font-size:12px;">(${escapeHtml(name)})</span></div>
    <div style="font-size:12px;color:#ef4444;margin-bottom:8px;">⚠ ${t.apiKeyNewWarn}</div>
    <div class="row" style="gap:8px;">
      <input id="key-raw" readonly value="${escapeHtml(raw)}" style="flex:1;font-family:ui-monospace,monospace;font-size:12.5px;" onfocus="this.select()" />
      <button id="key-raw-copy" class="btn" style="padding:8px 14px;">${t.apiKeyCopy}</button>
    </div>
    <div class="muted" style="margin-top:6px;font-size:11.5px;">Prefix <code>${escapeHtml(prefix)}…</code></div>`;
  document.getElementById("key-raw-copy").onclick = () => copyText(raw, t.apiKeyCopied);
}

async function loadPages() {
  const list = document.getElementById("page-list");
  list.innerHTML = `<li class="muted">${t.loading}</li>`;
  try {
    const { pages } = await api("/api/pages");
    if (!pages.length) {
      list.innerHTML = `<li class="muted">${t.noPages}</li>`;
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
          return `
        <li class="my-card">
          <div class="my-card-cover" ${p.cover ? `style="background-image:url('https://hosthtml.online/covers/${p.id}')"` : ""}>${p.cover ? "" : '<span class="my-card-cover-ph">&lt;/&gt;</span>'}</div>
          <div class="my-card-body">
            <div class="my-card-top">
              <a href="#" data-id="${p.id}" class="my-card-title" title="${escapeHtml(p.title)}">${escapeHtml(p.title) || "(untitled)"}</a>
              <span class="vis ${p.isPublic ? "pub" : "priv"}">${p.isPublic ? t.pub : t.priv}</span>
              ${p.hasPassword ? `<span class="vis priv" title="${t.badgePw}">${t.badgePw}</span>` : ""}
              ${p.expiresAt ? `<span class="vis priv" title="${t.badgeExp} ${new Date(p.expiresAt).toLocaleString()}">${t.badgeExp} ${new Date(p.expiresAt).toLocaleDateString()}</span>` : ""}
            </div>
            ${p.description ? `<div class="my-card-desc">${escapeHtml(p.description)}</div>` : ""}
            <div class="my-card-url">
              <span class="my-url-text" title="${escapeHtml(pageUrl)}">${escapeHtml(pageUrl)}</span>
              <button class="my-url-copy" data-url="${escapeHtml(pageUrl)}" title="copy">📋</button>
            </div>
            <div class="my-card-meta">${fmtSize(p.size)} · ${new Date(p.updatedAt).toLocaleString()}</div>
            <div class="page-actions">
              <button class="edit" data-id="${p.id}">${t.actEdit}</button>
              <button class="view" data-id="${p.id}">${t.actView}</button>
              <button class="pub-toggle" data-id="${p.id}" data-pub="${p.isPublic}">${p.isPublic ? t.actPriv : t.actPub}</button>
              <button class="stats" data-id="${p.id}" data-title="${escapeHtml(p.title || "")}">${t.actStats}</button>
              <button class="del" data-id="${p.id}">🗑</button>
            </div>
            <div class="my-card-stats" style="display:none"></div>
          </div>
        </li>`;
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
          await api(`/api/pages/${b.dataset.id}`, { method: "PUT", body: JSON.stringify({ isPublic }) });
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
          const { stats } = await api(`/api/pages/${b.dataset.id}/stats`);
          queueDemandClick(b.dataset.id, b.dataset.title || "");
          box.textContent = LANG === "zh"
            ? `📊 累计浏览 ${stats.pv} · 访客 ${stats.uv} · 近 7 天 ${stats.pv7} 次（极简测试数据）`
            : `📊 ${stats.pv} views · ${stats.uv} visitors · ${stats.pv7} in last 7 days (minimal beta)`;
          box.style.display = "block";
        } catch (err) { toast(t.error + err.message); }
      };
    });
    list.querySelectorAll(".del").forEach((b) => {
      b.onclick = async () => {
        if (!(await uiConfirm(t.delConfirm, { danger: true, okText: t.dlgDelete, cancelText: t.dlgCancel }))) return;
        try {
          await api(`/api/pages/${b.dataset.id}`, { method: "DELETE" });
          toast(LANG === "zh" ? "已删除" : "Deleted");
          loadPages();
        } catch (err) { toast(t.error + err.message); }
      };
    });
  } catch (err) {
    list.innerHTML = `<li>${t.error} ${escapeHtml(err.message)}</li>`;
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
  const title = file.name.replace(/\.(html?)$/i, "") || "Untitled";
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
    if (file.size > maxFile) { toast(`${LANG === "zh" ? "文件太大" : "File too big"} (${LANG === "zh" ? "上限" : "limit"} ${Math.round(maxFile / (1024 * 1024))} MB)`); return; }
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
  overlay.innerHTML = `
    <div class="dlg" role="dialog" aria-modal="true">
      <div class="dlg-title">${t.loginTitle}</div>
      <div class="dlg-msg">${t.loginSub}</div>
      <div style="margin-top:16px;">
        <button class="provider-btn" style="width:100%;" data-act="google">
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.6 8.4 6.3 14.7z"/>
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.4-4.5 2.4-7.2 2.4-5.1 0-9.5-3.3-11.2-7.9l-6.5 5C9.6 39.6 16.3 44 24 44z"/>
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8c-.8 2.3-2.3 4.2-4.1 5.6l6.2 5.2C41.4 35.7 44 30.4 44 24c0-1.3-.1-2.4-.4-3.5z"/>
          </svg>
          ${t.loginGoogle}
        </button>
      </div>
      <div class="dlg-actions">
        <button class="dlg-btn" data-act="cancel">${LANG === "zh" ? "取消" : "Cancel"}</button>
      </div>
    </div>`;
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
    if (!/\.html?$/i.test(file.name)) {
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
      showErr(`${LANG === "zh" ? "文件太大，当前套餐上限 " : "File too big — plan limit is "}${Math.round(maxFile / (1024 * 1024))} MB`);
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
      body: JSON.stringify({ title, content: "<!doctype html>\n<html>\n<head>\n<meta charset=\"utf-8\" />\n<title>" + title + "</title>\n</head>\n<body>\n\n</body>\n</html>" }),
    });
    location.href = "/app/editor?pageId=" + page.id + (LANG === "zh" ? "&lang=zh" : "");
  } catch (err) { toast(t.error + err.message); }
}

// --- Editor view (loaded on /app/editor?pageId=...) ---
async function renderEditor(pageId) {
  let page = null;
  try {
    const res = await api(`/api/pages/${pageId}`, { timeout: 30000 });
    page = res.page;
  } catch (err) {
    root.innerHTML = `<p>${t.loadFailed} ${escapeHtml(err.message)}</p>`;
    return;
  }
  const moreLabel = LANG === "zh" ? "更多设置 ▾" : "More settings ▾";
  root.innerHTML = `
    <div class="row" style="justify-content:space-between; align-items:center;">
      <input id="ed-title" class="ed-title-input" value="${escapeHtml(page.title)}" placeholder="${LANG === "zh" ? "页面标题" : "Page title"}" />
      <div class="row">
        <button id="ed-open" class="btn ghost" style="padding:8px 14px;">${t.open}</button>
        <button id="ed-back" class="btn ghost" style="padding:8px 14px;">${t.back}</button>
        <button id="ed-save" class="btn" style="padding:8px 14px;">${t.save}</button>
      </div>
    </div>
    <div class="muted" style="margin-bottom:10px;">
      <span class="vis ${page.isPublic ? "pub" : "priv"}">${page.isPublic ? t.pub : t.priv}</span>
      <label style="margin-left:12px;"><input type="checkbox" id="ed-pub" ${page.isPublic ? "checked" : ""} /> ${LANG === "zh" ? "公开" : "Public"}</label>
    </div>
    <button id="ed-more" class="btn ghost" style="padding:6px 12px; font-size:13px; margin-bottom:12px;">${moreLabel}</button>
    <div id="ed-advanced" class="ed-advanced" style="display:none;">
      <div class="muted" style="margin-bottom:12px;">
        <label>${t.subLabel}：<input id="ed-sub" style="width:220px;" value="${escapeHtml(page.subdomain || "")}" placeholder="${t.subPlaceholder}" /> .hosthtml.online</label>
        <button id="ed-copy-sub" style="margin-left:8px; padding:5px 11px; font-size:12.5px; border-radius:7px; border:1px solid var(--border); background:transparent; color:var(--text); cursor:pointer;">${t.subCopy}</button>
      </div>
      <div class="muted" style="margin-bottom:12px;">
        <label>${t.descLabel}：<input id="ed-desc" style="width:70%;" value="${escapeHtml(page.description || "")}" placeholder="${t.descPlaceholder}" maxlength="200" /></label>
      </div>
      <div class="muted" style="margin-bottom:12px; display:flex; gap:16px; flex-wrap:wrap; align-items:flex-end;">
        <label>${t.pwLabel}：<input id="ed-pw" type="text" style="width:190px;" placeholder="${page.hasPassword ? t.pwPhSet : t.pwPhNone}" autocomplete="off" /></label>
        ${page.hasPassword ? `<label style="display:inline-flex;align-items:center;gap:4px;"><input type="checkbox" id="ed-pw-clear" /> ${t.pwClear}</label>` : ""}
        <label>${t.expLabel}：<input id="ed-exp" type="datetime-local" value="${page.expiresAt ? new Date(page.expiresAt - new Date(page.expiresAt).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ""}" /></label>
      </div>
      <div class="muted" style="margin-bottom:12px; display:flex; align-items:center; gap:12px;">
        <span>${t.coverLabel}：</span>
        <img id="ed-cover-preview" style="width:120px; height:68px; object-fit:cover; border-radius:8px; border:1px solid var(--border); ${page.cover ? "" : "display:none;"}" src="https://hosthtml.online/covers/${page.id}" alt="" />
        <button id="ed-cover-pick" style="padding:5px 11px; font-size:12.5px; border-radius:7px; border:1px solid var(--border); background:transparent; color:var(--text); cursor:pointer;">${t.coverUpload}</button>
        <button id="ed-cover-remove" style="padding:5px 11px; font-size:12.5px; border-radius:7px; border:1px solid var(--border); background:transparent; color:#f85149; cursor:pointer; ${page.cover ? "" : "display:none;"}">${t.coverRemove}</button>
      </div>
    </div>
    <textarea id="ed-content" spellcheck="false">${escapeHtml(page.content || "")}</textarea>`;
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
      await api(`/api/pages/${pageId}`, { method: "PUT", body: JSON.stringify(payload), timeout: 60000 });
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
