/* MEFLUE V2 - working buttons: profile photo, compose, notifications,
   explore, activity, follow, filters, delete, logout */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { alert("Storage is full on this device."); } };

  const creatorSparks = [
    "What small detail in your work are you especially proud of?",
    "Share a lesson you learned the hard way while creating.",
    "What are you making that you can't wait to share?",
    "Show us something ordinary that inspired you this week.",
    "What advice would you give someone starting in your field?",
    "Describe your creative process in three words.",
    "What is one idea you keep coming back to?",
    "Share a tool, habit, or resource that helps you create.",
    "What would you make if you had a free afternoon?",
    "Celebrate a small win from your creative journey."
  ];
  const today = new Date();
  const dayNumber = Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000);
  const sparkPrompt = creatorSparks[dayNumber % creatorSparks.length];
  $("dailySpark").textContent = sparkPrompt;
  $("useSparkBtn").addEventListener("click", () => {
    $("composeInput").value = sparkPrompt;
    $("composeCount").textContent = sparkPrompt.length + " / 500";
    $("composeSheet").hidden = false;
    document.body.style.overflow = "hidden";
    $("composeInput").focus();
  });

  let following = load("meflue_following", []);
  let activity = load("meflue_activity", [{ id: 1, icon: "🎉", text: "Welcome to MEFLUE! Share your first post.", ts: Date.now(), read: false }]);
  let filterMode = "foryou";
  let loginName = "";
  let exploreQuery = "";
  const openComments = new Set();
  const cloud = () => (window.cloud && window.cloud.ready ? window.cloud : null);
  let usersByUid = {};
  let followersCount = 0;
  const dname = (uid, fallback) => (uid && usersByUid[uid] && usersByUid[uid].displayName) || fallback;
  const fkey = p => (cloud() && p.uid) ? p.uid : p.username;
  // Larawan galing sa ibang user: JPEG data URL lang ang tinatanggap
  const safePhoto = s => (typeof s === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(s)) ? s : "";

  function ago(ts) {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return "Just now";
    const m = Math.floor(s / 60); if (m < 60) return m + "m ago";
    const h = Math.floor(m / 60); if (h < 24) return h + "h ago";
    const d = Math.floor(h / 24); if (d < 7) return d + "d ago";
    return new Date(ts).toLocaleDateString();
  }

  let notifs = [];
  let chats = [];
  function log(icon, text) {
    if (cloud()) return; // sa online mode, totoong notifications na ang gamit
    activity.unshift({ id: Date.now() + Math.random(), icon, text, ts: Date.now(), read: false });
    activity = activity.slice(0, 100);
    save("meflue_activity", activity);
    updateBadge();
  }

  function updateBadge() {
    const b = $("notifBadge"); if (!b) return;
    const n = cloud() ? notifs.filter(a => !a.read).length : activity.filter(a => !a.read).length;
    b.hidden = !n; b.textContent = n > 9 ? "9+" : n;
    const mb = $("msgBadge");
    if (mb) { const m = unreadChats(); mb.hidden = !m; mb.textContent = m > 9 ? "9+" : m; }
  }
  function unreadChats() {
    const me = cloud() && cloud().uid();
    return chats.filter(c => c.lastFrom && c.lastFrom !== me && c.lastRead < c.lastAt && c.other !== openChatUid).length;
  }

  function paint(el, name, uid) {
    let photo = "";
    if (uid && usersByUid[uid]) photo = safePhoto(usersByUid[uid].photo);
    else if (name === activeUsername && profileData) photo = safePhoto(profileData.photo);
    const label = dname(uid, name);
    el.classList.toggle("has-photo", !!photo);
    el.style.backgroundImage = photo ? `url(${photo})` : "";
    el.textContent = photo ? "" : (label || "?").charAt(0).toUpperCase();
  }

  // ---------- sheets ----------
  function openSheet(id) { $(id).hidden = false; document.body.style.overflow = "hidden"; }
  function closeSheet(id) { $(id).hidden = true; document.body.style.overflow = ""; }
  document.querySelectorAll("[data-close]").forEach(el =>
    el.addEventListener("click", () => closeSheet(el.dataset.close)));

  // ---------- follow ----------
  function toggleFollow(name, uid) {
    const c = cloud();
    if (c && uid) {
      const on = following.includes(uid);
      c.toggleFollow(uid, on);
      log(on ? "➖" : "➕", (on ? "You unfollowed " : "You followed ") + dname(uid, name));
      return;
    }
    const i = following.indexOf(name);
    if (i === -1) { following.push(name); log("➕", "You followed " + name); }
    else { following.splice(i, 1); log("➖", "You unfollowed " + name); }
    save("meflue_following", following);
    refresh();
  }
  function followBtn(name, uid) {
    const on = following.includes((cloud() && uid) ? uid : name);
    const b = createElement("button", "follow-btn" + (on ? " on" : ""), on ? "Following" : "+ Follow");
    b.type = "button";
    b.addEventListener("click", () => toggleFollow(name, uid));
    return b;
  }

  // ---------- post card ----------
  function buildPost(post) {
    const mine = (cloud() && post.uid) ? post.uid === cloud().uid() : post.username === activeUsername;
    const card = createElement("article", "post-card");
    const header = createElement("div", "post-header");
    const avatar = createElement("div", "avatar"); paint(avatar, post.username, post.uid);
    const info = createElement("div");
    info.append(createElement("strong", "", dname(post.uid, post.username)),
      createElement("p", "", post.id > 1e12 ? ago(post.id) : post.time));
    header.append(avatar, info, mine ? createElement("span", "post-time", "You") : followBtn(post.username, post.uid));
    [avatar, info].forEach(el => {
      el.style.cursor = "pointer";
      el.addEventListener("click", () => openUser(post.uid));
    });

    const content = createElement("div", "post-content", post.content);
    if (!post.content) content.hidden = true;
    const pimg = safePhoto(post.image);
    let imgEl = null;
    if (pimg) {
      imgEl = createElement("img", "post-image");
      imgEl.src = pimg; imgEl.alt = "Post photo"; imgEl.loading = "lazy";
      imgEl.addEventListener("click", () => openLightbox(pimg));
    }
    const actions = createElement("div", "post-actions");

    const likeBtn = createElement("button", post.liked ? "action-btn liked" : "action-btn",
      `${post.liked ? "♥" : "♡"} ${post.likes} Likes`);
    const commentBtn = createElement("button", "action-btn", `◯ ${post.comments.length} Comments`);
    likeBtn.type = commentBtn.type = "button";
    likeBtn.addEventListener("click", () => {
      const c = cloud();
      if (c) {
        if (!post.liked) log("♥", "You liked " + (mine ? "your" : post.username + "'s") + " post");
        c.toggleLike(post); return;
      }
      post.liked = !post.liked; post.likes += post.liked ? 1 : -1;
      savePosts();
      if (post.liked) log("♥", "You liked " + (mine ? "your" : post.username + "'s") + " post");
      refresh();
    });
    actions.append(likeBtn, commentBtn);

    if (mine) {
      const del = createElement("button", "action-btn", "🗑 Delete");
      del.type = "button";
      del.addEventListener("click", () => {
        if (!confirm("Delete this post?")) return;
        if (cloud()) { cloud().remove(post); log("🗑", "You deleted a post"); return; }
        posts.splice(posts.indexOf(post), 1);
        savePosts(); log("🗑", "You deleted a post"); refresh();
      });
      actions.append(del);
    }

    const area = createElement("div", "comment-area" + (openComments.has(post.id) ? " open" : ""));
    const list = createElement("div", "comment-list");
    post.comments.forEach(c => {
      const item = createElement("div", "comment-item");
      item.append(createElement("strong", "", dname(c.uid, c.username)), document.createTextNode(c.text));
      list.append(item);
    });
    const form = createElement("form", "comment-form");
    const input = createElement("input");
    input.type = "text"; input.placeholder = "Write a comment..."; input.maxLength = 200; input.required = true;
    const send = createElement("button", "", "Send"); send.type = "submit";
    form.append(input, send);
    form.addEventListener("submit", e => {
      e.preventDefault();
      const t = input.value.trim(); if (!t) return;
      if (cloud()) {
        cloud().comment(post, t); openComments.add(post.id);
        log("💬", "You commented on " + (mine ? "your" : post.username + "'s") + " post"); return;
      }
      post.comments.push({ username: activeUsername, text: t });
      savePosts(); openComments.add(post.id);
      log("💬", "You commented on " + (mine ? "your" : post.username + "'s") + " post");
      refresh();
    });
    area.append(list, form);
    commentBtn.addEventListener("click", () => {
      area.classList.toggle("open");
      area.classList.contains("open") ? openComments.add(post.id) : openComments.delete(post.id);
      if (area.classList.contains("open")) input.focus();
    });

    card.append(header, content);
    if (imgEl) card.append(imgEl);
    card.append(actions, area);
    return card;
  }

  // ---------- feed ----------
  renderPosts = function () {
    const box = $("postsContainer"); box.replaceChildren();
    let list = posts.slice();
    if (filterMode === "following") list = list.filter(p => following.includes(fkey(p)));
    if (filterMode === "latest") list.sort((a, b) => b.id - a.id);
    if (!list.length) {
      box.append(createElement("div", "no-posts", filterMode === "following"
        ? "Follow people from Explore to see their posts here. 💜" : "No posts yet."));
      return;
    }
    list.forEach(p => box.append(buildPost(p)));
  };

  function setFilter(mode) {
    filterMode = mode;
    document.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
    renderPosts();
  }

  // ---------- explore ----------
  function renderExplore() {
    const q = exploreQuery.trim().toLowerCase();
    const c = cloud();
    let people;
    if (c) {
      people = Object.keys(usersByUid)
        .filter(uid => uid !== c.uid())
        .map(uid => ({ uid, name: usersByUid[uid].displayName || usersByUid[uid].username || "User", handle: usersByUid[uid].username || "" }))
        .filter(p => p.name.toLowerCase().includes(q) || p.handle.toLowerCase().includes(q));
    } else {
      people = [...new Set(posts.map(p => p.username))]
        .filter(n => n !== activeUsername && n.toLowerCase().includes(q))
        .map(n => ({ uid: null, name: n, handle: n }));
    }
    const pl = $("peopleList"); pl.replaceChildren();
    if (!people.length) pl.append(createElement("div", "no-posts", "No people found."));
    people.forEach(p => {
      const row = createElement("div", "person-row");
      const av = createElement("div", "avatar"); paint(av, p.handle || p.name, p.uid);
      const info = createElement("div");
      const count = posts.filter(x => p.uid ? x.uid === p.uid : x.username === p.name).length;
      info.append(createElement("strong", "", p.name), createElement("p", "", count + " posts"));
      row.append(av, info, followBtn(p.handle || p.name, p.uid));
      [av, info].forEach(el => {
        el.style.cursor = "pointer";
        el.addEventListener("click", () => openUser(p.uid));
      });
      pl.append(row);
    });
    $("explorePostsTitle").textContent = q ? "Results" : "Trending posts";
    const ep = $("explorePosts"); ep.replaceChildren();
    let list = posts.filter(p => !q || p.content.toLowerCase().includes(q) || p.username.toLowerCase().includes(q));
    if (!q) list.sort((a, b) => b.likes - a.likes);
    if (!list.length) ep.append(createElement("div", "no-posts", "No posts found."));
    list.forEach(p => ep.append(buildPost(p)));
  }
  $("exploreSearch").addEventListener("input", e => { exploreQuery = e.target.value; renderExplore(); });

  // ---------- notifications / activity ----------
  function cloudNotif(n) {
    const who = dname(n.from, n.fromName || "Someone");
    if (n.type === "like") return { icon: "❤️", text: who + " liked your post" + (n.text ? ": “" + n.text + "”" : "") };
    if (n.type === "comment") return { icon: "💬", text: who + " commented: “" + (n.text || "") + "”" };
    if (n.type === "follow") return { icon: "➕", text: who + " started following you" };
    return { icon: "🔔", text: who };
  }
  function notifItem(a) {
    if (cloud() && a.type) {
      const v = cloudNotif(a);
      const item = createElement("div", "notif-item" + (a.read ? "" : " unread"));
      const info = createElement("div");
      info.append(createElement("p", "", v.text), createElement("small", "", ago(a.ts)));
      item.append(createElement("span", "notif-icon", v.icon), info);
      item.style.cursor = "pointer";
      item.addEventListener("click", () => { closeSheet("notifSheet"); openUser(a.from); });
      return item;
    }
    const item = createElement("div", "notif-item" + (a.read ? "" : " unread"));
    const info = createElement("div");
    info.append(createElement("p", "", a.text), createElement("small", "", ago(a.ts)));
    item.append(createElement("span", "notif-icon", a.icon), info);
    return item;
  }
  function fillList(box) {
    box.replaceChildren();
    const src = cloud() ? notifs : activity;
    if (!src.length) box.append(createElement("div", "no-posts", "Nothing here yet. ✦"));
    src.slice(0, 40).forEach(a => box.append(notifItem(a)));
  }
  function openNotifs() {
    fillList($("notifList")); openSheet("notifSheet");
    if (cloud()) {
      const ids = notifs.filter(n => !n.read).map(n => n.id);
      if (ids.length) cloud().markNotifsRead(ids);
      return;
    }
    activity.forEach(a => a.read = true);
    save("meflue_activity", activity); updateBadge();
  }
  function renderActivity() {
    const myPosts = posts.filter(isMine).length;
    const likes = posts.filter(p => p.liked).length;
    const comments = posts.reduce((n, p) => n + p.comments.filter(c => (c.uid && cloud()) ? c.uid === cloud().uid() : c.username === activeUsername).length, 0);
    const box = $("activityStats"); box.replaceChildren();
    [["Posts", myPosts], ["Likes given", likes], ["Comments", comments]].forEach(([l, v]) => {
      const c = createElement("div", "act-card");
      c.append(createElement("strong", "", String(v)), createElement("span", "", l));
      box.append(c);
    });
    fillList($("activityList"));
  }
  $("markReadBtn").addEventListener("click", () => closeSheet("notifSheet"));
  $("clearActivityBtn").addEventListener("click", () => {
    if (!confirm("Clear all activity?")) return;
    if (cloud()) { cloud().clearNotifs(notifs.map(n => n.id)); return; }
    activity = []; save("meflue_activity", activity); updateBadge(); renderActivity();
  });

  // ---------- compose (the + button) ----------
  $("composeInput").addEventListener("input", e => { $("composeCount").textContent = e.target.value.length + " / 500"; });
  $("composeForm").addEventListener("submit", e => {
    e.preventDefault();
    const t = $("composeInput").value.trim();
    const img = composeImage;
    if (!t && !img) return;
    if (cloud()) cloud().create(t, img);
    else {
      posts.unshift({ id: Date.now(), username: activeUsername, time: "Just now", content: t, likes: 0, liked: false, comments: [] });
      savePosts();
    }
    log("📝", "You published a post");
    $("composeInput").value = ""; $("composeCount").textContent = "0 / 500";
    setComposeImage("");
    closeSheet("composeSheet"); setFilter("foryou"); showPage("home"); refresh();
  });
  $("postForm").addEventListener("submit", () => {
    if ($("postInput").value.trim()) log("📝", "You published a post");
  }, true);

  // ---------- pages / navigation ----------
  const pages = { home: "homePage", explore: "explorePage", activity: "activityPage", profile: "profilePage", settings: "settingsPage", messages: "messagesPage" };
  showPage = function (page) {
    Object.entries(pages).forEach(([k, id]) => { const el = $(id); if (el) el.hidden = k !== page; });
    document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.page === page));
    if (page === "profile") renderProfile();
    if (page === "explore") renderExplore();
    if (page === "activity") renderActivity();
    if (page === "messages") renderMessages();
    window.scrollTo(0, 0);
  };
  function visible(id) { const el = $(id); return el && !el.hidden; }
  function refresh() {
    renderPosts();
    if (visible("explorePage")) renderExplore();
    if (visible("activityPage")) renderActivity();
    if (visible("profilePage")) renderProfile();
    if (visible("messagesPage")) renderMessages();
    const mine = document.querySelector(".my-avatar"); if (mine) paint(mine, activeUsername, cloud() ? cloud().uid() : null);
    updateBadge();
    if (openUid && $("userPage") && !$("userPage").hidden) renderUserSheet();
  }

  // ---------- photo viewer (parang FB/IG) ----------
  function viewPhoto(uid, name, isMine) {
    let photo = "";
    if (uid && usersByUid[uid]) photo = safePhoto(usersByUid[uid].photo);
    else if (isMine && profileData) photo = safePhoto(profileData.photo);
    const ov = createElement("div");
    ov.style.cssText = "position:fixed;inset:0;z-index:3000;background:rgba(0,0,0,.92);display:flex;" +
      "flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:20px";
    const x = createElement("button", "", "✕");
    x.type = "button";
    x.style.cssText = "position:absolute;top:16px;right:16px;width:44px;height:44px;border-radius:50%;" +
      "border:0;background:rgba(255,255,255,.15);color:#fff;font-size:1.3rem;cursor:pointer";
    let body;
    if (photo) {
      body = createElement("img");
      body.src = photo; body.alt = name || "Profile photo";
      body.style.cssText = "max-width:100%;max-height:75vh;border-radius:16px;object-fit:contain";
    } else {
      body = createElement("div", "", (name || "?").charAt(0).toUpperCase());
      body.style.cssText = "width:220px;height:220px;border-radius:50%;background:#7a3cf0;color:#fff;" +
        "display:flex;align-items:center;justify-content:center;font-size:6rem;font-weight:700";
    }
    const cap = createElement("p", "", name || "");
    cap.style.cssText = "color:#fff;font-weight:600;margin:0";
    ov.append(x, body, cap);
    const close = () => ov.remove();
    x.addEventListener("click", close);
    ov.addEventListener("click", e => { if (e.target === ov) close(); });
    document.body.append(ov);
  }

  // ---------- profile ng ibang user ----------
  let openUid = null;
  const countsCache = {};

  function closeUserPage() {
    openUid = null;
    const pg = $("userPage"); if (pg) pg.hidden = true;
    document.body.style.overflow = "";
  }

  function ensureUserPage() {
    let pg = $("userPage");
    if (pg) return pg;
    const st = document.createElement("style");
    st.textContent = `
      #userPage{position:fixed;inset:0;z-index:1100;background:var(--bg);overflow-y:auto;height:100dvh}
      #userPage .profile-avatar::after{display:none}
      #userPage .u-back{position:fixed;top:12px;left:12px;z-index:5;width:42px;height:42px;border-radius:50%;
        border:0;background:rgba(0,0,0,.45);color:#fff;font-size:1.3rem;cursor:pointer}
      #userPage .u-msg{background:var(--surface2);border:1px solid var(--border);color:#fff;border-radius:20px;
        padding:7px 14px;font-size:13px;font-weight:600;cursor:pointer}
      #userPage .follow-btn{margin-left:0;padding:7px 14px;font-size:13px}
      #userPage .profile-page-inner{padding-bottom:40px}`;
    document.head.append(st);
    pg = createElement("div"); pg.id = "userPage"; pg.hidden = true;
    document.body.append(pg);
    return pg;
  }

  function openUser(uid) {
    const c = cloud();
    if (!c || !uid) return;
    if (uid === c.uid()) { showPage("profile"); return; }
    ensureUserPage();
    openUid = uid;
    renderUserSheet();
    $("userPage").hidden = false;
    $("userPage").scrollTop = 0;
    document.body.style.overflow = "hidden";
    loadCounts(uid);
  }

  async function loadCounts(uid) {
    const c = cloud();
    if (!c) return;
    try { countsCache[uid] = await c.counts(uid); } catch (e) { countsCache[uid] = null; }
    if (openUid === uid) renderUserSheet();
  }

  // full profile page ng ibang user (parang sariling profile page)
  function renderUserSheet() {
    const pg = $("userPage");
    const uid = openUid;
    const u = usersByUid[uid] || {};
    const name = u.displayName || u.username || "User";
    const keepScroll = pg.scrollTop;
    pg.replaceChildren();

    const back = createElement("button", "u-back", "←");
    back.type = "button";
    back.addEventListener("click", closeUserPage);

    const cover = createElement("div", "profile-cover");
    cover.append(createElement("span", "cover-label", "MEFLUE MEMBER"));

    const main = createElement("div", "profile-main");
    const heading = createElement("div", "profile-heading");
    const av = createElement("div", "profile-avatar");
    paint(av, u.username || name, uid);
    av.addEventListener("click", () => viewPhoto(uid, name, false));
    const btns = createElement("div", "profile-btns");
    const mbtn = createElement("button", "u-msg", "💬 Message");
    mbtn.type = "button";
    mbtn.addEventListener("click", () => { closeUserPage(); openChat(uid); });
    btns.append(followBtn(u.username || name, uid), mbtn);
    heading.append(av, btns);

    const info = createElement("div", "profile-info");
    info.append(createElement("h2", "", name),
      createElement("p", "", "@" + (u.username || name)),
      createElement("p", "profile-bio", u.bio || ""));

    const cnt = countsCache[uid];
    const postsOf = posts.filter(p => p.uid === uid);
    const stats = createElement("div", "profile-stats");
    [["Posts", postsOf.length], ["Followers", cnt ? cnt.followers : "…"], ["Following", cnt ? cnt.following : "…"]].forEach(([l, v]) => {
      const it = createElement("div", "stat-item");
      it.append(createElement("strong", "", String(v)), createElement("span", "", l));
      stats.append(it);
    });

    const ph = createElement("div", "profile-posts-heading");
    ph.append(createElement("h3", "", "Posts"), createElement("span", "", "✦"));
    const box = createElement("div", "my-posts-container");
    if (!postsOf.length) box.append(createElement("div", "no-posts", "No posts yet."));
    postsOf.slice(0, 20).forEach(p => {
      const item = createElement("article", "my-post-item");
      item.append(createElement("p", "", p.content),
        createElement("small", "", `♥ ${p.likes} Likes  •  ${p.comments.length} Comments`));
      box.append(item);
    });

    main.append(heading, info, stats, ph, box);
    pg.append(back, cover, main);
    pg.scrollTop = keepScroll;
  }

  // ---------- pull to refresh (parang FB) ----------
  (function pullToRefresh() {
    document.documentElement.style.overscrollBehaviorY = "contain";
    const ind = createElement("div", "", "↓ Pull to refresh");
    ind.style.cssText = "position:fixed;top:0;left:50%;transform:translate(-50%,-60px);z-index:60;" +
      "padding:8px 16px;border-radius:999px;background:#7a3cf0;color:#fff;font-size:.85rem;" +
      "font-weight:600;pointer-events:none;transition:transform .15s";
    document.body.append(ind);
    let startY = 0, dy = 0, active = false;
    window.addEventListener("touchstart", e => {
      active = window.scrollY <= 0 && e.touches.length === 1 && document.body.style.overflow !== "hidden";
      startY = e.touches[0].clientY; dy = 0;
    }, { passive: true });
    window.addEventListener("touchmove", e => {
      if (!active) return;
      dy = e.touches[0].clientY - startY;
      if (dy > 10) {
        ind.textContent = dy > 90 ? "↑ Release to refresh" : "↓ Pull to refresh";
        ind.style.transform = `translate(-50%, ${Math.min(dy, 120) - 50}px)`;
      }
    }, { passive: true });
    window.addEventListener("touchend", () => {
      if (!active) return;
      active = false;
      if (dy > 90) {
        ind.textContent = "Refreshing…";
        ind.style.transform = "translate(-50%, 24px)";
        setTimeout(() => location.reload(), 200);
      } else {
        ind.style.transform = "translate(-50%, -60px)";
      }
      dy = 0;
    });
  })();


  // ---------- MESSENGER ----------
  let openChatUid = null, chatUnsub = null;

  const css = document.createElement("style");
  css.textContent = `
  :root{--m-bg:#0b0913;--m-card:#1a1727;--m-line:#2a2640;--m-txt:#f3f0fb;--m-dim:#9a94b3;--m-pur:#8b3ff0;--m-in:#221e33}
  :root[data-theme="light"]{--m-bg:#f6f3fb;--m-card:#fff;--m-line:#e3dcf2;--m-txt:#1c1530;--m-dim:#6d6585;--m-pur:#7a3cf0;--m-in:#ece6f8}
  #msgBtn{position:relative}
  .msg-open-btn{margin:10px 0 4px;width:100%;padding:12px;border-radius:14px;border:1px solid var(--m-pur);background:transparent;color:var(--m-pur);font-weight:700;font-size:1rem}
  .chat-row{display:flex;align-items:center;gap:12px;padding:12px;margin-bottom:10px;border-radius:18px;background:var(--m-card);border:1px solid var(--m-line);color:var(--m-txt);cursor:pointer}
  .chat-row .avatar{flex:none}
  .chat-row .cr-body{flex:1;min-width:0}
  .chat-row strong{display:block}
  .chat-row p{margin:2px 0 0;color:var(--m-dim);font-size:.9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .chat-row.unread p{color:var(--m-txt);font-weight:700}
  .chat-row small{color:var(--m-dim);font-size:.75rem}
  .chat-dot{width:11px;height:11px;border-radius:50%;background:var(--m-pur);flex:none}
  .msg-sec{margin:18px 0 8px;color:var(--m-dim);font-size:.8rem;letter-spacing:.12em;text-transform:uppercase}
  #chatView{position:fixed;inset:0;z-index:1000;display:flex;flex-direction:column;background:var(--m-bg);color:var(--m-txt);height:100dvh}
  #chatView[hidden]{display:none}
  .chat-head{display:flex;align-items:center;gap:12px;padding:12px 14px;border-bottom:1px solid var(--m-line);background:var(--m-card)}
  .chat-head button{background:none;border:0;color:var(--m-txt);font-size:1.6rem;padding:4px 8px}
  .chat-head .avatar{width:42px;height:42px;flex:none}
  .chat-msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:6px;overscroll-behavior:contain}
  .bubble{max-width:78%;padding:9px 13px;border-radius:18px;line-height:1.35;word-wrap:break-word;overflow-wrap:anywhere;white-space:pre-wrap;background:var(--m-in);color:var(--m-txt);align-self:flex-start;border-bottom-left-radius:6px}
  .bubble.me{align-self:flex-end;background:var(--m-pur);color:#fff;border-bottom-left-radius:18px;border-bottom-right-radius:6px}
  .bubble small{display:block;opacity:.65;font-size:.68rem;margin-top:3px}
  .chat-empty{margin:auto;color:var(--m-dim);text-align:center}
  .chat-form{display:flex;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));border-top:1px solid var(--m-line);background:var(--m-card)}
  .chat-form input{flex:1;padding:12px 14px;border-radius:22px;border:1px solid var(--m-line);background:var(--m-bg);color:var(--m-txt);font-size:1rem;min-width:0}
  .chat-form button{padding:0 18px;border-radius:22px;border:0;background:var(--m-pur);color:#fff;font-weight:700;font-size:1rem}
  `;
  document.head.append(css);

  // top button
  const msgBtn = createElement("button", "icon-btn"); msgBtn.id = "msgBtn"; msgBtn.type = "button";
  msgBtn.setAttribute("aria-label", "Messages");
  msgBtn.append(document.createTextNode("💬"));
  const mBadge = createElement("i", "badge"); mBadge.id = "msgBadge"; mBadge.hidden = true; mBadge.textContent = "0";
  msgBtn.append(mBadge);
  $("notificationBtn").after(msgBtn);
  msgBtn.addEventListener("click", () => showPage("messages"));

  // messages page
  const msgPage = createElement("section", "page-pad"); msgPage.id = "messagesPage"; msgPage.hidden = true;
  $("activityPage").after(msgPage);

  // chat view
  const chatView = createElement("div"); chatView.id = "chatView"; chatView.hidden = true;
  const chHead = createElement("div", "chat-head");
  const chBack = createElement("button", "", "‹"); chBack.type = "button"; chBack.setAttribute("aria-label", "Back");
  const chAv = createElement("div", "avatar");
  const chName = createElement("strong", "", "");
  chHead.append(chBack, chAv, chName);
  const chMsgs = createElement("div", "chat-msgs");
  const chForm = createElement("form", "chat-form");
  const chInput = createElement("input"); chInput.type = "text"; chInput.maxLength = 1000;
  chInput.placeholder = "Message..."; chInput.autocomplete = "off";
  const chSend = createElement("button", "", "Send"); chSend.type = "submit";
  chForm.append(chInput, chSend);
  chatView.append(chHead, chMsgs, chForm);
  $("feedScreen").append(chatView);

  function timeOf(ts) {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  function personRow(uid, subtitle, unread, ts) {
    const u = usersByUid[uid] || {};
    const row = createElement("div", "chat-row" + (unread ? " unread" : ""));
    const av = createElement("div", "avatar"); paint(av, u.username || "?", uid);
    const body = createElement("div", "cr-body");
    body.append(createElement("strong", "", u.displayName || u.username || "User"), createElement("p", "", subtitle));
    row.append(av, body);
    if (ts) row.append(createElement("small", "", ago(ts)));
    if (unread) row.append(createElement("span", "chat-dot"));
    row.addEventListener("click", () => openChat(uid));
    return row;
  }

  function renderMessages() {
    const c = cloud();
    msgPage.replaceChildren();
    const head = createElement("div", "page-head");
    head.append(createElement("h2", "", "Messages"));
    msgPage.append(head);
    if (!c) { msgPage.append(createElement("div", "no-posts", "Log in online to use Messenger.")); return; }
    const me = c.uid();
    const list = chats.slice().sort((a, b) => b.lastAt - a.lastAt);
    if (!list.length) msgPage.append(createElement("div", "no-posts", "No chats yet. Pick someone below. 💬"));
    list.forEach(ch => {
      const unread = ch.lastFrom && ch.lastFrom !== me && ch.lastRead < ch.lastAt;
      msgPage.append(personRow(ch.other, (ch.lastFrom === me ? "You: " : "") + ch.lastMessage, unread, ch.lastAt));
    });
    const others = Object.keys(usersByUid).filter(id => id !== me && !list.some(ch => ch.other === id));
    if (others.length) {
      msgPage.append(createElement("div", "msg-sec", "Start a new chat"));
      others.forEach(id => msgPage.append(personRow(id, "@" + (usersByUid[id].username || ""), false, 0)));
    }
  }

  function renderChat(msgs) {
    const me = cloud().uid();
    const atBottom = chMsgs.scrollHeight - chMsgs.scrollTop - chMsgs.clientHeight < 80;
    chMsgs.replaceChildren();
    if (!msgs.length) chMsgs.append(createElement("div", "chat-empty", "Say hi 👋"));
    msgs.forEach(m => {
      const b = createElement("div", "bubble" + (m.from === me ? " me" : ""));
      b.append(document.createTextNode(m.text), createElement("small", "", timeOf(m.at)));
      chMsgs.append(b);
    });
    if (atBottom || msgs.length) chMsgs.scrollTop = chMsgs.scrollHeight;
  }

  function openChat(uid) {
    const c = cloud();
    if (!c || !uid || uid === c.uid()) return;
    closeChat(true);
    openChatUid = uid;
    const u = usersByUid[uid] || {};
    chName.textContent = u.displayName || u.username || "User";
    paint(chAv, u.username || "?", uid);
    chMsgs.replaceChildren();
    chatView.hidden = false;
    document.body.style.overflow = "hidden";
    chatUnsub = c.watchChat(uid, msgs => {
      if (openChatUid !== uid) return;
      renderChat(msgs);
      if (msgs.length && msgs[msgs.length - 1].from !== c.uid()) c.markChatRead(uid);
    });
    c.markChatRead(uid);
    updateBadge();
    setTimeout(() => chInput.focus(), 150);
  }
  function closeChat(silent) {
    if (chatUnsub) { try { chatUnsub(); } catch (e) { /* ignore */ } chatUnsub = null; }
    const was = openChatUid;
    openChatUid = null;
    chatView.hidden = true;
    if (!$("userPage") || $("userPage").hidden) document.body.style.overflow = "";
    if (!silent && was) { updateBadge(); if (visible("messagesPage")) renderMessages(); }
  }
  chBack.addEventListener("click", () => { closeChat(); showPage("messages"); });
  chForm.addEventListener("submit", e => {
    e.preventDefault();
    const t = chInput.value.trim();
    if (!t || !openChatUid || !cloud()) return;
    chInput.value = "";
    cloud().sendMessage(openChatUid, t);
  });


  // ---------- v2.2: bagong first view (ayon sa sketch) ----------
  let composeImage = "";
  const css2 = document.createElement("style");
  css2.textContent = `
  .create-card{display:none !important}
  .sheet{z-index:1200 !important}
  .composer-row{display:flex;align-items:center;gap:12px;margin:4px 0 16px}
  .composer-row .avatar{width:48px;height:48px;flex:none;cursor:pointer}
  .composer-pill{flex:1;text-align:left;padding:13px 18px;border-radius:999px;border:1px solid var(--m-line);background:var(--m-card);color:var(--m-dim);font-size:1rem;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  .composer-cam{flex:none;width:46px;height:46px;border-radius:50%;border:1px solid var(--m-line);background:var(--m-card);font-size:1.3rem}
  .post-image{display:block;width:100%;max-height:70vh;object-fit:cover;border-radius:16px;margin:10px 0 4px;background:var(--m-card);cursor:zoom-in}
  .cmp-photo-row{display:flex;align-items:center;gap:10px;margin:8px 0}
  .cmp-photo-btn{padding:9px 14px;border-radius:999px;border:1px solid var(--m-line);background:var(--m-card);color:var(--m-txt);font-size:.95rem}
  .cmp-preview{position:relative;margin:8px 0}
  .cmp-preview img{width:100%;max-height:260px;object-fit:cover;border-radius:14px;display:block}
  .cmp-preview button{position:absolute;top:8px;right:8px;width:32px;height:32px;border-radius:50%;border:0;background:rgba(0,0,0,.6);color:#fff;font-size:1rem}
  .lightbox{position:fixed;inset:0;z-index:2000;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;padding:12px}
  .lightbox img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px}
  .lightbox button{position:absolute;top:calc(14px + env(safe-area-inset-top));right:16px;width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.18);color:#fff;font-size:1.2rem}
  /* glass / blur bottom bar */
  .bottom-nav{position:fixed !important;left:14px !important;right:14px !important;width:auto !important;max-width:520px;margin:0 auto !important;transform:none !important;
    bottom:calc(12px + env(safe-area-inset-bottom)) !important;border-radius:30px !important;
    background:rgba(24,19,40,.55) !important;border:1px solid rgba(255,255,255,.14) !important;
    -webkit-backdrop-filter:blur(22px) saturate(1.5) !important;backdrop-filter:blur(22px) saturate(1.5) !important;
    box-shadow:0 10px 32px rgba(0,0,0,.35) !important}
  :root[data-theme="light"] .bottom-nav{background:rgba(255,255,255,.6) !important;border-color:rgba(0,0,0,.08) !important}
  .feed-content,.page-pad{padding-bottom:120px}
  `;
  document.head.append(css2);

  // compact composer row: avatar + "What's on your mind?" + camera
  const cRow = createElement("div", "composer-row");
  const cAv = createElement("div", "avatar my-avatar");
  const cPill = createElement("button", "composer-pill", "What's on your mind?"); cPill.type = "button";
  const cCam = createElement("button", "composer-cam", "📷"); cCam.type = "button"; cCam.setAttribute("aria-label", "Add photo");
  cRow.append(cAv, cPill, cCam);
  document.querySelector(".create-card").before(cRow);

  // photo picker in compose sheet
  const imgInput = createElement("input"); imgInput.type = "file"; imgInput.accept = "image/*"; imgInput.hidden = true;
  const photoRow = createElement("div", "cmp-photo-row");
  const photoBtn = createElement("button", "cmp-photo-btn", "📷 Add photo"); photoBtn.type = "button";
  photoRow.append(photoBtn, imgInput);
  const preview = createElement("div", "cmp-preview"); preview.hidden = true;
  const prevImg = createElement("img");
  const prevX = createElement("button", "", "✕"); prevX.type = "button"; prevX.setAttribute("aria-label", "Remove photo");
  preview.append(prevImg, prevX);
  $("composeInput").after(photoRow, preview);
  $("composeInput").required = false;

  function setComposeImage(d) {
    composeImage = d || "";
    preview.hidden = !composeImage;
    prevImg.src = composeImage || "";
    photoBtn.textContent = composeImage ? "📷 Change photo" : "📷 Add photo";
  }
  function compressImage(file, maxDim, maxChars) {
    return new Promise((resolve, reject) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let dim = maxDim;
        while (dim >= 240) {
          const sc = Math.min(1, dim / Math.max(img.width, img.height));
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.width * sc)); c.height = Math.max(1, Math.round(img.height * sc));
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          for (let q = 0.8; q >= 0.4; q -= 0.1) {
            const d = c.toDataURL("image/jpeg", q);
            if (d.length <= maxChars) { resolve(d); return; }
          }
          dim = Math.round(dim * 0.8);
        }
        reject(new Error("too big"));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
      img.src = url;
    });
  }
  photoBtn.addEventListener("click", () => {
    if (!cloud()) { alert("Photo posts need the online version. Please log in."); return; }
    imgInput.click();
  });
  imgInput.addEventListener("change", async () => {
    const file = imgInput.files[0]; imgInput.value = "";
    if (!file) return;
    try { setComposeImage(await compressImage(file, 960, 190000)); }
    catch (e) { alert("Hindi ma-load ang photo na yan. Try ibang picture."); }
  });
  prevX.addEventListener("click", () => setComposeImage(""));
  cAv.addEventListener("click", () => showPage("profile"));
  cPill.addEventListener("click", () => { openSheet("composeSheet"); $("composeInput").focus(); });
  cCam.addEventListener("click", () => { openSheet("composeSheet"); photoBtn.click(); });

  function openLightbox(src) {
    const box = createElement("div", "lightbox");
    const im = createElement("img"); im.src = src; im.alt = "Photo";
    const x = createElement("button", "", "✕"); x.type = "button";
    const close = () => { box.remove(); if ($("composeSheet").hidden && !openChatUid) document.body.style.overflow = ""; };
    box.addEventListener("click", close);
    box.append(im, x);
    document.body.append(box);
    document.body.style.overflow = "hidden";
  }

  // ---------- email verification banner ----------
  let verified = true;
  const vBanner = createElement("div", "verify-banner"); vBanner.hidden = true;
  const vText = createElement("span", "", "📧 Verify your email to keep your account safe.");
  const vResend = createElement("button", "", "Resend"); vResend.type = "button";
  const vCheck = createElement("button", "", "I've verified"); vCheck.type = "button";
  vBanner.append(vText, vResend, vCheck);
  const vcss = document.createElement("style");
  vcss.textContent = `.verify-banner{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px 16px 0;padding:10px 12px;border-radius:14px;background:rgba(255,184,0,.14);border:1px solid rgba(255,184,0,.4);color:var(--m-txt);font-size:.9rem}
  .verify-banner span{flex:1 1 100%}.verify-banner button{padding:7px 14px;border-radius:999px;border:1px solid var(--m-pur);background:transparent;color:var(--m-pur);font-weight:700}`;
  document.head.append(vcss);
  document.querySelector(".topbar").after(vBanner);
  function updateVerifyBanner() { vBanner.hidden = !(cloud() && !verified); }
  vResend.addEventListener("click", async () => {
    if (await cloud().resendVerification()) alert("Verification email sent. Check your inbox and Spam folder.");
  });
  vCheck.addEventListener("click", async () => {
    if (await cloud().checkVerified()) { verified = true; updateVerifyBanner(); alert("Verified! Salamat. 💜"); }
    else alert("Hindi pa verified. Buksan ang link sa email mo, tapos pindutin ulit ito.");
  });

  // replace old nav / filter / bell buttons (removes their "coming soon" alerts)
  function fresh(selector) {
    return [...document.querySelectorAll(selector)].map(b => { const c = b.cloneNode(true); b.replaceWith(c); return c; });
  }
  fresh(".nav-item").forEach(b => b.addEventListener("click", () => {
    if (b.dataset.page === "create") { openSheet("composeSheet"); $("composeInput").focus(); }
    else showPage(b.dataset.page);
  }));
  const modes = ["foryou", "following", "latest"];
  fresh(".filter").forEach((b, i) => { b.dataset.mode = modes[i]; b.addEventListener("click", () => setFilter(modes[i])); });
  fresh("#notificationBtn").forEach(b => b.addEventListener("click", openNotifs));


  // ---------- phone notifications (habang buhay pa ang app sa background) ----------
  const NKEY = "meflue_notify";
  const notifOn = () => load(NKEY, "on") === "on";
  const canNotify = () => typeof Notification !== "undefined" && Notification.permission === "granted" && notifOn();
  async function pushLocal(title, body, tag) {
    if (!canNotify() || !document.hidden) return;   // kapag nakabukas ang app, badge na lang
    const opts = { body: (body || "").slice(0, 120), icon: "assets/icon-192.png", badge: "assets/icon-192.png", tag: tag || "meflue", renotify: true };
    try {
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg && reg.showNotification) { await reg.showNotification(title, opts); return; }
      new Notification(title, opts);
    } catch (e) { /* hindi pinayagan ng device: okay lang */ }
  }
  let seenNotifIds = null, chatLastAt = null;
  function alertNewNotifs(arr) {
    if (!seenNotifIds) { seenNotifIds = new Set(arr.map(n => n.id)); return; }
    arr.forEach(n => {
      if (seenNotifIds.has(n.id)) return;
      seenNotifIds.add(n.id);
      if (n.read) return;
      const v = cloudNotif(n);
      pushLocal("MEFLUE", v.text, "n_" + n.id);
    });
  }
  function alertNewChats(arr) {
    const me = cloud() && cloud().uid();
    if (!chatLastAt) { chatLastAt = {}; arr.forEach(c => { chatLastAt[c.id] = c.lastAt; }); return; }
    arr.forEach(c => {
      const prev = chatLastAt[c.id] || 0;
      chatLastAt[c.id] = c.lastAt;
      if (c.lastAt <= prev || !c.lastFrom || c.lastFrom === me) return;
      const u = usersByUid[c.other] || {};
      pushLocal(u.displayName || u.username || "New message", c.lastMessage, "c_" + c.id);
    });
  }

  // Settings: button para i-on ang phone notifications
  (function notifSetting() {
    const anchor = $("soundSeg");
    if (!anchor) return;
    const h = createElement("h3", "", "Phone notifications");
    const note = createElement("p", "", "");
    note.style.cssText = "margin:6px 0 10px;opacity:.75;font-size:.9rem";
    const btn = createElement("button", "post-btn", ""); btn.type = "button";
    anchor.after(h, note, btn);
    function paintSetting() {
      if (typeof Notification === "undefined") { note.textContent = "Hindi supported ng browser/device na ito."; btn.hidden = true; return; }
      btn.hidden = false;
      if (Notification.permission === "denied") {
        note.textContent = "Naka-block. I-allow sa Chrome: ⋮ → Settings → Site settings → Notifications → MEFLUE.";
        btn.hidden = true;
      } else if (Notification.permission === "granted") {
        note.textContent = notifOn()
          ? "On ✓ — makakatanggap ka ng notification kapag may message, like, comment o follow habang nasa background ang app."
          : "Naka-off.";
        btn.textContent = notifOn() ? "Turn off" : "Turn on";
      } else {
        note.textContent = "I-on para may notification ka kahit nasa ibang app ka.";
        btn.textContent = "🔔 Enable notifications";
      }
    }
    btn.addEventListener("click", async () => {
      if (Notification.permission === "granted") { save(NKEY, notifOn() ? "off" : "on"); paintSetting(); return; }
      const r = await Notification.requestPermission();
      if (r === "granted") { save(NKEY, "on"); pushLocal("MEFLUE", "Naka-on na ang notifications! 💜", "test"); }
      paintSetting();
    });
    paintSetting();
  })();

  // ---------- profile ----------
  const _renderProfile = renderProfile;
  renderProfile = function () {
    _renderProfile();
    const av = $("profileAvatar");
    const myPhoto = safePhoto(profileData.photo);
    if (myPhoto) {
      av.classList.add("has-photo"); av.style.backgroundImage = `url(${myPhoto})`; av.textContent = "";
    } else { av.classList.remove("has-photo"); av.style.backgroundImage = ""; }
    const stats = document.querySelectorAll(".profile-stats .stat-item strong");
    if (stats[1]) stats[1].textContent = cloud() ? followersCount : 0;
    if (stats[2]) stats[2].textContent = following.length;
    $("currentUsername").textContent = profileData.displayName;
  };

  const photoInput = $("photoInput");
  $("profileAvatar").addEventListener("click", () => photoInput.click());
  photoInput.addEventListener("change", () => {
    const file = photoInput.files[0]; if (!file) return;
    if (!file.type.startsWith("image/")) { alert("Please choose an image."); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
        const side = Math.min(img.width, img.height);
        c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, S, S);
        let q = 0.85, data = c.toDataURL("image/jpeg", q);
        while (data.length > 120000 && q > 0.3) { q -= 0.15; data = c.toDataURL("image/jpeg", q); }
        profileData.photo = data;
        saveProfile(); log("📷", "You updated your profile photo"); refresh();
      };
      img.onerror = () => alert("Could not read that image.");
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    photoInput.value = "";
  });

  $("logoutBtn").addEventListener("click", () => {
    if (!confirm("Log out of MEFLUE?")) return;
    if (cloud()) { cloud().signOut(); return; }
    feedScreen.hidden = true; authScreen.hidden = false;
    passwordInput.value = ""; showPage("home");
  });

  // after login
  authForm.addEventListener("submit", () => setTimeout(() => {
    if (feedScreen.hidden) return;
    loginName = activeUsername;
    const alias = load("meflue_alias", {})[loginName];
    if (alias) activeUsername = alias;
    showPage("home"); setFilter("foryou"); refresh();
  }, 0));

  // ---------- settings ----------
  const sysDark = window.matchMedia("(prefers-color-scheme: dark)");
  function applyTheme() {
    const pref = load("meflue_theme", "dark");
    const t = pref === "system" ? (sysDark.matches ? "dark" : "light") : pref;
    document.documentElement.dataset.theme = t;
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = t === "light" ? "#f6f3fb" : "#100d18";
    document.querySelectorAll("#themeSeg button").forEach(b => b.classList.toggle("active", b.dataset.theme === pref));
  }
  if (sysDark.addEventListener) sysDark.addEventListener("change", applyTheme);
  document.querySelectorAll("#themeSeg button").forEach(b =>
    b.addEventListener("click", () => { save("meflue_theme", b.dataset.theme); applyTheme(); }));
  applyTheme();

  $("settingsBtn").addEventListener("click", () => { $("newUsername").value = activeUsername; showPage("settings"); });
  $("settingsBack").addEventListener("click", () => showPage("profile"));

  $("usernameForm").addEventListener("submit", e => {
    e.preventDefault();
    if (cloud()) { alert("Changing username for online accounts is coming soon."); return; }
    const n = $("newUsername").value.trim();
    const old = activeUsername;
    if (!n || n === old) return;
    if (posts.some(p => p.username === n)) { alert("That username is already used."); return; }
    posts.forEach(p => {
      if (p.username === old) p.username = n;
      p.comments.forEach(c => { if (c.username === old) c.username = n; });
    });
    following = following.map(x => (x === old ? n : x));
    save("meflue_following", following);
    const alias = load("meflue_alias", {});
    alias[loginName || old] = n; save("meflue_alias", alias);
    activeUsername = n;
    savePosts(); log("✏️", "You changed your username to " + n);
    refresh(); alert("Username updated!");
  });

  $("resetBtn").addEventListener("click", () => {
    if (!confirm("This deletes all posts, profile and settings on this device. Continue?")) return;
    localStorage.clear(); location.reload();
  });

  window.MEFLUE = {
    setPosts(arr) { posts.length = 0; arr.forEach(p => posts.push(p)); refresh(); },
    afterLogin() { showPage("home"); setFilter("foryou"); refresh(); },
    refresh,
    setUsers(map) { usersByUid = map || {}; refresh(); },
    setFollowing(arr) { following = Array.isArray(arr) ? arr : []; refresh(); },
    setFollowers(n) { followersCount = Number(n) || 0; refresh(); },
    setVerified(v) { verified = !!v; updateVerifyBanner(); },
    setNotifs(arr) {
      notifs = (arr || []).sort((a, b) => b.ts - a.ts);
      alertNewNotifs(notifs);
      updateBadge();
      if (!$("notifSheet").hidden) fillList($("notifList"));
      if (visible("activityPage")) renderActivity();
    },
    setChats(arr) {
      chats = arr || [];
      alertNewChats(chats);
      updateBadge();
      if (visible("messagesPage")) renderMessages();
    },
    reset() { verified = true; updateVerifyBanner(); closeChat(true); usersByUid = {}; following = []; followersCount = 0; notifs = []; chats = []; seenNotifIds = null; chatLastAt = null; updateBadge(); }
  };

  updateBadge();
})();
