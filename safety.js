/* MEFLUE v3.8: safety tools. Report post, block / unblock users (hidden everywhere), and Terms / Privacy links on the sign-up form.
   Blocked users are stored in Firestore (collection "blocks"), so the block follows the account to every device. */
(function () {
  "use strict";
  const M = window.MEFLUE;
  if (!M || !M.api) return;
  const A = M.api, $ = id => document.getElementById(id);
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
  const cloud = () => (window.cloud && window.cloud.ready ? window.cloud : null);

  // ------------------------------------------------------------ hide blocked users everywhere
  let blocked = new Set();
  const raw = { setPosts: null, setStories: null, setNotifs: null, setChats: null };
  const who = {
    setPosts: p => p.uid, setStories: s => s.uid, setNotifs: n => n.from, setChats: c => c.other
  };
  const orig = {};
  Object.keys(raw).forEach(k => {
    orig[k] = M[k];
    if (typeof orig[k] !== "function") return;
    M[k] = arr => { raw[k] = arr || []; apply(k); };
  });
  function apply(k) {
    if (raw[k] === null) return;
    orig[k].call(M, raw[k].filter(x => !blocked.has(who[k](x))));
  }
  const origReset = M.reset;
  M.reset = function () { blocked = new Set(); Object.keys(raw).forEach(k => { raw[k] = null; }); changed(); return origReset.apply(M, arguments); };
  const listeners = [];
  function changed() { listeners.forEach(f => { try { f(); } catch (e) { /* ignore */ } }); }
  M.setBlocked = arr => {
    blocked = new Set((arr || []).filter(Boolean));
    Object.keys(raw).forEach(apply);
    changed();
  };

  // ------------------------------------------------------------ styles
  const css = el("style");
  css.textContent = `
  .post-more{margin-left:6px;width:34px;height:34px;border:0;background:none;color:var(--text,#fff);border-radius:50%;display:inline-grid;place-items:center;cursor:pointer;flex:none}
  .post-more svg{width:22px;height:22px;fill:currentColor}
  #postMenu{position:fixed;z-index:1300;min-width:210px;background:var(--m-card,#1c1728);border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:6px;box-shadow:0 14px 34px rgba(0,0,0,.5)}
  #postMenu[hidden]{display:none}
  #postMenu button{display:block;width:100%;padding:12px 14px;border:0;background:none;color:var(--text,#fff);font-size:.98rem;border-radius:12px;text-align:left;cursor:pointer}
  #postMenu button:hover,#postMenu button:active{background:rgba(168,85,247,.16)}
  #postMenu button.danger{color:#ff6b6b}
  #rptDlg{position:fixed;inset:0;z-index:1400;display:grid;place-items:center;background:rgba(0,0,0,.6);padding:18px}
  #rptDlg[hidden]{display:none}
  #rptDlg .rd-box{width:100%;max-width:380px;background:var(--m-card,#1c1728);color:var(--text,#fff);border-radius:20px;padding:20px;max-height:90vh;overflow:auto}
  #rptDlg h3{margin:0 0 4px;font-size:1.15rem}
  #rptDlg p{margin:0 0 12px;opacity:.75;font-size:.9rem}
  #rptDlg label{display:flex;gap:10px;align-items:center;padding:10px 6px;border-bottom:1px solid rgba(255,255,255,.08);cursor:pointer}
  #rptDlg .rd-block{margin-top:10px;border:0}
  #rptDlg .rd-row{display:flex;gap:10px;margin-top:16px}
  #rptDlg .rd-row button{flex:1;padding:12px 0;border-radius:12px;border:0;font-weight:700;cursor:pointer;font-size:1rem}
  #rptDlg .rd-cancel{background:rgba(255,255,255,.1);color:inherit}
  #rptDlg .rd-send{background:#a855f7;color:#fff}
  #rptDlg .rd-send:disabled{opacity:.5}
  .r-more-menu svg{width:28px;height:28px;fill:currentColor;filter:drop-shadow(0 1px 4px rgba(0,0,0,.6))}
  .auth-legal{margin:14px 0 0;font-size:.8rem;line-height:1.4;opacity:.75;text-align:center}
  .auth-legal a{color:#b98cff}
  `;
  document.head.append(css);

  // ------------------------------------------------------------ helpers
  const dname = (uid, un) => { const u = A.users()[uid] || {}; return u.displayName || u.username || un || "this user"; };
  function needOnline() {
    const c = cloud();
    if (!c) { alert("Please log in online first."); return null; }
    if (!c.emailVerified()) { alert("Please verify your email first (Settings > Email verification)."); return null; }
    return c;
  }
  async function doBlock(post) {
    const c = needOnline(); if (!c) return false;
    if (!confirm("Block " + dname(post.uid, post.username) + "?\n\nYou will no longer see their posts, stories or messages. You can unblock anytime in Settings > Privacy and security.")) return false;
    await c.block(post.uid);
    return true;
  }

  // ------------------------------------------------------------ report dialog
  const dlg = el("div"); dlg.id = "rptDlg"; dlg.hidden = true; document.body.append(dlg);
  const REASONS = ["Spam or scam", "Harassment or hate", "Nudity or sexual content", "Violence or dangerous content", "Pretending to be someone else", "Something else"];
  function openReport(post) {
    const c = needOnline(); if (!c) return;
    dlg.replaceChildren();
    const box = el("div", "rd-box");
    box.append(el("h3", "", "Report post"), el("p", "", "Why are you reporting this post? Your report is private."));
    REASONS.forEach((r, i) => {
      const l = el("label"); const rd = el("input"); rd.type = "radio"; rd.name = "rptReason"; rd.value = r; if (i === 0) rd.checked = true;
      l.append(rd, document.createTextNode(r)); box.append(l);
    });
    const bl = el("label", "rd-block"); const cb = el("input"); cb.type = "checkbox";
    bl.append(cb, document.createTextNode("Also block " + dname(post.uid, post.username))); box.append(bl);
    const row = el("div", "rd-row");
    const cancel = el("button", "rd-cancel", "Cancel"); cancel.type = "button"; cancel.onclick = () => { dlg.hidden = true; };
    const send = el("button", "rd-send", "Send report"); send.type = "button";
    send.onclick = async () => {
      const reason = (box.querySelector("input[name=rptReason]:checked") || {}).value || "Something else";
      send.disabled = true;
      const msg = ("POST " + (post._id || post.id) + " by " + post.uid + " (@" + post.username + ") - " + reason).slice(0, 500);
      const ok = await c.report(msg);
      send.disabled = false;
      if (!ok) return;
      if (cb.checked) await c.block(post.uid);
      dlg.hidden = true;
      alert("Thank you. Your report was sent and we will review it.");
    };
    row.append(cancel, send); box.append(row); dlg.append(box); dlg.hidden = false;
  }
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.hidden = true; });

  // ------------------------------------------------------------ post menu (the "⋯" on each post)
  const menu = el("div"); menu.id = "postMenu"; menu.hidden = true; document.body.append(menu);
  function closeMenu() { menu.hidden = true; }
  function openMenu(post, anchor) {
    menu.replaceChildren();
    const rep = el("button", "", "Report post"); rep.type = "button"; rep.onclick = () => { closeMenu(); openReport(post); };
    const blk = el("button", "danger", "Block " + dname(post.uid, post.username)); blk.type = "button"; blk.onclick = () => { closeMenu(); doBlock(post); };
    menu.append(rep, blk);
    const r = anchor.getBoundingClientRect();
    menu.hidden = false;
    const w = menu.offsetWidth || 220;
    menu.style.top = Math.min(window.innerHeight - 130, r.bottom + 6) + "px";
    menu.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + "px";
  }
  document.addEventListener("click", e => { if (!menu.hidden && !menu.contains(e.target) && !e.target.closest(".post-more,.r-more-menu")) closeMenu(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeMenu(); dlg.hidden = true; } });
  window.addEventListener("scroll", closeMenu, { passive: true, capture: true });

  const DOTS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
  M.safety = {
    isBlocked: uid => blocked.has(uid),
    blockedList: () => [...blocked],
    onChange: f => listeners.push(f),
    openMenu,
    // button factory used by posts and reels
    menuButton(post, cls) {
      const b = el("button", cls || "post-more"); b.type = "button"; b.setAttribute("aria-label", "More options"); b.innerHTML = DOTS;
      b.addEventListener("click", e => { e.stopPropagation(); menu.hidden ? openMenu(post, b) : closeMenu(); });
      return b;
    },
    async unblock(uid) { const c = cloud(); if (!c) return; await c.unblock(uid); }
  };

  // ------------------------------------------------------------ Terms and Privacy under the sign-up form
  const form = $("authForm");
  if (form && !form.parentElement.querySelector(".auth-legal")) {
    const p = el("p", "auth-legal");
    p.append(document.createTextNode("By continuing you agree to our "));
    const a1 = el("a", "", "Terms of Use"); a1.href = "terms.html"; a1.target = "_blank"; a1.rel = "noopener";
    const a2 = el("a", "", "Privacy Policy"); a2.href = "privacy.html"; a2.target = "_blank"; a2.rel = "noopener";
    p.append(a1, document.createTextNode(" and "), a2, document.createTextNode("."));
    form.after(p);
  }
})();
