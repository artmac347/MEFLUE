/* MEFLUE V2 - working buttons: profile photo, compose, notifications,
   explore, activity, follow, filters, delete, logout */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { alert("Storage is full on this device."); } };

  let following = load("meflue_following", []);
  let activity = load("meflue_activity", [{ id: 1, icon: "🎉", text: "Welcome to MEFLUE! Share your first post.", ts: Date.now(), read: false }]);
  let filterMode = "foryou";
  let loginName = "";
  let exploreQuery = "";
  const openComments = new Set();
  const cloud = () => (window.cloud && window.cloud.ready ? window.cloud : null);
  let usersByUid = {};
  let followersCount = 0;
  let notifs = [];
  let chats = [];
  let freshIds = new Set();
  let notifsLoaded = false, chatsLoaded = false, composeImage = "";

  // ---------- tunog ----------
  let audioCtx = null;
  const soundOn = () => load("meflue_sound", true) !== false;
  function unlockAudio() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
    } catch (e) { /* ignore */ }
  }
  ["click", "touchstart"].forEach(ev => document.addEventListener(ev, unlockAudio, { passive: true }));
  function beep() {
    if (!soundOn() || !audioCtx) return;
    try {
      const t = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(880, t); o.frequency.setValueAtTime(1175, t + 0.09);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t); o.stop(t + 0.27);
    } catch (e) { /* ignore */ }
  }

  // ---------- litrato sa post: paliitin bago i-upload ----------
  function resizeImage(file, cb) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let k = Math.min(1, 900 / Math.max(img.width, img.height));
        for (let tries = 0; tries < 8; tries++) {
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          let q = 0.8, data = c.toDataURL("image/jpeg", q);
          while (data.length > 140000 && q > 0.35) { q -= 0.1; data = c.toDataURL("image/jpeg", q); }
          if (data.length <= 145000) { cb(data); return; }
          k *= 0.8;
        }
        cb("");
      };
      img.onerror = () => cb("");
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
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

  function log(icon, text) {
    activity.unshift({ id: Date.now() + Math.random(), icon, text, ts: Date.now(), read: false });
    activity = activity.slice(0, 100);
    save("meflue_activity", activity);
    updateBadge();
  }

  function updateBadge() {
    const b = $("notifBadge"); if (!b) return;
    const n = cloud() ? notifs.filter(x => !x.read).length : activity.filter(a => !a.read).length;
    b.hidden = !n; b.textContent = n > 9 ? "9+" : n;
    const total = n + (cloud() ? chats.filter(c => c.unread).length : 0);
    document.title = (total ? "(" + total + ") " : "") + "MEFLUE - Connect & Share";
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

    const imgSrc = safePhoto(post.image);
    if (imgSrc) {
      const pic = createElement("img", "post-img"); pic.src = imgSrc; pic.alt = "Post photo"; pic.loading = "lazy";
      card.append(header, content, pic, actions, area);
    } else card.append(header, content, actions, area);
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
  function notifItem(a) {
    const item = createElement("div", "notif-item" + (a.read ? "" : " unread"));
    const info = createElement("div");
    info.append(createElement("p", "", a.text), createElement("small", "", ago(a.ts)));
    item.append(createElement("span", "notif-icon", a.icon), info);
    return item;
  }
  function fillList(box) {
    box.replaceChildren();
    if (!activity.length) box.append(createElement("div", "no-posts", "Nothing here yet. ✦"));
    activity.slice(0, 40).forEach(a => box.append(notifItem(a)));
  }
  const NICON = { like: "♥", comment: "💬", follow: "➕" };
  function notifText(n) {
    const who = dname(n.from, n.fromName || "Someone");
    if (n.type === "like") return who + " liked your post";
    if (n.type === "comment") return who + " commented on your post" + (n.text ? ": “" + n.text + "”" : "");
    if (n.type === "follow") return who + " started following you";
    return who + " sent you a notification";
  }
  function renderNotifSheet() {
    const box = $("notifList"); box.replaceChildren();
    if (!notifs.length) { box.append(createElement("div", "no-posts", "No notifications yet. ✦")); return; }
    notifs.slice(0, 50).forEach(n => {
      const item = createElement("div", "notif-item" + ((!n.read || freshIds.has(n.id)) ? " unread" : ""));
      const info = createElement("div");
      info.append(createElement("p", "", notifText(n)), createElement("small", "", ago(n.ts)));
      item.append(createElement("span", "notif-icon", NICON[n.type] || "🔔"), info);
      item.style.cursor = "pointer";
      item.addEventListener("click", () => { closeSheet("notifSheet"); openUser(n.from); });
      box.append(item);
    });
  }
  function openNotifs() {
    if (cloud()) {
      const ids = notifs.filter(n => !n.read).map(n => n.id);
      freshIds = new Set(ids);
      renderNotifSheet(); openSheet("notifSheet");
      if (ids.length) cloud().markNotifsRead(ids);
      return;
    }
    fillList($("notifList")); openSheet("notifSheet");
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
    activity = []; save("meflue_activity", activity); updateBadge(); renderActivity();
  });

  // ---------- compose (the + button) ----------
  $("composeInput").addEventListener("input", e => { $("composeCount").textContent = e.target.value.length + " / 500"; });
  $("composeForm").addEventListener("submit", e => {
    e.preventDefault();
    const t = $("composeInput").value.trim(); if (!t) return;
    if (cloud()) cloud().create(t, composeImage);
    else {
      posts.unshift({ id: Date.now(), username: activeUsername, time: "Just now", content: t, likes: 0, liked: false, comments: [], image: composeImage });
      savePosts();
    }
    log("📝", "You published a post");
    composeImage = ""; $("composePreview").hidden = true;
    $("composeInput").value = ""; $("composeCount").textContent = "0 / 500";
    closeSheet("composeSheet"); setFilter("foryou"); showPage("home"); refresh();
  });
  $("composePhotoBtn").addEventListener("click", () => $("composeFile").click());
  $("composeFile").addEventListener("change", e => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) { alert("Please choose an image."); return; }
    resizeImage(f, d => {
      if (!d) { alert("That image is too big. Try another one."); return; }
      composeImage = d; $("composeImg").src = d; $("composePreview").hidden = false;
    });
  });
  $("composeImgRemove").addEventListener("click", () => { composeImage = ""; $("composePreview").hidden = true; });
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
    if (page === "messages" && window.MEFLUE.renderMessages) window.MEFLUE.renderMessages();
    window.scrollTo(0, 0);
  };
  function visible(id) { const el = $(id); return el && !el.hidden; }
  function refresh() {
    renderPosts();
    if (visible("explorePage")) renderExplore();
    if (visible("activityPage")) renderActivity();
    if (visible("profilePage")) renderProfile();
    const mine = document.querySelector(".my-avatar"); if (mine) paint(mine, activeUsername, cloud() ? cloud().uid() : null);
    updateBadge();
    if (openUid && $("userSheet") && !$("userSheet").hidden) renderUserSheet();
  }

  // ---------- profile ng ibang user ----------
  let openUid = null;
  const countsCache = {};

  function ensureUserSheet() {
    let s = $("userSheet");
    if (s) return s;
    s = createElement("div", "sheet"); s.id = "userSheet"; s.hidden = true;
    const bd = createElement("div", "sheet-backdrop");
    bd.addEventListener("click", () => { openUid = null; closeSheet("userSheet"); });
    const panel = createElement("div", "sheet-panel"); panel.id = "userSheetPanel";
    s.append(bd, panel);
    document.getElementById("feedScreen").append(s);
    return s;
  }

  function openUser(uid) {
    const c = cloud();
    if (!c || !uid) return;
    if (uid === c.uid()) { showPage("profile"); return; }
    ensureUserSheet();
    openUid = uid;
    renderUserSheet();
    openSheet("userSheet");
    loadCounts(uid);
  }

  async function loadCounts(uid) {
    const c = cloud();
    if (!c) return;
    try { countsCache[uid] = await c.counts(uid); } catch (e) { countsCache[uid] = null; }
    if (openUid === uid) renderUserSheet();
  }

  function renderUserSheet() {
    const panel = $("userSheetPanel");
    const uid = openUid;
    const u = usersByUid[uid] || {};
    const name = u.displayName || u.username || "User";
    panel.replaceChildren();
    panel.append(createElement("div", "sheet-handle"));

    const top = createElement("div", "person-row");
    const av = createElement("div", "avatar");
    av.style.width = av.style.height = "64px";
    paint(av, u.username || name, uid);
    const info = createElement("div");
    info.append(createElement("strong", "", name), createElement("p", "", "@" + (u.username || name)));
    const msg = createElement("button", "follow-btn", "💬"); msg.type = "button"; msg.style.marginLeft = "8px";
    msg.addEventListener("click", () => {
      openUid = null; closeSheet("userSheet");
      if (window.MEFLUE.openChat) window.MEFLUE.openChat(uid);
    });
    top.append(av, info, followBtn(u.username || name, uid), msg);
    panel.append(top);

    panel.append(createElement("p", "profile-bio", u.bio || ""));

    const cnt = countsCache[uid];
    const postsOf = posts.filter(p => p.uid === uid);
    const stats = createElement("div", "profile-stats");
    [["Posts", postsOf.length], ["Followers", cnt ? cnt.followers : "…"], ["Following", cnt ? cnt.following : "…"]].forEach(([l, v]) => {
      const it = createElement("div", "stat-item");
      it.append(createElement("strong", "", String(v)), createElement("span", "", l));
      stats.append(it);
    });
    panel.append(stats);

    const box = createElement("div", "my-posts-container");
    if (!postsOf.length) box.append(createElement("div", "no-posts", "No posts yet."));
    postsOf.slice(0, 20).forEach(p => {
      const item = createElement("article", "my-post-item");
      item.append(createElement("p", "", p.content),
        createElement("small", "", `♥ ${p.likes} Likes  •  ${p.comments.length} Comments`));
      box.append(item);
    });
    panel.append(box);

    const close = createElement("button", "link-btn", "Close");
    close.type = "button";
    close.addEventListener("click", () => { openUid = null; closeSheet("userSheet"); });
    panel.append(close);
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

  function applySound() {
    const on = soundOn();
    document.querySelectorAll("#soundSeg button").forEach(b => b.classList.toggle("active", (b.dataset.sound === "on") === on));
  }
  document.querySelectorAll("#soundSeg button").forEach(b => b.addEventListener("click", () => {
    save("meflue_sound", b.dataset.sound === "on"); applySound(); unlockAudio();
    if (b.dataset.sound === "on") beep();
  }));
  applySound();

  $("settingsBtn").addEventListener("click", () => { $("newUsername").value = cloud() ? profileData.displayName : activeUsername; showPage("settings"); });
  $("settingsBack").addEventListener("click", () => showPage("profile"));

  $("usernameForm").addEventListener("submit", e => {
    e.preventDefault();
    if (cloud()) {
      const nm = $("newUsername").value.trim().slice(0, 30);
      if (!nm) return;
      profileData.displayName = nm;
      saveProfile(); log("✏️", "You changed your name to " + nm);
      alert("Name updated!"); return;
    }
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
    setNotifs(a) {
      const before = notifs.filter(n => !n.read).length;
      notifs = (a || []).sort((x, y) => y.ts - x.ts);
      if (notifsLoaded && notifs.filter(n => !n.read).length > before) beep();
      notifsLoaded = true;
      updateBadge();
      if ($("notifSheet") && !$("notifSheet").hidden) renderNotifSheet();
    },
    setChats(a) {
      const prev = new Map(chats.filter(c => c.unread).map(c => [c.id, c.ts]));
      chats = a || [];
      if (chatsLoaded && chats.some(c => c.unread && prev.get(c.id) !== c.ts)) beep();
      chatsLoaded = true;
      updateBadge();
      if (window.MEFLUE.onChats) window.MEFLUE.onChats(chats);
    },
    getChats: () => chats,
    users: () => usersByUid,
    paint, ago, openUser,
    showPage: p => showPage(p),
    reset() {
      usersByUid = {}; following = []; followersCount = 0; notifs = []; chats = [];
      notifsLoaded = false; chatsLoaded = false;
      updateBadge();
      if (window.MEFLUE.closeChat) window.MEFLUE.closeChat();
      if (window.MEFLUE.onChats) window.MEFLUE.onChats([]);
    }
  };

  updateBadge();
})();
