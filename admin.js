/* MEFLUE admin: Reports inbox (admins only). Shows who reported what, previews the reported post,
   and lets you delete the post or dismiss the report. Visible only if admins/<your uid> exists in Firestore. */
(function () {
  "use strict";
  const M = window.MEFLUE;
  if (!M || !M.api) return;
  const A = M.api, $ = id => document.getElementById(id);
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
  const cloud = () => (window.cloud && window.cloud.ready ? window.cloud : null);
  const svg = (path, cls) => { const w = document.createElement("span"); w.innerHTML = '<svg class="mi ' + (cls || "") + '" viewBox="0 0 24 24" aria-hidden="true">' + path + "</svg>"; return w.firstChild; };
  const ICON = {
    shield: '<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/>',
    back: '<path d="M15.5 3.5 7 12l8.5 8.5 1.4-1.4L9.8 12l7.1-7.1z"/>',
    refresh: '<path d="M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z"/>',
    chev: '<path d="M8.6 3.6 7.2 5l7 7-7 7 1.4 1.4L17 12z"/>'
  };
  const safeImg = s => (typeof s === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(s) && s.length < 400000) ? s : "";
  const POST_RE = /^POST (\S+) by (\S+) \(@([^)]*)\) - ([\s\S]*)$/;

  const css = el("style");
  css.textContent = `
  #adminPage{position:fixed;inset:0;z-index:1150;background:var(--bg,#0e0a16);color:var(--m-txt,#f3f0fb);overflow-y:auto;overscroll-behavior:contain}
  #adminPage[hidden]{display:none}
  #adminPage .ad-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:6px;padding:calc(env(safe-area-inset-top,0px) + 10px) 8px 10px;
    background:var(--bg,#0e0a16);border-bottom:1px solid var(--m-line,#2a2640);font-weight:800;font-size:1.15rem}
  #adminPage .ad-head .ad-title{flex:1}
  #adminPage .ad-ib{width:42px;height:42px;border:0;background:none;color:inherit;display:grid;place-items:center;cursor:pointer;border-radius:50%}
  #adminPage .ad-ib .mi{width:24px;height:24px}
  #adminPage .ad-list{max-width:700px;margin:0 auto;padding:12px 14px 60px}
  #adminPage .ad-empty{text-align:center;opacity:.7;padding:50px 16px}
  #adminPage .ad-card{background:var(--m-card,#1a1727);border:1px solid var(--m-line,#2a2640);border-radius:18px;padding:14px;margin-bottom:12px}
  #adminPage .ad-top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px}
  #adminPage .ad-tag{font-size:.75rem;font-weight:800;padding:3px 10px;border-radius:999px;background:rgba(168,85,247,.2);color:#c9a6ff}
  #adminPage .ad-time{font-size:.78rem;opacity:.65}
  #adminPage .ad-reason{font-weight:800;font-size:1.05rem;margin-bottom:6px}
  #adminPage .ad-msg{white-space:pre-wrap;word-break:break-word;margin-bottom:8px}
  #adminPage .ad-line{font-size:.88rem;opacity:.85;margin:2px 0}
  #adminPage .ad-line b{opacity:.7;font-weight:600}
  #adminPage .ad-prev{margin:10px 0;padding:10px;border-radius:12px;background:var(--m-in,#221e33);font-size:.92rem;word-break:break-word;white-space:pre-wrap}
  #adminPage .ad-prev img{display:block;width:100%;max-height:260px;object-fit:cover;border-radius:10px;margin-top:8px}
  #adminPage .ad-prev .ad-note{opacity:.7;font-size:.82rem;margin-top:6px}
  #adminPage .ad-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
  #adminPage .ad-acts button{flex:1;min-width:110px;padding:11px 10px;border-radius:12px;border:1px solid var(--m-line,#2a2640);background:var(--m-in,#221e33);color:inherit;font-weight:700;font-size:.92rem;cursor:pointer}
  #adminPage .ad-acts button.danger{background:#e5484d;border-color:#e5484d;color:#fff}
  #adminPage .ad-acts button:disabled{opacity:.45}
  `;
  document.head.append(css);

  const nameOf = (uid, fallback) => {
    const u = (A.users() || {})[uid];
    if (u) return (u.displayName || u.username || fallback || uid) + (u.username ? " (@" + u.username + ")" : "");
    return fallback ? "@" + fallback : uid;
  };
  const line = (k, v) => { const d = el("div", "ad-line"); d.append(el("b", "", k + ": "), document.createTextNode(v)); return d; };

  // ------------------------------------------------------------ the page
  const page = el("section"); page.id = "adminPage"; page.hidden = true;
  const head = el("div", "ad-head");
  const back = el("button", "ad-ib ad-back"); back.type = "button"; back.setAttribute("aria-label", "Back"); back.append(svg(ICON.back));
  const title = el("span", "ad-title", "Reports");
  const refresh = el("button", "ad-ib"); refresh.type = "button"; refresh.setAttribute("aria-label", "Refresh"); refresh.append(svg(ICON.refresh));
  head.append(back, title, refresh);
  const list = el("div", "ad-list");
  page.append(head, list);
  document.body.append(page);

  let count = null, subEl = null;
  function paintCount() {
    title.textContent = count == null ? "Reports" : "Reports (" + count + ")";
    if (subEl) subEl.textContent = count == null ? "Review reported posts and problems" : (count ? count + " waiting for review" : "No reports waiting");
  }
  function closePage() { page.hidden = true; document.body.style.overflow = ""; }
  function openPage() { page.hidden = false; document.body.style.overflow = "hidden"; page.scrollTop = 0; load(); }
  back.addEventListener("click", closePage);
  refresh.addEventListener("click", () => load());
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !page.hidden) closePage(); });

  function card(r) {
    const c = cloud();
    const m = POST_RE.exec(r.message || "");
    const art = el("article", "ad-card");
    const top = el("div", "ad-top");
    top.append(el("span", "ad-tag", m ? "Post report" : "Problem report"), el("span", "ad-time", new Date(r.ts).toLocaleString()));
    art.append(top);
    const acts = el("div", "ad-acts");
    const btn = (txt, fn, cls) => { const b = el("button", cls || "", txt); b.type = "button"; b.onclick = fn; acts.append(b); return b; };
    const gone = () => { art.remove(); if (count) count--; paintCount(); if (!list.querySelector(".ad-card")) list.replaceChildren(el("p", "ad-empty", "No reports. All clear! ✨")); };
    const dismiss = async b => { b.disabled = true; if (await c.adminDeleteReport(r.id)) gone(); else b.disabled = false; };

    if (m) {
      const postId = m[1], authorUid = m[2];
      art.append(el("div", "ad-reason", m[4]), line("Post by", nameOf(authorUid, m[3])), line("Reported by", nameOf(r.uid)));
      const prev = el("div", "ad-prev", "Loading post…"); art.append(prev);
      const del = btn("Delete post", async () => {
        if (!confirm("Delete this post permanently? This cannot be undone.")) return;
        del.disabled = true;
        if (await c.adminDeletePost(postId)) { await c.adminDeleteReport(r.id); gone(); } else del.disabled = false;
      }, "danger");
      del.disabled = true;
      c.adminGetPost(postId).then(p => {
        prev.replaceChildren();
        if (!p) { prev.textContent = "This post was already deleted."; return; }
        prev.append(document.createTextNode(p.content || "(no text)"));
        const im = safeImg(p.image);
        if (im) { const i = el("img"); i.src = im; i.alt = ""; prev.append(i); }
        if (p.video) prev.append(el("div", "ad-note", "🎬 This is a video post."));
        del.disabled = false;
      }).catch(e => { prev.textContent = "Could not load the post: " + ((e && e.code) || (e && e.message) || "error"); });
      btn("View profile", () => { closePage(); A.openUser(authorUid); });
      btn("Dismiss", () => dismiss(acts.lastChild));
    } else {
      art.append(el("div", "ad-msg", r.message || ""), line("From", nameOf(r.uid)));
      const done = btn("Mark as done", () => dismiss(done), "danger");
      btn("View profile", () => { closePage(); A.openUser(r.uid); });
    }
    art.append(acts);
    return art;
  }

  async function load() {
    const c = cloud(); if (!c) return;
    list.replaceChildren(el("p", "ad-empty", "Loading reports…"));
    let rows;
    try { rows = await c.adminReports(); }
    catch (e) { list.replaceChildren(el("p", "ad-empty", "Could not load reports (" + ((e && e.code) || "error") + "). Make sure your Firestore rules are published and your admin document exists.")); return; }
    count = rows.length; paintCount();
    if (!rows.length) { list.replaceChildren(el("p", "ad-empty", "No reports. All clear! ✨")); return; }
    list.replaceChildren(...rows.map(card));
  }

  // ------------------------------------------------------------ Settings entry (admins only)
  const root = $("settingsGroups");
  const grp = el("div", "st-group open"); grp.hidden = true;
  const gh = el("div", "st-gh"); gh.append(svg(ICON.shield, "st-ic"), el("span", "", "Admin"));
  const body = el("div", "st-body");
  const row = el("div", "st-row");
  const rh = el("button", "st-rh"); rh.type = "button";
  const t = el("span", "", "Reports"); subEl = el("span", "st-sub", ""); t.append(subEl);
  const rr = el("span", "st-rr"); rr.append(svg(ICON.chev, "st-ic"));
  rh.append(svg(ICON.shield, "st-ic"), t, rr); rh.onclick = openPage;
  row.append(rh); body.append(row); grp.append(gh, body);
  if (root) root.append(grp);
  paintCount();

  let checked = null;
  function check() {
    const c = cloud(), uid = c ? c.uid() : null;
    if (!uid) { checked = null; grp.hidden = true; return; }
    if (checked === uid) return;
    checked = uid;
    c.isAdmin().then(ok => {
      if (checked !== uid) return;
      grp.hidden = !ok;
      if (ok) c.adminReports().then(r => { count = r.length; paintCount(); }).catch(() => {});
    });
  }
  M.hooks.push(check);
  const rs = M.reset;
  M.reset = function () { checked = null; grp.hidden = true; count = null; closePage(); paintCount(); return rs.apply(M, arguments); };
  check();
})();