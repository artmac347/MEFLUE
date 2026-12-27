/* MEFLUE v3.6: header cleanup (search icon + "⋯" menu that holds Settings) and a Reels tab (video posts only, swipe up/down). */
(function () {
  "use strict";
  const M = window.MEFLUE;
  if (!M || !M.api) return;
  const A = M.api, $ = id => document.getElementById(id);
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
  const cloud = () => (window.cloud && window.cloud.ready ? window.cloud : null);
  const svg = (path, cls) => { const w = document.createElement("span"); w.innerHTML = '<svg class="mi ' + (cls || "") + '" viewBox="0 0 24 24" aria-hidden="true">' + path + "</svg>"; return w.firstChild; };
  const ICON = {
    search: '<path fill-rule="evenodd" d="M10.5 3a7.5 7.5 0 0 1 5.9 12.1l4.3 4.3a1.1 1.1 0 0 1-1.6 1.6l-4.3-4.3A7.5 7.5 0 1 1 10.5 3zm0 2.2a5.3 5.3 0 1 0 0 10.6 5.3 5.3 0 0 0 0-10.6z"/>',
    more: '<circle cx="5" cy="12" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="19" cy="12" r="2.1"/>',
    settings: '<path fill-rule="evenodd" d="M10.3 2.5h3.4l.5 2.4c.5.2 1 .5 1.5.8l2.3-.8 1.7 2.9-1.8 1.6c.1.5.1 1.1 0 1.6l1.8 1.6-1.7 2.9-2.3-.8c-.5.3-1 .6-1.5.8l-.5 2.4h-3.4l-.5-2.4c-.5-.2-1-.5-1.5-.8l-2.3.8-1.7-2.9 1.8-1.6a5 5 0 0 1 0-1.6L4.3 7.8 6 4.9l2.3.8c.5-.3 1-.6 1.5-.8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/>',
    // own reels-style icon: rounded square outline with a play triangle
    reels: '<path fill-rule="evenodd" d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm0 2a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm3.2 3.3 5.2 3.1c.4.3.4.9 0 1.2l-5.2 3.1c-.5.3-1.2-.1-1.2-.6V8.9c0-.5.7-.9 1.2-.6z"/>',
    heart: '<path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z"/>',
    heartO: '<path d="M12 20s-7.5-4.8-7.5-10.3A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.5C19.5 15.200 12 20 12 20z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    vol: '<path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15 8.5a5 5 0 0 1 0 7M17.600 6a8.500 8.500 0 0 1 0 12" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    mute: '<path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.500 9.500l5 5m0-5-5 5" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    comment: '<path d="M12 3.500c-5 0-9 3.300-9 7.500 0 2.300 1.200 4.300 3.100 5.700L5.500 21l4.200-2.300c.7.200 1.500.3 2.300.3 5 0 9-3.300 9-7.500S17 3.500 12 3.500z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    share: '<path d="M21 3 3 10.500l6.500 2.500L12 19.500zM9.500 13 21 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>',
    play: '<path d="M8 5.500v13a1 1 0 0 0 1.500.9l11-6.500a1 1 0 0 0 0-1.800l-11-6.500A1 1 0 0 0 8 5.500z"/>'
  };

  // ---------------------------------------------------------------- styles
  const css = el("style");
  css.textContent = `
  #settingsBtn{display:none !important}
  .topbar .top-actions{gap:6px !important}
  .topbar .icon-btn{width:38px;height:38px;min-width:38px;padding:0;display:inline-grid;place-items:center}
  #moreMenu{position:fixed;z-index:90;min-width:190px;background:var(--m-card,#1c1728);border:1px solid var(--m-line,rgba(255,255,255,.12));
    border-radius:16px;padding:6px;box-shadow:0 14px 34px rgba(0,0,0,.45)}
  #moreMenu[hidden]{display:none}
  #moreMenu button{display:flex;align-items:center;gap:12px;width:100%;padding:12px 14px;border:0;background:none;color:var(--m-txt,#fff);
    font-size:.98rem;border-radius:12px;cursor:pointer;text-align:left}
  #moreMenu button:active,#moreMenu button:hover{background:rgba(168,85,247,.16)}
  #moreMenu .mi{width:20px;height:20px}
  @media (min-width:1000px){ #searchBtn{display:none !important} }

  @media (max-width:999px){
    body.in-reels .topbar,body.in-reels .verify-banner{display:none !important}
    body.in-reels .bottom-nav{left:0 !important;right:0 !important;width:100% !important;max-width:none !important;transform:none !important;margin:0 !important;
      border-radius:0 !important;background:#000 !important;border:0 !important;border-top:1px solid rgba(255,255,255,.14) !important;box-shadow:none !important;bottom:0 !important}
    body.in-reels .bottom-nav .nav-item.active:not(.create-nav){background:none !important}
    #reelsPage{position:fixed !important;left:0;right:0;top:0;bottom:var(--navH,64px);z-index:15}
    #reelsPage .reels-scroll{height:100% !important}
  }
  #reelsPage{padding:0 !important;background:#000}
  #reelsPage .reels-scroll{height:calc(100dvh - var(--topH,64px));overflow-y:scroll;scroll-snap-type:y mandatory;overscroll-behavior:contain;scrollbar-width:none;background:#000}
  #reelsPage .reels-scroll::-webkit-scrollbar{display:none}
  .reel{position:relative;height:100%;scroll-snap-align:start;scroll-snap-stop:always;background:#000;overflow:hidden}
  .reel video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}
  .reel .r-shade{position:absolute;left:0;right:0;bottom:0;height:42%;background:linear-gradient(transparent,rgba(0,0,0,.72));pointer-events:none}
  .r-top{position:absolute;z-index:5;left:0;right:0;top:0;display:flex;align-items:center;justify-content:space-between;
    padding:calc(env(safe-area-inset-top) + 12px) 14px 10px;color:#fff;background:linear-gradient(rgba(0,0,0,.55),transparent);pointer-events:none}
  .r-top>*{pointer-events:auto}
  .r-top .r-ic{width:42px;height:42px;border:0;background:none;color:#fff;display:grid;place-items:center;cursor:pointer}
  .r-top .r-ic .mi{width:28px;height:28px}
  .r-tabs{display:flex;gap:26px;font-weight:800;font-size:1.12rem}
  .r-tabs button{border:0;background:none;color:rgba(255,255,255,.6);font:inherit;padding:6px 2px;cursor:pointer;text-shadow:0 1px 6px rgba(0,0,0,.6)}
  .r-tabs button.on{color:#fff}
  .reel .r-info{position:absolute;left:14px;right:76px;bottom:20px;color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.7)}
  .reel .r-user{display:flex;align-items:center;gap:10px;font-weight:700}
  .reel .r-user .avatar{width:42px;height:42px;flex:none;cursor:pointer}
  .reel .r-user .r-name{cursor:pointer;max-width:42vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .reel .r-follow{border:1.5px solid #fff;background:none;color:#fff;border-radius:10px;padding:5px 14px;font-weight:700;font-size:.9rem;cursor:pointer}
  .reel .r-follow.on{border-color:rgba(255,255,255,.45);color:rgba(255,255,255,.8)}
  .reel .r-cap{margin-top:10px;font-size:.95rem;line-height:1.35;word-break:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .reel .r-cap.open{display:block;max-height:34vh;overflow:auto}
  .reel .r-more{border:0;background:none;color:rgba(255,255,255,.75);padding:4px 0 0;font-size:.92rem;cursor:pointer}
  .reel .r-side{position:absolute;right:6px;bottom:18px;display:flex;flex-direction:column;gap:6px;align-items:center}
  .reel .r-btn{width:54px;border:0;background:none;color:#fff;padding:8px 0;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;
    font-size:.8rem;font-weight:700;text-shadow:0 1px 6px rgba(0,0,0,.7)}
  .reel .r-btn .mi{width:30px;height:30px;filter:drop-shadow(0 1px 4px rgba(0,0,0,.6))}
  .reel .r-btn.on{color:#ff3b6b}
  .reel .r-play{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;opacity:0;transition:opacity .15s}
  .reel .r-play .mi{width:76px;height:76px;color:#fff;filter:drop-shadow(0 2px 10px rgba(0,0,0,.6))}
  .reel.paused .r-play{opacity:.9}
  .reel .r-spin{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;border:4px solid rgba(255,255,255,.25);border-top-color:#fff;animation:rSpin .8s linear infinite;opacity:0;pointer-events:none;transition:opacity .2s}
  .reel.buffering .r-spin{opacity:1}
  @keyframes rSpin{to{transform:rotate(360deg)}}
  .reel .r-prog{position:absolute;left:0;bottom:0;height:3px;width:0;background:#fff;pointer-events:none}
  .reel .r-prog-bg{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(255,255,255,.25);pointer-events:none}
  .reels-empty{height:100%;display:grid;place-items:center;text-align:center;color:#cbbfe0;padding:30px;line-height:1.5;white-space:pre-line}
  #reelCmt{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;justify-content:flex-end}
  #reelCmt[hidden]{display:none}
  #reelCmt .rc-bd{position:absolute;inset:0;background:rgba(0,0,0,.5)}
  #reelCmt .rc-box{position:relative;background:var(--m-card,#1c1728);color:var(--m-txt,#fff);border-radius:22px 22px 0 0;max-height:68%;min-height:42%;display:flex;flex-direction:column;padding:14px 16px calc(12px + env(safe-area-inset-bottom))}
  #reelCmt .rc-head{display:flex;justify-content:space-between;align-items:center;font-weight:800;margin-bottom:8px}
  #reelCmt .rc-head button{border:0;background:none;color:inherit;font-size:1.2rem;cursor:pointer}
  #reelCmt .rc-list{flex:1;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:4px 0 10px}
  #reelCmt .rc-item strong{display:block;font-size:.85rem;opacity:.8}
  #reelCmt .rc-none{opacity:.6;text-align:center;padding:24px 0}
  #reelCmt form{display:flex;gap:8px}
  #reelCmt input{flex:1;padding:11px 14px;border-radius:999px;border:1px solid var(--m-line,rgba(255,255,255,.15));background:var(--m-in,#120e1c);color:inherit;font-size:1rem}
  #reelCmt form button{border:0;border-radius:999px;padding:0 18px;background:#a855f7;color:#fff;font-weight:700}
  @media (min-width:1000px){ #reelsPage .reels-scroll{max-width:480px;margin:0 auto} #reelsPage{position:relative} }
  `;
  document.head.append(css);

  // ---------------------------------------------------------------- header: search icon + "⋯" menu (Settings lives there now)
  const notifBtn = $("notificationBtn");
  const searchBtn = el("button", "icon-btn"); searchBtn.id = "searchBtn"; searchBtn.type = "button"; searchBtn.setAttribute("aria-label", "Search");
  searchBtn.append(svg(ICON.search));
  notifBtn.before(searchBtn);
  searchBtn.addEventListener("click", () => {
    A.showPage("explore");
    const ex = $("exploreSearch"); if (ex) setTimeout(() => ex.focus(), 60);
  });

  // ---------------------------------------------------------------- bottom nav: Explore slot becomes Reels
  const navItem = document.querySelector('.bottom-nav .nav-item[data-page="explore"]');
  if (navItem) {
    navItem.dataset.page = "reels";
    navItem.setAttribute("aria-label", "Reels");
    const sp = navItem.querySelector("span"), sm = navItem.querySelector("small");
    if (sp) sp.replaceChildren(svg(ICON.reels));
    if (sm) sm.textContent = "Reels";
  }
  // desktop sidebar: add Reels under Explore
  const side = $("dSide");
  if (side) {
    const items = [...side.querySelectorAll(".ds-item")];
    const exp = items.find(b => /Explore/.test(b.textContent));
    if (exp) {
      const b = el("button", "ds-item"); b.type = "button";
      const ic = el("span", "ds-ic"); ic.append(svg(ICON.reels));
      b.append(ic, el("span", "", "Reels"));
      b.onclick = () => A.showPage("reels");
      exp.after(b);
    }
  }

  // ---------------------------------------------------------------- Reels page
  const page = el("section", "page-pad"); page.id = "reelsPage"; page.hidden = true;
  const scroller = el("div", "reels-scroll");
  const cmt = el("div"); cmt.id = "reelCmt"; cmt.hidden = true;
  page.append(scroller, cmt);
  $("explorePage").after(page);
  M.pages.reels = "reelsPage";

  const safeVideo = s => (typeof s === "string" && s.length < 300 && /^https:\/\/res\.cloudinary\.com\/[A-Za-z0-9_-]+\/video\/upload\/[A-Za-z0-9_\/.,%-]+\.mp4$/.test(s)) ? s : "";
  const safePhoto = s => (typeof s === "string" && /^data:image\/(jpeg|png|webp|gif);base64,/.test(s) && s.length < 400000) ? s : "";
  let muted = true, sig = "", wasVisible = false, tab = "all", cmtId = null;
  const cards = new Map(); // post id -> { post, root, likeBtn, follow }
  const isMine = p => (cloud() && p.uid) ? p.uid === cloud().uid() : p.username === A.me().name;
  const folKey = p => (cloud() && p.uid) ? p.uid : p.username;
  const isFol = p => A.following().includes(folKey(p));
  const nameOf = (uid, un) => { const u = A.users()[uid] || {}; return u.displayName || u.username || un || "User"; };

  // top overlay: + (create), Reels | Following, search
  const top = el("div", "r-top");
  const plus = el("button", "r-ic"); plus.type = "button"; plus.setAttribute("aria-label", "Create"); plus.append(svg('<path d="M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z"/>'));
  plus.addEventListener("click", () => A.openSheet("composeSheet"));
  const tabs = el("div", "r-tabs");
  const tAll = el("button", "on", "Reels"), tFol = el("button", "", "Following");
  tAll.type = tFol.type = "button";
  const setTab = t => { tab = t; tAll.classList.toggle("on", t === "all"); tFol.classList.toggle("on", t === "following"); render(); scroller.scrollTop = 0; };
  tAll.addEventListener("click", () => setTab("all")); tFol.addEventListener("click", () => setTab("following"));
  tabs.append(tAll, tFol);
  const srch = el("button", "r-ic"); srch.type = "button"; srch.setAttribute("aria-label", "Search"); srch.append(svg(ICON.search));
  srch.addEventListener("click", () => searchBtn.click());
  top.append(plus, tabs, srch);
  page.append(top);

  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      const v = en.target.querySelector("video");
      if (!v) return;
      if (en.isIntersecting && en.intersectionRatio >= 0.65 && !page.hidden) {
        document.querySelectorAll("#reelsPage video").forEach(o => { if (o !== v) o.pause(); });
        v.muted = muted; v.preload = "auto";
        const p = v.play(); if (p && p.catch) p.catch(() => {});
        en.target.classList.remove("paused");
      } else { v.pause(); }
    });
  }, { root: scroller, threshold: [0, 0.65, 1] });

  function likeState(post) { return !!(post.myReact || post.liked); }
  function paintLike(c) {
    const on = likeState(c.post);
    c.likeBtn.classList.toggle("on", on);
    c.likeBtn.replaceChildren(svg(on ? ICON.heart : ICON.heartO), document.createTextNode(String(c.post.likes || 0)));
    c.cmtBtn.replaceChildren(svg(ICON.comment), document.createTextNode(String((c.post.comments || []).length)));
    if (c.follow) { const f = isFol(c.post); c.follow.classList.toggle("on", f); c.follow.textContent = f ? "Following" : "Follow"; }
  }

  function share(post) {
    const url = location.origin + location.pathname;
    const data = { title: "MEFLUE", text: post.content || "Watch this on MEFLUE", url };
    if (navigator.share) navigator.share(data).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => alert("Link copied!")).catch(() => {});
  }

  function fillCmt() {
    const c = cards.get(cmtId); if (!c) { cmt.hidden = true; return; }
    const list = cmt.querySelector(".rc-list"); list.replaceChildren();
    const arr = c.post.comments || [];
    if (!arr.length) list.append(el("div", "rc-none", "No comments yet. Be the first!"));
    arr.forEach(x => { const it = el("div", "rc-item"); it.append(el("strong", "", nameOf(x.uid, x.username)), document.createTextNode(x.text)); list.append(it); });
    list.scrollTop = list.scrollHeight;
  }
  function openCmt(id) {
    cmtId = id; cmt.hidden = false; cmt.replaceChildren();
    const bd = el("div", "rc-bd"); bd.addEventListener("click", () => { cmt.hidden = true; cmtId = null; });
    const box = el("div", "rc-box");
    const head = el("div", "rc-head"); head.append(el("span", "", "Comments"));
    const x = el("button", "", "✕"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.addEventListener("click", () => { cmt.hidden = true; cmtId = null; });
    head.append(x);
    const list = el("div", "rc-list");
    const form = el("form"); const inp = el("input"); inp.type = "text"; inp.placeholder = "Add a comment..."; inp.maxLength = 200; inp.required = true;
    const send = el("button", "", "Send"); send.type = "submit"; form.append(inp, send);
    form.addEventListener("submit", e => {
      e.preventDefault(); const t = inp.value.trim(); if (!t) return;
      const c = cards.get(cmtId); if (!c) return;
      if (cloud()) { cloud().comment(c.post, t); inp.value = ""; } else alert("Please log in to comment.");
    });
    box.append(head, list, form); cmt.append(bd, box); fillCmt();
  }

  function build(post) {
    const url = safeVideo(post.video);
    const r = el("article", "reel");
    const v = el("video"); v.src = url; v.loop = true; v.playsInline = true; v.muted = true; v.preload = "metadata";
    v.setAttribute("playsinline", ""); v.setAttribute("aria-label", "Reel video");
    const poster = safePhoto(post.image); if (poster) v.poster = poster;
    const playIc = el("div", "r-play"); playIc.append(svg(ICON.play));
    const prog = el("div", "r-prog"), progBg = el("div", "r-prog-bg");
    v.addEventListener("timeupdate", () => { if (v.duration) prog.style.width = (v.currentTime / v.duration * 100) + "%"; });
    const spin = el("div", "r-spin");
    let bt = 0;
    const bufOn = () => { clearTimeout(bt); bt = setTimeout(() => r.classList.add("buffering"), 350); };
    const bufOff = () => { clearTimeout(bt); r.classList.remove("buffering"); };
    ["waiting", "stalled", "seeking"].forEach(ev => v.addEventListener(ev, bufOn));
    ["playing", "canplay", "pause", "ended", "error"].forEach(ev => v.addEventListener(ev, bufOff));
    r.append(v, el("div", "r-shade"), playIc, spin, progBg, prog);
    r.addEventListener("click", e => {
      if (e.target.closest(".r-btn,.r-user,.r-follow,.r-more,.r-cap")) return;
      if (v.paused) { v.play().catch(() => {}); r.classList.remove("paused"); } else { v.pause(); r.classList.add("paused"); }
    });

    const info = el("div", "r-info");
    const user = el("div", "r-user");
    const av = el("div", "avatar"); A.paint(av, post.username, post.uid);
    const nm = el("span", "r-name", nameOf(post.uid, post.username));
    [av, nm].forEach(x => x.addEventListener("click", () => A.openUser(post.uid)));
    user.append(av, nm);
    const entry = { post, root: r };
    if (!isMine(post)) {
      const f = el("button", "r-follow", "Follow"); f.type = "button";
      f.addEventListener("click", () => A.toggleFollow(entry.post.username, entry.post.uid));
      user.append(f); entry.follow = f;
    }
    info.append(user);
    if (post.content) {
      const cap = el("div", "r-cap", post.content); info.append(cap);
      if (post.content.length > 70) {
        const more = el("button", "r-more", "See more"); more.type = "button";
        more.addEventListener("click", () => { const o = cap.classList.toggle("open"); more.textContent = o ? "See less" : "See more"; });
        info.append(more);
      }
    }
    r.append(info);

    const side = el("div", "r-side");
    const likeBtn = el("button", "r-btn"); likeBtn.type = "button"; likeBtn.setAttribute("aria-label", "Like");
    likeBtn.addEventListener("click", () => { const c = cloud(); if (c) c.react(entry.post, entry.post.myReact || "❤️"); });
    const cmtBtn = el("button", "r-btn"); cmtBtn.type = "button"; cmtBtn.setAttribute("aria-label", "Comments");
    cmtBtn.addEventListener("click", () => openCmt(entry.post.id));
    const shareBtn = el("button", "r-btn"); shareBtn.type = "button"; shareBtn.setAttribute("aria-label", "Share"); shareBtn.append(svg(ICON.share));
    shareBtn.addEventListener("click", () => share(entry.post));
    const mute = el("button", "r-btn snd"); mute.type = "button"; mute.setAttribute("aria-label", "Sound"); mute.append(svg(muted ? ICON.mute : ICON.vol));
    mute.addEventListener("click", () => {
      muted = !muted;
      document.querySelectorAll("#reelsPage video").forEach(x => { x.muted = muted; });
      document.querySelectorAll("#reelsPage .r-btn.snd").forEach(b => b.replaceChildren(svg(muted ? ICON.mute : ICON.vol)));
    });
    side.append(likeBtn, cmtBtn, shareBtn, mute);
    if (!isMine(post) && post.uid && M.safety) side.append(M.safety.menuButton(post, "r-btn r-more-menu"));
    r.append(side);
    entry.likeBtn = likeBtn; entry.cmtBtn = cmtBtn;
    paintLike(entry);
    cards.set(post.id, entry);
    io.observe(r);
    return r;
  }

  function videoPosts() {
    let l = A.posts().filter(p => safeVideo(p.video));
    if (tab === "following") l = l.filter(p => !isMine(p) && isFol(p));
    return l.sort((a, b) => (b.id || 0) - (a.id || 0));
  }

  function render() {
    const visible = !page.hidden;
    document.body.classList.toggle("in-reels", visible);
    if (!visible) {
      document.querySelectorAll("#reelsPage video").forEach(v => v.pause());
      cmt.hidden = true; cmtId = null;
      wasVisible = false;
      return;
    }
    const nav = document.querySelector(".bottom-nav");
    if (nav) page.style.setProperty("--navH", nav.offsetHeight + "px");
    const list = videoPosts();
    const next = tab + ":" + list.map(p => p.id).join(",");
    if (next !== sig) {
      sig = next;
      cards.forEach(c => io.unobserve(c.root)); cards.clear();
      scroller.replaceChildren();
      if (!list.length) {
        const wrap = el("div", "reel");
        wrap.append(el("div", "reels-empty", tab === "following" ? "No videos from people you follow yet." : "No videos yet.\nShare a video with the + button and it will show up here."));
        scroller.append(wrap);
      } else list.forEach(p => scroller.append(build(p)));
    } else {
      // same videos: refresh counts/state only, keep playback and scroll position
      list.forEach(p => { const c = cards.get(p.id); if (c) { c.post = p; paintLike(c); } });
      if (cmtId != null && !cmt.hidden) fillCmt();
    }
    if (!wasVisible) scroller.scrollTop = 0;
    wasVisible = true;
  }
  M.hooks.push(render);
  render();
})();
