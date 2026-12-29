/* MEFLUE back-button behaviour (Android back gesture / browser back), like a native app:
   closes the top layer first (photo, story, sheet, chat, profile of another user), then returns to Home,
   and only leaves the app when you are already on Home. */
(function () {
  "use strict";
  const M = window.MEFLUE;
  if (!M || !M.api || !window.history || !history.pushState) return;
  const A = M.api, $ = id => document.getElementById(id);
  const open = id => { const e = $(id); return !!e && !e.hidden; };
  const feedOn = () => { const f = $("feedScreen"); return !!f && !f.hidden; };

  function curPage() {
    if (!feedOn()) return null;
    return Object.keys(M.pages).find(k => open(M.pages[k])) || "home";
  }
  // layers above the current page, top-most first
  function layers() {
    const out = [];
    if (document.querySelector(".lightbox")) out.push("lightbox");
    if ($("storyView")) out.push("story");
    if ($("storyMake")) out.push("storyMake");
    if (open("composeSheet")) out.push("compose");
    if (open("notifSheet")) out.push("notif");
    if (open("chatView")) out.push("chat");
    if (open("pfViewer")) out.push("pfv");
    if (open("adminPage")) out.push("admin");
    if (open("userPage")) out.push("user");
    return out;
  }
  const depth = () => (feedOn() ? layers().length + (curPage() && curPage() !== "home" ? 1 : 0) : 0);

  let pushed = 0, ignore = false, pageBeforeChat = "home", chatWasOpen = false, raf = 0;

  function reconcile() {
    raf = 0;
    const chatNow = open("chatView");
    if (chatNow && !chatWasOpen) pageBeforeChat = (curPage() && curPage() !== "messages") ? curPage() : (pageBeforeChat || "home");
    chatWasOpen = chatNow;
    const want = depth();
    while (pushed < want) { history.pushState({ meflue: pushed + 1 }, ""); pushed++; }
    if (pushed > want) {
      const n = pushed - want;
      pushed = want;
      ignore = true;
      history.go(-n);
      setTimeout(() => { ignore = false; }, 400);
    }
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(reconcile); };

  function closeTop() {
    const l = layers();
    if (l[0] === "lightbox") { const b = document.querySelector(".lightbox button"); if (b) b.click(); else document.querySelector(".lightbox").remove(); return; }
    if (l[0] === "story") { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); const s = $("storyView"); if (s) s.remove(), (document.body.style.overflow = ""); return; }
    if (l[0] === "storyMake") { const b = document.querySelector("#storyMake .sm-act button"); if (b) b.click(); return; }
    if (l[0] === "compose") { const b = document.querySelector('[data-close="composeSheet"]'); if (b) b.click(); return; }
    if (l[0] === "notif") { const b = $("markReadBtn"); if (b) b.click(); return; }
    if (l[0] === "chat") {
      const back = document.querySelector("#chatView .chat-head button");
      if (back) back.click();                      // closes the chat (and shows Messages)
      A.showPage(pageBeforeChat || "home");        // ...then return to where the chat was opened from
      return;
    }
    if (l[0] === "admin") { const b = document.querySelector("#adminPage .ad-back"); if (b) b.click(); return; }
    if (l[0] === "pfv") { const b = document.querySelector("#pfViewer .pfv-back"); if (b) b.click(); return; }
    if (l[0] === "user") { const b = document.querySelector("#userPage .u-back"); if (b) b.click(); return; }
    const p = curPage();
    if (p && p !== "home") A.showPage("home");
  }

  window.addEventListener("popstate", () => {
    if (ignore) { ignore = false; return; }
    if (pushed > 0) { pushed--; closeTop(); }
    schedule();
  });

  new MutationObserver(schedule).observe(document.body, {
    subtree: true, childList: true, attributes: true, attributeFilter: ["hidden"]
  });
  schedule();
})();