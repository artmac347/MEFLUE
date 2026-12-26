/* MEFLUE v3.7: Instagram-style own profile: top bar (+, @username, ☰ menu with Settings), avatar + stats row,
   Edit/Share buttons, and a 3-column post grid (tap a tile to open the post). Log out lives in Settings only. */
(function () {
  "use strict";
  const M = window.MEFLUE;
  if (!M || !M.api) return;
  const A = M.api, $ = id => document.getElementById(id);
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
  const cloud = () => (window.cloud && window.cloud.ready ? window.cloud : null);
  const svg = (path, cls) => { const w = document.createElement("span"); w.innerHTML = '<svg class="mi ' + (cls || "") + '" viewBox="0 0 24 24" aria-hidden="true">' + path + "</svg>"; return w.firstChild; };
  const ICON = {
    plus: '<path d="M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z"/>',
    menu: '<path d="M3 6h18v2.2H3zM3 10.900h18v2.200H3zM3 15.800h18V18H3z"/>',
    settings: '<path fill-rule="evenodd" d="M10.3 2.5h3.4l.5 2.4c.5.2 1 .5 1.5.8l2.3-.8 1.7 2.9-1.8 1.6c.1.5.1 1.1 0 1.6l1.8 1.6-1.7 2.9-2.3-.8c-.5.3-1 .6-1.5.8l-.5 2.4h-3.4l-.5-2.4c-.5-.2-1-.5-1.5-.8l-2.3.8-1.7-2.9 1.8-1.6a5 5 0 0 1 0-1.6L4.3 7.8 6 4.9l2.3.8c.5-.3 1-.6 1.5-.8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/>',
    grid: '<path d="M3 3h5.500v5.500H3zM9.250 3h5.500v5.500h-5.500zM15.500 3H21v5.500h-5.500zM3 9.250h5.500v5.500H3zM9.250 9.250h5.500v5.500h-5.500zM15.500 9.250H21v5.500h-5.500zM3 15.500h5.500V21H3zM9.250 15.500h5.500V21h-5.500zM15.500 15.500H21V21h-5.500z"/>',
    reels: '<path fill-rule="evenodd" d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm0 2a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm3.200 3.300 5.200 3.100c.4.3.4.9 0 1.200l-5.200 3.100c-.5.3-1.200-.1-1.200-.6V8.900c0-.5.7-.9 1.200-.6z"/>',
    play: '<path d="M8 5.500v13a1 1 0 0 0 1.500.9l11-6.500a1 1 0 0 0 0-1.800l-11-6.500A1 1 0 0 0 8 5.500z"/>',
    heart: '<path d="M12 21s-8-5.200-8-11a4.600 4.600 0 0 1 8-3 4.600 4.600 0 0 1 8 3c0 5.800-8 11-8 11z"/>',
    back: '<path d="M15.500 3.500 7 12l8.500 8.500 1.400-1.400L9.800 12l7.100-7.100z"/>'
  };
  const safeVideo = s => (typeof s === "string" && s.length < 300 && /^https:\/\/res\.cloudinary\.com\/[A-Za-z0-9_-]+\/video\/upload\/[A-Za-z0-9_\/.,%-]+\.mp4$/.test(s)) ? s : "";
  const safePhoto = s => (typeof s === "string" && /^data:image\/(jpeg|png|webp|gif);base64,/.test(s) && s.length < 400000) ? s : "";
  const isMine = p => (cloud() && p.uid) ? p.uid === cloud().uid() : p.username === A.me().name;

  const css = el("style");
  css.textContent = `
  .profile-btns[hidden],#logoutBtn{display:none !important}
  #profilePage .profile-cover,#profilePage .profile-heading,#profilePage .profile-posts-heading{display:none !important}
  #profilePage .profile-main{padding:0 16px}
  .pf-bar{display:flex;align-items:center;gap:6px;padding:10px 0 4px}
  .pf-bar .pf-title{flex:1;font-weight:800;font-size:1.25rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .pf-bar button{width:42px;height:42px;border:0;background:none;color:var(--text,#fff);display:grid;place-items:center;cursor:pointer;border-radius:50%}
  .pf-bar button .mi{width:26px;height:26px}
  .pf-top{display:flex;align-items:center;gap:20px;padding:10px 0 6px}
  .pf-top #profileAvatar{flex:none;width:88px;height:88px;margin:0}
  .pf-top .profile-stats{flex:1;background:none !important;border:0 !important;padding:0 !important;margin:0 !important;box-shadow:none !important;justify-content:space-around;gap:4px}
  .pf-top .stat-item{align-items:center;gap:2px}
  .pf-top .stat-item strong{color:var(--text,#fff) !important;font-size:1.15rem}
  .pf-top .stat-item span{font-size:.82rem !important;color:var(--text,#fff);opacity:.85}
  #profilePage .profile-info{margin-top:6px}
  .pf-btns{display:flex;gap:8px;margin:14px 0 6px}
  .pf-btns button{flex:1;height:42px;margin:0 !important;padding:0 !important;box-sizing:border-box;align-self:stretch;border-radius:12px;border:0;background:rgba(255,255,255,.1);color:var(--text,#fff);font-weight:700;font-size:.95rem;cursor:pointer}
  [data-theme="light"] .pf-btns button{background:rgba(0,0,0,.07)}
  .pf-tabs{display:flex;margin:10px -16px 0;border-bottom:1px solid rgba(255,255,255,.12)}
  .pf-tabs button{flex:1;padding:12px 0 10px;border:0;background:none;color:var(--muted,#9a8fb0);display:grid;place-items:center;border-bottom:2px solid transparent;cursor:pointer}
  .pf-tabs button.on{color:var(--text,#fff);border-bottom-color:var(--text,#fff)}
  .pf-tabs .mi{width:25px;height:25px}
  .pf-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2px;margin:0 -16px}
  .pf-tile{position:relative;aspect-ratio:3/4;background:#1a1426;overflow:hidden;cursor:pointer;border:0;padding:0;color:#fff;text-align:left}
  .pf-tile .pf-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .pf-tile .pf-txt{position:absolute;inset:0;padding:10px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:.82rem;line-height:1.3;
    background:linear-gradient(145deg,#4c2a7a,#2a1747);word-break:break-word;overflow:hidden}
  .pf-tile .pf-vid{position:absolute;inset:0;background:linear-gradient(145deg,#15101f,#2b1d44)}
  .pf-tile .pf-badge{position:absolute;top:7px;right:7px;width:22px;height:22px;color:#fff;filter:drop-shadow(0 1px 3px rgba(0,0,0,.7))}
  .pf-tile .pf-likes{position:absolute;left:7px;bottom:6px;display:flex;align-items:center;gap:4px;font-weight:700;font-size:.85rem;text-shadow:0 1px 4px rgba(0,0,0,.8)}
  .pf-tile .pf-likes .mi{width:16px;height:16px}
  .pf-tile::after{content:"";position:absolute;inset:auto 0 0 0;height:38%;background:linear-gradient(transparent,rgba(0,0,0,.5));pointer-events:none}
  .pf-empty{grid-column:1/-1;text-align:center;padding:48px 20px;opacity:.7}
  #userPage .profile-posts-heading{display:none !important}
  #userPage .pf-grid{margin:12px -19px 0}
  #pfViewer{position:fixed;inset:0;z-index:1200;background:var(--bg,#0e0a16);overflow-y:auto;overscroll-behavior:contain}
  #pfViewer[hidden]{display:none}
  #pfViewer .pfv-head{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:6px;padding:10px 8px;background:var(--bg,#0e0a16);border-bottom:1px solid rgba(255,255,255,.1);font-weight:800;font-size:1.1rem}
  #pfViewer .pfv-back{width:42px;height:42px;border:0;background:none;color:var(--text,#fff);display:grid;place-items:center;cursor:pointer}
  #pfViewer .pfv-back .mi{width:24px;height:24px}
  #pfViewer .pfv-list{padding:12px 14px 40px;max-width:700px;margin:0 auto}
  #pfViewer .pfv-list .post-card{margin-bottom:14px}
  `;
  document.head.append(css);

  const page = $("profilePage"), main = page && page.querySelector(".profile-main");
  if (!page || !main) return;

  // ---- top bar
  const bar = el("div", "pf-bar");
  const plus = el("button"); plus.type = "button"; plus.setAttribute("aria-label", "Create"); plus.append(svg(ICON.plus));
  plus.addEventListener("click", () => A.openSheet("composeSheet"));
  const title = el("div", "pf-title");
  const menuBtn = el("button"); menuBtn.type = "button"; menuBtn.setAttribute("aria-label", "Menu"); menuBtn.setAttribute("aria-haspopup", "true"); menuBtn.append(svg(ICON.menu));
  bar.append(plus, title, menuBtn);

  // ---- avatar + stats on one row (IG layout), buttons below the bio
  const av = $("profileAvatar"), stats = main.querySelector(".profile-stats"), info = main.querySelector(".profile-info"), btns = main.querySelector(".profile-btns");
  const top = el("div", "pf-top"); top.append(av, stats);
  main.prepend(top); main.prepend(bar);
  const pfBtns = el("div", "pf-btns");
  const edit = $("editProfileBtn"); if (edit) pfBtns.append(edit);
  const shareBtn = el("button", "", "Share profile"); shareBtn.type = "button";
  shareBtn.addEventListener("click", () => {
    const url = location.origin + location.pathname;
    if (navigator.share) navigator.share({ title: "MEFLUE", text: "Find me on MEFLUE", url }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => alert("Link copied!")).catch(() => {});
  });
  pfBtns.append(shareBtn);
  info.after(pfBtns);
  if (btns) btns.hidden = true; // keep it in the DOM: Settings > Log out clicks #logoutBtn inside it

  // ---- ☰ menu (Settings)
  const menu = el("div"); menu.id = "moreMenu"; menu.hidden = true; menu.setAttribute("role", "menu");
  const mi = el("button"); mi.type = "button"; mi.setAttribute("role", "menuitem");
  mi.append(svg(ICON.settings), document.createTextNode("Settings"));
  mi.addEventListener("click", () => { closeMenu(); $("settingsBtn").click(); });
  menu.append(mi); document.body.append(menu);
  function closeMenu() { menu.hidden = true; }
  menuBtn.addEventListener("click", e => {
    e.stopPropagation();
    if (!menu.hidden) { closeMenu(); return; }
    const r = menuBtn.getBoundingClientRect();
    menu.hidden = false; menu.style.top = (r.bottom + 6) + "px"; menu.style.right = Math.max(8, window.innerWidth - r.right) + "px";
  });
  document.addEventListener("click", e => { if (!menu.hidden && !menu.contains(e.target)) closeMenu(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
  window.addEventListener("resize", closeMenu);

  // ---- tabs + grid (replace the old text list inside #myPostsContainer)
  let tab = "all", sig = "";
  const tabs = el("div", "pf-tabs");
  const tAll = el("button", "on"); tAll.type = "button"; tAll.setAttribute("aria-label", "All posts"); tAll.append(svg(ICON.grid));
  const tVid = el("button"); tVid.type = "button"; tVid.setAttribute("aria-label", "Videos"); tVid.append(svg(ICON.reels));
  tabs.append(tAll, tVid);
  const cont = $("myPostsContainer");
  cont.before(tabs);
  const setTab = t => { tab = t; tAll.classList.toggle("on", t === "all"); tVid.classList.toggle("on", t === "video"); sig = ""; render(); };
  tAll.addEventListener("click", () => setTab("all")); tVid.addEventListener("click", () => setTab("video"));

  const myPosts = () => {
    let l = A.posts().filter(isMine).sort((a, b) => (b.id || 0) - (a.id || 0));
    if (tab === "video") l = l.filter(p => safeVideo(p.video));
    return l;
  };

  // ---- post viewer (opens at the tapped post, scroll to see the rest)
  const viewer = el("div"); viewer.id = "pfViewer"; viewer.hidden = true;
  document.body.append(viewer);
  let vList = [], vStart = null;
  function fillViewer(keepScroll) {
    const sc = viewer.scrollTop;
    viewer.replaceChildren();
    const head = el("div", "pfv-head");
    const back = el("button", "pfv-back"); back.type = "button"; back.setAttribute("aria-label", "Back"); back.append(svg(ICON.back));
    back.addEventListener("click", closeViewer);
    head.append(back, el("span", "", "Posts"));
    const list = el("div", "pfv-list");
    vList.forEach(p => { const live = A.posts().find(x => x.id === p.id) || p; const c = A.buildPost(live); c.dataset.pid = live.id; list.append(c); });
    viewer.append(head, list);
    if (keepScroll) viewer.scrollTop = sc;
    else { const t = list.querySelector('[data-pid="' + vStart + '"]'); if (t) viewer.scrollTop = t.offsetTop - 60; }
  }
  function openViewer(id, list) {
    vList = list || myPosts(); vStart = id; viewer.hidden = false; document.body.style.overflow = "hidden"; fillViewer(false);
  }
  function closeViewer() {
    viewer.hidden = true; viewer.replaceChildren(); document.body.style.overflow = "";
    viewer.querySelectorAll("video").forEach(v => v.pause());
  }

  function tile(p, list) {
    const t = el("button", "pf-tile"); t.type = "button"; t.setAttribute("aria-label", "Open post");
    const vid = safeVideo(p.video), img = safePhoto(p.image);
    if (img) { const i = el("img", "pf-img"); i.src = img; i.alt = ""; i.loading = "lazy"; t.append(i); }
    else if (vid) t.append(el("div", "pf-vid"));
    else t.append(el("div", "pf-txt", (p.content || "").slice(0, 90)));
    if (vid) { const b = svg(ICON.play, "pf-badge"); t.append(b); }
    const lk = el("div", "pf-likes"); lk.append(svg(ICON.heart), document.createTextNode(String(p.likes || 0))); t.append(lk);
    t.addEventListener("click", () => openViewer(p.id, list));
    return t;
  }

  function render() {
    if (page.hidden) { if (!viewer.hidden) closeViewer(); closeMenu(); return; }
    const h = $("profileHandle"); title.textContent = h ? h.textContent.replace(/^@/, "") : "";
    const l = myPosts();
    const next = tab + ":" + l.map(p => p.id + "/" + (p.likes || 0) + "/" + (p.image ? 1 : 0) + (p.video ? 1 : 0)).join(",");
    if (next !== sig) {
      sig = next; cont.replaceChildren();
      const g = el("div", "pf-grid");
      if (!l.length) g.append(el("div", "pf-empty", tab === "video" ? "No videos yet." : "You haven't shared anything yet. Tap + to start! 💜"));
      else l.forEach(p => g.append(tile(p)));
      cont.append(g);
    }
    if (!viewer.hidden) {
      const vs = vList.map(p => p.id + "/" + (A.posts().find(x => x.id === p.id) || {}).likes + "/" + ((A.posts().find(x => x.id === p.id) || {}).comments || []).length).join(",");
      if (vs !== fillViewer.sig) { fillViewer.sig = vs; fillViewer(true); }
    } else fillViewer.sig = "";
  }
  // other people's profiles: same grid inside the user page
  function enhanceUser() {
    const pg = $("userPage"); if (!pg || pg.hidden) return;
    const box = pg.querySelector(".my-posts-container");
    if (!box || box.querySelector(".pf-grid")) return;
    const uid = A.openUid && A.openUid(); if (!uid) return;
    const l = A.posts().filter(p => p.uid === uid).sort((a, b) => (b.id || 0) - (a.id || 0));
    const g = el("div", "pf-grid");
    if (!l.length) g.append(el("div", "pf-empty", "No posts yet."));
    else l.forEach(p => g.append(tile(p, l)));
    box.replaceChildren(g);
  }
  new MutationObserver(enhanceUser).observe(document.body, { childList: true, subtree: true });
  M.hooks.push(enhanceUser);

  // script.js's own renderProfile rewrites #myPostsContainer on every call, so re-render after the hooks
  M.hooks.push(() => { sig = ""; render(); });
  render();
})();
