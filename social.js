/* MEFLUE v3: desktop layout + search, Stories (24h), Friend requests.
   Loads after features.js. Uses window.MEFLUE (hooks + api) and window.cloud. */
(function () {
  "use strict";
  const M = window.MEFLUE;
  if (!M || !M.api) { console.warn("MEFLUE social: features.js not ready"); return; }
  const A = M.api;
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const cloud = () => (window.cloud && window.cloud.ready ? window.cloud : null);
  const me = () => (cloud() ? cloud().uid() : null);
  const safeImg = s => (typeof s === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(s)) ? s : "";
  const DAY = 86400000;
  const nm = uid => { const u = A.users()[uid] || {}; return u.displayName || u.username || "User"; };

  let stories = [], reqIn = [], reqOut = [], friends = [];

  // ---------------------------------------------------------------- CSS
  const css = el("style");
  css.textContent = `
  .stories-row{display:flex;gap:10px;overflow-x:auto;padding:4px 16px 12px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
  .stories-row::-webkit-scrollbar{display:none}
  .story-card{flex:none;width:104px;height:164px;border-radius:16px;position:relative;overflow:hidden;cursor:pointer;
    background:var(--m-card) center/cover no-repeat;border:1px solid var(--m-line);color:#fff;padding:0;text-align:left}
  .story-card::after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 55%,rgba(0,0,0,.65));pointer-events:none}
  .story-card .s-ring{position:absolute;top:8px;left:8px;z-index:2;width:38px;height:38px;border-radius:50%;padding:2px;
    background:linear-gradient(135deg,#a56cff,#ff5fa2)}
  .story-card.seen .s-ring{background:#8a849b}
  .story-card .s-ring .avatar{width:100%;height:100%;border:2px solid var(--m-bg);box-sizing:border-box}
  .story-card .s-name{position:absolute;left:8px;right:8px;bottom:8px;z-index:2;font-size:.78rem;font-weight:700;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .story-card.s-add{background:var(--m-card);color:var(--m-txt)}
  .story-card.s-add::after{display:none}
  .story-card.s-add .s-plus{position:absolute;left:50%;top:60px;transform:translateX(-50%);width:40px;height:40px;border-radius:50%;
    background:var(--m-pur);color:#fff;font-size:1.6rem;line-height:38px;text-align:center;border:3px solid var(--m-card)}
  .story-card.s-add .s-name{text-align:center;bottom:12px;color:var(--m-txt)}
  .story-card.s-add .s-top{position:absolute;inset:0 0 70px 0;background:var(--m-in) center/cover no-repeat}
  #storyView{position:fixed;inset:0;z-index:3200;background:#000;display:flex;align-items:center;justify-content:center}
  #storyView .sv-box{position:relative;width:min(440px,100vw);height:100dvh;max-height:900px;background:#111;display:flex;align-items:center;justify-content:center;overflow:hidden}
  #storyView img.sv-img{max-width:100%;max-height:100%;object-fit:contain}
  #storyView .sv-bars{position:absolute;top:8px;left:8px;right:8px;display:flex;gap:4px;z-index:3}
  #storyView .sv-bar{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.35);overflow:hidden}
  #storyView .sv-bar i{display:block;height:100%;width:0;background:#fff}
  #storyView .sv-bar.done i{width:100%}
  #storyView .sv-bar.run i{width:100%;transition:width 5s linear}
  #storyView .sv-head{position:absolute;top:18px;left:10px;right:10px;display:flex;align-items:center;gap:10px;z-index:3;color:#fff;text-shadow:0 1px 3px #000}
  #storyView .sv-head .avatar{width:38px;height:38px;flex:none}
  #storyView .sv-head small{opacity:.8;display:block}
  #storyView .sv-head .sv-sp{flex:1}
  #storyView .sv-btn{background:rgba(0,0,0,.45);border:0;color:#fff;width:38px;height:38px;border-radius:50%;font-size:1.1rem;cursor:pointer}
  #storyView .sv-cap{position:absolute;left:0;right:0;bottom:0;padding:40px 16px 22px;color:#fff;text-align:center;z-index:3;
    background:linear-gradient(transparent,rgba(0,0,0,.7));overflow-wrap:anywhere}
  #storyView .sv-tap{position:absolute;top:70px;bottom:80px;width:40%;z-index:2;background:none;border:0;cursor:pointer}
  #storyView .sv-tap.l{left:0}#storyView .sv-tap.r{right:0}
  #storyMake{position:fixed;inset:0;z-index:3100;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:16px}
  #storyMake .sm-box{width:min(420px,100%);background:var(--m-card);color:var(--m-txt);border:1px solid var(--m-line);border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:12px}
  #storyMake img{width:100%;max-height:52vh;object-fit:contain;border-radius:12px;background:#000}
  #storyMake input{padding:12px 14px;border-radius:14px;border:1px solid var(--m-line);background:var(--m-bg);color:var(--m-txt);font-size:1rem}
  #storyMake .sm-act{display:flex;gap:10px;justify-content:flex-end}
  #storyMake button{padding:10px 18px;border-radius:999px;border:1px solid var(--m-line);background:transparent;color:var(--m-txt);font-weight:700;cursor:pointer}
  #storyMake button.go{background:var(--m-pur);border-color:var(--m-pur);color:#fff}
  .fr-card{background:var(--m-card);border:1px solid var(--m-line);border-radius:16px;padding:14px;margin-bottom:14px;color:var(--m-txt)}
  .fr-card h4{margin:0 0 10px;font-size:1rem;display:flex;justify-content:space-between;align-items:center}
  .fr-card h4 em{font-style:normal;color:#fff;background:#e5484d;border-radius:999px;padding:1px 8px;font-size:.75rem}
  .fr-row{display:flex;gap:10px;align-items:center;margin-bottom:12px}
  .fr-row .avatar{width:44px;height:44px;flex:none;cursor:pointer}
  .fr-row .fr-b{flex:1;min-width:0}
  .fr-row .fr-b strong{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
  .fr-row .fr-b small{color:var(--m-dim)}
  .fr-btns{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}
  .fr-btn{padding:6px 14px;border-radius:10px;border:0;background:var(--m-pur);color:#fff;font-weight:700;font-size:.85rem;cursor:pointer}
  .fr-btn.alt{background:var(--m-in);color:var(--m-txt)}
  .fr-empty{color:var(--m-dim);font-size:.9rem;margin:0}
  .u-friend{background:var(--m-pur);border:0;color:#fff;border-radius:20px;padding:7px 14px;font-size:13px;font-weight:600;cursor:pointer}
  .u-friend.alt{background:var(--m-in);color:var(--m-txt);border:1px solid var(--m-line)}
  #friendBtn{position:relative}
  #friendsPage h3.fp-h{margin:18px 0 10px;color:var(--m-dim);font-size:.8rem;letter-spacing:.12em;text-transform:uppercase}
  #dSide,#dRight,#dSearchWrap{display:none}

  /* ---------- DESKTOP (laptop / PC) ---------- */
  @media (min-width:1000px){
    .bottom-nav,#friendBtn{display:none !important}
    .topbar{position:fixed !important;top:0;left:0;right:0;height:60px;z-index:60;display:flex !important;align-items:center;gap:16px;
      padding:0 20px !important;background:var(--m-card) !important;border-bottom:1px solid var(--m-line);box-sizing:border-box}
    .topbar .top-actions{margin-left:auto}
    #dSearchWrap{display:block;position:relative;flex:0 1 440px;margin-left:24px}
    #dSearch{width:100%;box-sizing:border-box;padding:10px 16px;border-radius:999px;border:1px solid var(--m-line);background:var(--m-in);color:var(--m-txt);font-size:.95rem}
    #dSearchRes{position:absolute;top:46px;left:0;right:0;background:var(--m-card);border:1px solid var(--m-line);border-radius:16px;
      max-height:70vh;overflow:auto;padding:8px;box-shadow:0 12px 30px rgba(0,0,0,.35);z-index:70}
    #dSearchRes[hidden]{display:none}
    #dSearchRes h6{margin:8px 8px 4px;color:var(--m-dim);font-size:.72rem;letter-spacing:.12em;text-transform:uppercase}
    #dSearchRes .sr-row{display:flex;gap:10px;align-items:center;padding:8px;border-radius:12px;cursor:pointer;color:var(--m-txt)}
    #dSearchRes .sr-row:hover{background:var(--m-in)}
    #dSearchRes .sr-row .avatar{width:36px;height:36px;flex:none}
    #dSearchRes .sr-row span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #feedScreen{width:100% !important;max-width:none !important;margin:0 !important;padding-left:250px !important;padding-right:320px !important;padding-bottom:0 !important;box-sizing:border-box}
    #feedScreen .feed-content,#feedScreen .page-pad{width:100%;max-width:680px;margin:0 auto !important;padding-top:76px !important;padding-bottom:60px !important;box-sizing:border-box}
    #feedScreen .profile-page{max-width:700px;margin:0 auto !important;padding-top:60px !important}
    #feedScreen .profile-cover{border-radius:0 0 18px 18px}
    .verify-banner{margin-top:72px !important}
    #dSide{display:flex;flex-direction:column;gap:4px;position:fixed;top:60px;left:0;bottom:0;width:240px;padding:14px 12px;overflow-y:auto;
      box-sizing:border-box;border-right:1px solid var(--m-line);background:var(--m-bg);z-index:40}
    #dSide .ds-item{display:flex;align-items:center;gap:14px;padding:11px 14px;border-radius:12px;border:0;background:none;color:var(--m-txt);
      font-size:1rem;font-weight:600;cursor:pointer;text-align:left;position:relative}
    #dSide .ds-item:hover{background:var(--m-in)}
    #dSide .ds-item.on{background:var(--m-in);color:var(--m-pur)}
    #dSide .ds-ic{width:26px;text-align:center;font-size:1.25rem}
    #dSide .ds-bd{margin-left:auto;background:#e5484d;color:#fff;border-radius:999px;font-size:.72rem;padding:1px 8px}
    #dSide .ds-bd[hidden]{display:none}
    #dSide .ds-foot{margin-top:auto;padding:12px;color:var(--m-dim);font-size:.75rem}
    #dRight{display:block;position:fixed;top:60px;right:0;bottom:0;width:310px;padding:16px;overflow-y:auto;box-sizing:border-box;background:var(--m-bg);z-index:40}
    #chatView{left:50% !important;right:auto !important;width:min(560px,100%);transform:translateX(-50%);box-shadow:0 0 0 100vmax rgba(0,0,0,.6)}
    .sheet-panel{max-width:600px;margin-left:auto !important;margin-right:auto !important}
    .stories-row{padding-left:0;padding-right:0}
  }
  @media (min-width:1000px) and (max-width:1199px){
    #feedScreen{padding-right:0 !important}
    #dRight{display:none}
  }
  `;
  document.head.append(css);

  // ---------------------------------------------------------------- FRIENDS
  const isFriend = uid => friends.includes(uid);
  const isOut = uid => reqOut.includes(uid);
  const isIn = uid => reqIn.some(r => r.uid === uid);

  function friendBtn(uid) {
    const b = el("button", "u-friend"); b.type = "button";
    if (!cloud() || !uid || uid === me()) { b.hidden = true; return b; }
    if (isFriend(uid)) { b.textContent = "✓ Friends"; b.classList.add("alt"); b.onclick = () => { if (confirm("Unfriend " + nm(uid) + "?")) cloud().unfriend(uid); }; }
    else if (isIn(uid)) { b.textContent = "Confirm request"; b.onclick = () => cloud().acceptFriendRequest(uid); }
    else if (isOut(uid)) { b.textContent = "Request sent"; b.classList.add("alt"); b.onclick = () => cloud().cancelFriendRequest(uid); }
    else { b.textContent = "👥 Add friend"; b.onclick = () => cloud().sendFriendRequest(uid); }
    return b;
  }
  M.friendBtn = friendBtn;

  function reqRow(r) {
    const row = el("div", "fr-row");
    const av = el("div", "avatar"); A.paint(av, nm(r.uid), r.uid);
    av.onclick = () => A.openUser(r.uid);
    const b = el("div", "fr-b");
    const n = el("strong", "", nm(r.uid)); n.onclick = () => A.openUser(r.uid);
    const btns = el("div", "fr-btns");
    const ok = el("button", "fr-btn", "Confirm"); ok.type = "button"; ok.onclick = () => cloud().acceptFriendRequest(r.uid);
    const no = el("button", "fr-btn alt", "Delete"); no.type = "button"; no.onclick = () => cloud().declineFriendRequest(r.uid);
    btns.append(ok, no);
    b.append(n, el("small", "", A.ago(r.ts)), btns);
    row.append(av, b);
    return row;
  }
  function suggestRow(uid) {
    const row = el("div", "fr-row");
    const av = el("div", "avatar"); A.paint(av, nm(uid), uid); av.onclick = () => A.openUser(uid);
    const b = el("div", "fr-b");
    const n = el("strong", "", nm(uid)); n.onclick = () => A.openUser(uid);
    const btns = el("div", "fr-btns");
    const add = el("button", "fr-btn", "Add friend"); add.type = "button";
    add.onclick = () => cloud().sendFriendRequest(uid);
    btns.append(add);
    b.append(n, btns);
    row.append(av, b);
    return row;
  }
  function suggestions(max) {
    const mine = me();
    return Object.keys(A.users()).filter(u => u !== mine && !isFriend(u) && !isOut(u) && !isIn(u)).slice(0, max);
  }

  // ---------------------------------------------------------------- FRIENDS PAGE
  const fPage = el("section", "page-pad"); fPage.id = "friendsPage"; fPage.hidden = true;
  $("activityPage").after(fPage);
  M.pages.friends = "friendsPage";

  function renderFriendsPage() {
    if (fPage.hidden) return;
    fPage.replaceChildren();
    const head = el("div", "page-head"); head.append(el("h3", "", "Friends"));
    fPage.append(head);
    if (!cloud()) { fPage.append(el("p", "fr-empty", "Log in to the online version to add friends.")); return; }

    fPage.append(el("h3", "fp-h", "Friend requests (" + reqIn.length + ")"));
    if (!reqIn.length) fPage.append(el("p", "fr-empty", "No pending requests."));
    reqIn.forEach(r => { const c = el("div", "fr-card"); c.append(reqRow(r)); fPage.append(c); });

    const sg = suggestions(10);
    fPage.append(el("h3", "fp-h", "People you may know"));
    if (!sg.length) fPage.append(el("p", "fr-empty", "No suggestions right now."));
    sg.forEach(u => { const c = el("div", "fr-card"); c.append(suggestRow(u)); fPage.append(c); });

    if (reqOut.length) {
      fPage.append(el("h3", "fp-h", "Requests you sent"));
      reqOut.forEach(u => {
        const c = el("div", "fr-card"), row = el("div", "fr-row");
        const av = el("div", "avatar"); A.paint(av, nm(u), u);
        const b = el("div", "fr-b"); b.append(el("strong", "", nm(u)));
        const x = el("button", "fr-btn alt", "Cancel"); x.type = "button"; x.onclick = () => cloud().cancelFriendRequest(u);
        b.append(x); row.append(av, b); c.append(row); fPage.append(c);
      });
    }

    fPage.append(el("h3", "fp-h", "Your friends (" + friends.length + ")"));
    if (!friends.length) fPage.append(el("p", "fr-empty", "No friends yet. Add someone! 💜"));
    friends.forEach(u => {
      const c = el("div", "fr-card"), row = el("div", "fr-row");
      const av = el("div", "avatar"); A.paint(av, nm(u), u); av.onclick = () => A.openUser(u);
      const b = el("div", "fr-b"); const n = el("strong", "", nm(u)); n.onclick = () => A.openUser(u);
      const btns = el("div", "fr-btns");
      const m = el("button", "fr-btn", "💬 Message"); m.type = "button"; m.onclick = () => A.openChat(u);
      const un = el("button", "fr-btn alt", "Unfriend"); un.type = "button";
      un.onclick = () => { if (confirm("Unfriend " + nm(u) + "?")) cloud().unfriend(u); };
      btns.append(m, un); b.append(n, btns); row.append(av, b); c.append(row); fPage.append(c);
    });
  }

  // mobile header button
  const fBtn = el("button", "icon-btn"); fBtn.id = "friendBtn"; fBtn.type = "button"; fBtn.setAttribute("aria-label", "Friends");
  fBtn.append(document.createTextNode("👥"));
  const fBadge = el("i", "badge", "0"); fBadge.hidden = true; fBtn.append(fBadge);
  (($("msgBtn") || $("notificationBtn"))).after(fBtn);
  fBtn.onclick = () => A.showPage("friends");

  // ---------------------------------------------------------------- DESKTOP: sidebar, right panel, search
  const side = el("nav"); side.id = "dSide";
  const items = [
    ["home", "🏠", "Home"], ["explore", "🔎", "Explore"], ["friends", "👥", "Friends"],
    ["messages", "💬", "Messages"], ["notif", "🔔", "Notifications"], ["profile", "👤", "Profile"], ["settings", "⚙️", "Settings"]
  ];
  const sideEls = {};
  items.forEach(([k, ic, label]) => {
    const b = el("button", "ds-item"); b.type = "button";
    b.append(el("span", "ds-ic", ic), el("span", "", label));
    const bd = el("span", "ds-bd", "0"); bd.hidden = true; b.append(bd);
    b.onclick = () => { if (k === "notif") A.openNotifs(); else if (k === "settings") $("settingsBtn").click(); else A.showPage(k); };
    side.append(b); sideEls[k] = { b, bd };
  });
  side.append(el("div", "ds-foot", "MEFLUE · Your community, all in one place. 💜"));
  $("feedScreen").append(side);

  const right = el("aside"); right.id = "dRight";
  $("feedScreen").append(right);
  function renderRight() {
    right.replaceChildren();
    if (!cloud()) return;
    const c1 = el("div", "fr-card"), h = el("h4", "", "Friend requests");
    if (reqIn.length) h.append(el("em", "", String(reqIn.length)));
    c1.append(h);
    if (!reqIn.length) c1.append(el("p", "fr-empty", "No pending requests."));
    reqIn.slice(0, 5).forEach(r => c1.append(reqRow(r)));
    right.append(c1);
    const sg = suggestions(5);
    if (sg.length) {
      const c2 = el("div", "fr-card"); c2.append(el("h4", "", "People you may know"));
      sg.forEach(u => c2.append(suggestRow(u)));
      right.append(c2);
    }
  }

  // search bar (desktop)
  const sw = el("div"); sw.id = "dSearchWrap";
  const si = el("input"); si.id = "dSearch"; si.type = "search"; si.placeholder = "Search on MEFLUE..."; si.autocomplete = "off"; si.maxLength = 60;
  const sres = el("div"); sres.id = "dSearchRes"; sres.hidden = true;
  sw.append(si, sres);
  document.querySelector(".brand-small").after(sw);
  function renderSearch() {
    const q = si.value.trim().toLowerCase();
    sres.replaceChildren();
    if (!q) { sres.hidden = true; return; }
    const people = Object.keys(A.users()).filter(u => {
      const x = A.users()[u]; return ((x.displayName || "") + " " + (x.username || "")).toLowerCase().includes(q);
    }).slice(0, 6);
    const found = (window.posts || []).filter(p => (p.content || "").toLowerCase().includes(q)).slice(0, 4);
    if (people.length) {
      sres.append(el("h6", "", "People"));
      people.forEach(u => {
        const r = el("div", "sr-row"); const av = el("div", "avatar"); A.paint(av, nm(u), u);
        r.append(av, el("span", "", nm(u)));
        r.onmousedown = e => { e.preventDefault(); sres.hidden = true; si.blur(); A.openUser(u); };
        sres.append(r);
      });
    }
    if (found.length) {
      sres.append(el("h6", "", "Posts"));
      found.forEach(p => {
        const r = el("div", "sr-row"); const av = el("div", "avatar"); A.paint(av, p.username, p.uid);
        r.append(av, el("span", "", (p.content || "📷 Photo").slice(0, 60)));
        r.onmousedown = e => { e.preventDefault(); goExplore(q); };
        sres.append(r);
      });
    }
    if (!people.length && !found.length) sres.append(el("h6", "", "No results"));
    sres.hidden = false;
  }
  function goExplore(q) {
    sres.hidden = true; si.blur();
    A.showPage("explore");
    const ex = $("exploreSearch"); if (ex) { ex.value = q; ex.dispatchEvent(new Event("input")); }
  }
  si.addEventListener("input", renderSearch);
  si.addEventListener("focus", renderSearch);
  si.addEventListener("blur", () => setTimeout(() => { sres.hidden = true; }, 150));
  si.addEventListener("keydown", e => { if (e.key === "Enter" && si.value.trim()) goExplore(si.value.trim()); if (e.key === "Escape") { sres.hidden = true; si.blur(); } });

  // ---------------------------------------------------------------- STORIES
  const SEEN = "meflue_seen_stories";
  const seen = (() => { try { return JSON.parse(localStorage.getItem(SEEN) || "{}"); } catch (e) { return {}; } })();
  const markSeen = id => { seen[id] = Date.now(); try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch (e) { /* ok */ } };
  const live = () => stories.filter(s => Date.now() - s.at < DAY && safeImg(s.image)).sort((a, b) => a.at - b.at);
  function groups() {
    const by = {};
    live().forEach(s => { (by[s.uid] = by[s.uid] || []).push(s); });
    const arr = Object.keys(by).map(uid => ({ uid, list: by[uid], last: by[uid][by[uid].length - 1].at }));
    arr.sort((a, b) => (a.uid === me() ? -1 : b.uid === me() ? 1 : b.last - a.last));
    return arr;
  }

  const row = el("div", "stories-row"); row.id = "storiesRow";
  document.querySelector(".feed-filters").before(row);

  function renderStories() {
    const keep = row.scrollLeft;
    row.replaceChildren();
    if (!cloud()) { row.hidden = true; return; }
    row.hidden = false;
    const add = el("button", "story-card s-add"); add.type = "button";
    const top = el("div", "s-top"); const mineP = A.users()[me()] && safeImg(A.users()[me()].photo);
    if (mineP) top.style.backgroundImage = "url(" + mineP + ")";
    add.append(top, el("div", "s-plus", "+"), el("div", "s-name", "Create story"));
    add.onclick = () => pickStoryPhoto();
    row.append(add);
    groups().forEach(g => {
      const c = el("button", "story-card"); c.type = "button";
      const lastImg = safeImg(g.list[g.list.length - 1].image);
      c.style.backgroundImage = "url(" + lastImg + ")";
      if (g.list.every(s => seen[s.id])) c.classList.add("seen");
      const ring = el("div", "s-ring"); const av = el("div", "avatar"); A.paint(av, nm(g.uid), g.uid); ring.append(av);
      c.append(ring, el("div", "s-name", g.uid === me() ? "Your story" : nm(g.uid)));
      c.onclick = () => openStories(g.uid);
      row.append(c);
    });
    row.scrollLeft = keep;
  }

  // create
  const fileIn = el("input"); fileIn.type = "file"; fileIn.accept = "image/*"; fileIn.hidden = true;
  document.body.append(fileIn);
  function pickStoryPhoto() { fileIn.click(); }
  fileIn.addEventListener("change", async () => {
    const f = fileIn.files[0]; fileIn.value = "";
    if (!f) return;
    try { openMaker(await A.compressImage(f, 900, 190000)); }
    catch (e) { alert("Hindi ma-load ang photo na yan. Try ibang picture."); }
  });
  function openMaker(data) {
    const ov = el("div"); ov.id = "storyMake";
    const box = el("div", "sm-box");
    const im = el("img"); im.src = data; im.alt = "Story preview";
    const cap = el("input"); cap.type = "text"; cap.maxLength = 100; cap.placeholder = "Add a caption (optional)";
    const act = el("div", "sm-act");
    const cancel = el("button", "", "Cancel"); cancel.type = "button";
    const go = el("button", "go", "Share to story"); go.type = "button";
    act.append(cancel, go); box.append(el("strong", "", "New story (24 hours)"), im, cap, act); ov.append(box);
    cancel.onclick = () => ov.remove();
    go.onclick = async () => { go.disabled = true; await cloud().addStory(data, cap.value.trim()); ov.remove(); };
    document.body.append(ov);
  }

  // viewer
  let sv = null;
  function closeStories() {
    if (!sv) return;
    clearTimeout(sv.timer); document.removeEventListener("keydown", sv.key);
    sv.root.remove(); sv = null;
    document.body.style.overflow = "";
  }
  function openStories(uid) {
    closeStories();
    const gs = groups(); let gi = gs.findIndex(g => g.uid === uid); if (gi < 0) return;
    let si2 = Math.max(0, gs[gi].list.findIndex(s => !seen[s.id]));
    const root = el("div"); root.id = "storyView";
    const box = el("div", "sv-box"); root.append(box);
    sv = { root, timer: null, key: e => { if (e.key === "Escape") closeStories(); if (e.key === "ArrowRight") next(); if (e.key === "ArrowLeft") prev(); } };
    document.addEventListener("keydown", sv.key);
    document.body.append(root); document.body.style.overflow = "hidden";
    function show() {
      clearTimeout(sv.timer);
      const g = gs[gi], s = g.list[si2];
      box.replaceChildren();
      markSeen(s.id);
      const im = el("img", "sv-img"); im.src = safeImg(s.image); im.alt = "Story";
      const bars = el("div", "sv-bars");
      g.list.forEach((_, i) => { const b = el("div", "sv-bar" + (i < si2 ? " done" : "")); b.append(el("i")); bars.append(b); if (i === si2) b.classList.add("pre"); });
      const head = el("div", "sv-head");
      const av = el("div", "avatar"); A.paint(av, nm(g.uid), g.uid);
      const who = el("div"); who.append(el("strong", "", g.uid === me() ? "Your story" : nm(g.uid)), el("small", "", A.ago(s.at)));
      head.append(av, who, el("div", "sv-sp"));
      if (g.uid === me()) {
        const del = el("button", "sv-btn", "🗑"); del.type = "button"; del.setAttribute("aria-label", "Delete story");
        del.onclick = () => { if (confirm("Delete this story?")) { cloud().deleteStory(s.id); closeStories(); } };
        head.append(del);
      }
      const x = el("button", "sv-btn", "✕"); x.type = "button"; x.onclick = closeStories; head.append(x);
      const l = el("button", "sv-tap l"); l.type = "button"; l.onclick = prev;
      const r = el("button", "sv-tap r"); r.type = "button"; r.onclick = next;
      box.append(im, bars, head, l, r);
      if (s.caption) box.append(el("div", "sv-cap", s.caption));
      // run progress bar
      const cur = bars.children[si2];
      requestAnimationFrame(() => requestAnimationFrame(() => cur.classList.add("run")));
      sv.timer = setTimeout(next, 5000);
    }
    function next() {
      if (!sv) return;
      if (si2 < gs[gi].list.length - 1) { si2++; show(); return; }
      if (gi < gs.length - 1) { gi++; si2 = 0; show(); return; }
      closeStories(); renderStories();
    }
    function prev() {
      if (!sv) return;
      if (si2 > 0) { si2--; show(); return; }
      if (gi > 0) { gi--; si2 = 0; show(); return; }
      show();
    }
    show();
  }

  // ---------------------------------------------------------------- render + wiring
  function setBd(node, n) { node.hidden = !n; node.textContent = n > 9 ? "9+" : String(n); }
  function renderAll() {
    const unreadN = A.notifs().filter(n => !n.read).length;
    setBd(sideEls.notif.bd, unreadN);
    setBd(sideEls.messages.bd, A.unreadChats());
    setBd(sideEls.friends.bd, reqIn.length);
    setBd(fBadge, reqIn.length);
    const cur = Object.keys(M.pages).find(k => { const p = $(M.pages[k]); return p && !p.hidden; }) || "home";
    Object.entries(sideEls).forEach(([k, v]) => v.b.classList.toggle("on", k === cur));
    renderRight(); renderStories(); renderFriendsPage();
  }
  M.hooks.push(renderAll);

  M.setStories = arr => { stories = arr || []; renderAll(); };
  M.setFriendRequests = (inn, out) => { reqIn = inn || []; reqOut = out || []; renderAll(); if ($("userPage") && !$("userPage").hidden) M.refresh(); };
  M.setFriends = arr => { friends = arr || []; renderAll(); if ($("userPage") && !$("userPage").hidden) M.refresh(); };
  const reset0 = M.reset;
  M.reset = function () { reset0.apply(this, arguments); stories = []; reqIn = []; reqOut = []; friends = []; closeStories(); renderAll(); };
  renderAll();
})();
