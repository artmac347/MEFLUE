/* MEFLUE settings: grouped, collapsible menu (Account, Privacy and security, Preferences, Help and support, Data).
   Re-uses the existing controls (theme, sound, notifications, display name, app lock, reset) by moving them into the new layout. */
(function () {
  "use strict";
  const M = window.MEFLUE, page = document.getElementById("settingsPage");
  if (!M || !M.api || !page) return;
  const A = M.api, $ = id => document.getElementById(id);
  const cloud = () => (window.cloud && window.cloud.ready ? window.cloud : null);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const VERSION = "3.2";

  // ---------- icons (own line-art set) ----------
  const P = {
    user: '<path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.4 0-8 2.2-8 5v1.2c0 .5.3.8.8.8h14.4c.5 0 .8-.3.8-.8V19c0-2.8-3.6-5-8-5z"/>',
    edit: '<path d="M3 17.3V21h3.7l10.9-10.9-3.7-3.7zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7z"/>',
    mail: '<path d="M3 5h18a1 1 0 0 1 1 1v.5l-10 6.2L2 6.5V6a1 1 0 0 1 1-1zM2 8.8l10 6.2 10-6.2V18a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/>',
    key: '<path d="M7 14a5 5 0 1 1 4.9-6H22v4h-2v3h-3v-3h-5.1A5 5 0 0 1 7 14zm0-7a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>',
    out: '<path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5v-2H5V5h5zm7.6 4.6L16.2 9l2 2H9v2h9.2l-2 2 1.4 1.4L22 12z"/>',
    shield: '<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/>',
    lock: '<path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2zm-7-2a2 2 0 0 1 4 0v2h-4z"/>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>',
    sound: '<path d="M3 9v6h4l5 4V5L7 9zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z"/>',
    bell: '<path d="M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22zm7-6.5V11a7 7 0 0 0-5.5-6.8V3.5a1.5 1.5 0 0 0-3 0v.7A7 7 0 0 0 5 11v4.5l-1.7 1.7c-.3.3-.1.8.3.8h16.8c.4 0 .6-.5.3-.8z"/>',
    sliders: '<path d="M4 7h9V5h2v2h5v2h-5v2h-2V9H4zm0 8h5v-2h2v2h9v2H11v2H9v-2H4z"/>',
    help: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 15v-2h2v2zm3.1-6.2-.9.9c-.5.5-.7.9-.7 1.8h-2v-.5c0-.8.3-1.5.9-2.1l1.2-1.2c.3-.3.5-.7.5-1.1a1.9 1.9 0 0 0-3.8 0H8a4 4 0 0 1 8 0c0 .9-.4 1.7-.9 2.2z"/>',
    flag: '<path d="M5 2h2v20H5zm4 2h11l-2.5 4.5L20 13H9z"/>',
    doc: '<path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm8 1.5V8h4.5zM8 12h8v2H8zm0 4h8v2H8z"/>',
    info: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2zm0-8h-2V7h2z"/>',
    data: '<path d="M12 3C7 3 3 4.8 3 7v10c0 2.2 4 4 9 4s9-1.8 9-4V7c0-2.2-4-4-9-4zm0 2c4.4 0 7 1.3 7 2s-2.6 2-7 2-7-1.3-7-2 2.6-2 7-2zm0 14c-4.4 0-7-1.3-7-2v-2.3C6.6 15.6 9.1 16 12 16s5.4-.4 7-1.3V17c0 .7-2.6 2-7 2z"/>',
    trash: '<path d="M9 3h6l1 1.5h4v2H4v-2h4zM5.5 8h13l-1 12.2a1.5 1.5 0 0 1-1.5 1.3H8a1.5 1.5 0 0 1-1.5-1.3z"/>',
    gear: '<path fill-rule="evenodd" d="M19.4 13a7.7 7.7 0 0 0 0-2l2-1.6a.5.5 0 0 0 .1-.6l-1.9-3.3a.5.5 0 0 0-.6-.2l-2.4 1a7.4 7.4 0 0 0-1.7-1l-.4-2.5a.5.5 0 0 0-.5-.4h-3.8a.5.5 0 0 0-.5.4l-.4 2.5c-.6.2-1.2.6-1.7 1l-2.4-1a.5.5 0 0 0-.6.2L2.6 8.8a.5.5 0 0 0 .1.6l2 1.6a7.7 7.7 0 0 0 0 2l-2 1.6a.5.5 0 0 0-.1.6l1.9 3.3c.1.2.4.3.6.2l2.4-1c.5.4 1.1.8 1.7 1l.4 2.5c0 .2.2.4.5.4h3.8c.3 0 .5-.2.5-.4l.4-2.5c.6-.2 1.2-.6 1.7-1l2.4 1c.2.1.5 0 .6-.2l1.9-3.3a.5.5 0 0 0-.1-.6zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>',
    chev: '<path d="M8.6 5.6 7.2 7l5 5-5 5 1.4 1.4L15 12z"/>'
  };
  function icon(n, cls) {
    const w = document.createElement("span"); w.className = "st-ic" + (cls ? " " + cls : "");
    w.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || "") + "</svg>";
    return w;
  }

  // ---------- CSS ----------
  const css = el("style");
  css.textContent = `
  #settingsPage .st-legacy{display:none}
  .st-ic{display:inline-flex;flex:none;align-items:center;justify-content:center}
  .st-ic svg{width:100%;height:100%;fill:currentColor}
  .st-card{display:flex;align-items:center;gap:14px;padding:14px;margin:6px 0 14px;border-radius:18px;background:var(--m-card,#1a1727);
    border:1px solid var(--m-line,#2a2640);cursor:pointer;color:var(--m-txt,#f3f0fb)}
  .st-card>.st-ic{width:18px;height:18px;margin-left:auto;color:var(--m-dim,#9a94b3)}
  .st-card .avatar{width:56px;height:56px;flex:none;font-size:1.4rem}
  .st-card strong{display:block;font-size:1.1rem}.st-card small{color:var(--m-dim,#9a94b3)}
  .st-group{border-radius:18px;background:var(--m-card,#1a1727);border:1px solid var(--m-line,#2a2640);margin-bottom:12px;overflow:hidden;color:var(--m-txt,#f3f0fb)}
  .st-gh{display:flex;align-items:center;gap:14px;width:100%;padding:15px 16px;border:0;background:none;color:inherit;font-size:1.05rem;font-weight:700;text-align:left;cursor:pointer}
  .st-gh .st-ic{width:26px;height:26px;color:var(--m-pur,#8b3ff0)}
  .st-gh .st-ch{margin-left:auto;transition:transform .2s;color:var(--m-dim,#9a94b3)}
  .st-group.open .st-gh .st-ch{transform:rotate(180deg)}
  .st-ch svg{transform:rotate(90deg)}
  .st-body{display:none;border-top:1px solid var(--m-line,#2a2640)}
  .st-group.open .st-body{display:block}
  .st-row{border-bottom:1px solid var(--m-line,#2a2640)}.st-row:last-child{border-bottom:0}
  .st-rh{display:flex;align-items:center;gap:14px;width:100%;padding:13px 16px 13px 22px;border:0;background:none;color:inherit;font-size:1rem;font-weight:600;text-align:left;cursor:pointer}
  .st-rh:hover{background:var(--m-in,#221e33)}
  .st-rh .st-ic{width:24px;height:24px;color:var(--m-txt,#f3f0fb);opacity:.9}
  .st-rh .st-sub{display:block;font-size:.78rem;font-weight:500;color:var(--m-dim,#9a94b3);margin-top:2px}
  .st-rh .st-rr{margin-left:auto;color:var(--m-dim,#9a94b3);display:flex;align-items:center}
  .st-rh .st-rr .st-ic{width:18px;height:18px;opacity:.7}
  .st-row.open .st-rh .st-rr .st-ic{transform:rotate(90deg)}
  .st-row.danger .st-rh,.st-row.danger .st-rh .st-ic{color:#ff6b7a}
  .st-panel{display:none;padding:4px 18px 18px 22px;font-size:.92rem;line-height:1.5}
  .st-row.open .st-panel{display:block}
  .st-panel p{margin:6px 0 10px;color:var(--m-dim,#9a94b3)}
  .st-panel ul{margin:6px 0 4px 18px;padding:0;color:var(--m-dim,#9a94b3)}.st-panel li{margin:5px 0}
  .st-panel textarea{width:100%;box-sizing:border-box;min-height:100px;padding:12px;border-radius:12px;border:1px solid var(--m-line,#2a2640);
    background:var(--m-in,#221e33);color:var(--m-txt,#f3f0fb);font:inherit;resize:vertical;margin-bottom:10px}
  .st-panel .post-btn{margin-right:8px}
  .st-status{display:inline-block;padding:3px 10px;border-radius:999px;font-size:.8rem;font-weight:700;background:rgba(255,184,0,.18);color:#ffb800}
  .st-status.ok{background:rgba(46,204,113,.18);color:#2ecc71}
  .st-panel h3{display:none}
  .btn-spin{opacity:.85;pointer-events:none}
  .btn-spin::before{content:"";display:inline-block;width:14px;height:14px;margin-right:8px;border:2px solid rgba(255,255,255,.4);border-top-color:#fff;border-radius:50%;animation:btnSpin .7s linear infinite;vertical-align:-2px}
  @keyframes btnSpin{to{transform:rotate(360deg)}}
  `;
  document.head.append(css);

  // ---------- grab existing controls (before the old layout is removed) ----------
  const h3 = txt => [...page.querySelectorAll("h3")].find(h => h.textContent.trim() === txt);
  const next = n => n && n.nextElementSibling;
  const hNotif = h3("Phone notifications"), hLock = h3("App lock");
  const notifNodes = hNotif ? [next(hNotif), next(next(hNotif))].filter(Boolean) : [];
  const lockNode = hLock ? next(hLock) : null;
  const themeSeg = $("themeSeg"), soundSeg = $("soundSeg"), userForm = $("usernameForm"), resetBtn = $("resetBtn");
  const head = page.querySelector(".page-head");

  // old layout -> hidden holder (keeps nodes alive for other scripts)
  const legacy = el("div", "st-legacy");
  [...page.children].forEach(c => { if (c !== head) legacy.append(c); });
  page.append(legacy);
  // after moving, take the controls out of the hidden holder
  const take = node => node && node.parentNode && node.parentNode.removeChild(node);

  // ---------- builders ----------
  function group(ic, title, open) {
    const g = el("div", "st-group" + (open ? " open" : ""));
    const h = el("button", "st-gh"); h.type = "button";
    const chev = icon("chev", "st-ch");
    h.append(icon(ic), el("span", "", title), chev);
    h.onclick = () => g.classList.toggle("open");
    const body = el("div", "st-body"); g.append(h, body);
    g.add = r => { body.append(r); return g; };
    return g;
  }
  function row(ic, label, o) {
    o = o || {};
    const r = el("div", "st-row" + (o.danger ? " danger" : ""));
    const b = el("button", "st-rh"); b.type = "button";
    const t = el("span", ""); t.append(document.createTextNode(label));
    if (o.sub != null) { const s = el("span", "st-sub", o.sub); t.append(s); r.sub = s; }
    const rr = el("span", "st-rr"); rr.append(icon("chev"));
    b.append(icon(ic), t, rr); r.append(b);
    if (o.panel) {
      const p = el("div", "st-panel"); p.append(...[].concat(o.panel)); r.append(p);
      b.onclick = () => { r.classList.toggle("open"); if (o.onOpen && r.classList.contains("open")) o.onOpen(); };
    } else {
      rr.hidden = !!o.noChev;
      b.onclick = o.onClick || null;
    }
    return r;
  }
  const btn = (txt, fn, cls) => { const b = el("button", cls || "post-btn", txt); b.type = "button"; b.onclick = fn; return b; };

  // ---------- profile card ----------
  const card = el("div", "st-card");
  const cAv = el("div", "avatar"), cInfo = el("div"), cName = el("strong", "", "Your profile"), cSub = el("small", "", "View and edit your profile");
  cInfo.append(cName, cSub); card.append(cAv, cInfo, icon("chev"));
  card.onclick = () => A.showPage("profile");
  function paintCard() {
    const me = A.me(), uid = cloud() ? cloud().uid() : null;
    cName.textContent = (me.profile && me.profile.displayName) || me.name || "Your profile";
    cSub.textContent = "@" + (me.name || "user");
    A.paint(cAv, me.name || "?", uid);
  }

  // ---------- ACCOUNT ----------
  const gAccount = group("user", "Account", true);
  gAccount.add(row("edit", "Edit profile", { sub: "Photo, name and bio", onClick: () => { A.showPage("profile"); setTimeout(() => { const b = $("editProfileBtn"); if (b) b.click(); }, 60); } }));

  take(userForm);
  gAccount.add(row("user", "Display name", { sub: "How your name appears", panel: userForm }));

  const vStatus = el("span", "st-status", "Not verified");
  const vNote = el("p", "", "Verified accounts can post, comment, react and message. Check your inbox and spam folder for the link.");
  const vBtns = el("div");
  vBtns.append(
    btn("Resend email", async () => { if (!cloud()) return alert("Please log in online first."); if (await cloud().resendVerification()) alert("Verification email sent. Check your inbox and spam folder."); }),
    btn("I've verified", async () => {
      if (!cloud()) return alert("Please log in online first.");
      if (await cloud().checkVerified()) { M.setVerified(true); alert("Your email is verified. Thank you!"); paintVerify(); }
      else alert("Your email is not verified yet. Open the link we sent to your inbox, then tap this button again.");
    }, "post-btn")
  );
  const vWrap = el("div"); vWrap.append(vStatus, vNote, vBtns);
  const rVerify = row("mail", "Email verification", { sub: "", panel: vWrap });
  gAccount.add(rVerify);
  function paintVerify() {
    const c = cloud(), ok = !!(c && c.emailVerified());
    vStatus.textContent = !c ? "Offline demo" : ok ? "✓ Verified" : "Not verified";
    vStatus.classList.toggle("ok", ok);
    rVerify.sub.textContent = !c ? "Log in online to verify" : ok ? "Verified" : "Not verified yet";
    vBtns.hidden = ok || !c;
  }

  gAccount.add(row("key", "Change password", { sub: "We will email you a reset link", noChev: true, onClick: async () => {
    const c = cloud(); if (!c) return alert("Please log in online first.");
    const mail = c.email();
    if (!mail || !confirm("Send a password reset link to " + mail + "?")) return;
    if (await c.resetPassword()) alert("Reset link sent. Check your inbox and spam folder.");
  } }));
  gAccount.add(row("out", "Log out", { noChev: true, onClick: () => { const b = $("logoutBtn"); if (b) b.click(); } }));
  const delWrap = el("div");
  const delPw = el("input"); delPw.type = "password"; delPw.placeholder = "Enter your password to confirm"; delPw.autocomplete = "current-password";
  delPw.style.cssText = "width:100%;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:transparent;color:inherit;margin:8px 0;box-sizing:border-box";
  const delBtn = btn("Delete my account permanently", async () => {
    const c = cloud(); if (!c) return alert("Please log in online first.");
    if (!delPw.value) return alert("Please enter your password.");
    if (!confirm("This permanently deletes your account, posts, stories and profile. This cannot be undone. Continue?")) return;
    delBtn.disabled = true;
    const ok = await c.deleteAccount(delPw.value);
    delBtn.disabled = false;
    if (ok) { delPw.value = ""; alert("Your account has been deleted."); }
  });
  delBtn.style.cssText = "background:#e5484d;color:#fff;width:100%";
  delWrap.append(el("p", "", "Deleting your account permanently removes your profile, posts, stories, follows and notifications. Messages you already sent stay with the people you sent them to. This cannot be undone."), delPw, delBtn);
  gAccount.add(row("trash", "Delete account", { sub: "Permanently remove your account", danger: true, panel: delWrap }));

  // ---------- PRIVACY AND SECURITY ----------
  const gSec = group("shield", "Privacy and security", false);
  take(lockNode);
  if (lockNode) gSec.add(row("lock", "App lock", { sub: "PIN and fingerprint / face unlock", panel: lockNode }));
  const blkList = el("div");
  const blkRow = row("flag", "Blocked accounts", { sub: "People you blocked", panel: blkList, onOpen: () => paintBlocked() });
  function paintBlocked() {
    blkList.replaceChildren();
    const ids = M.safety ? M.safety.blockedList() : [];
    blkRow.sub.textContent = ids.length ? ids.length + " blocked" : "People you blocked";
    if (!ids.length) { blkList.append(el("p", "", "You have not blocked anyone.")); return; }
    ids.forEach(uid => {
      const u = A.users()[uid] || {};
      const line = el("div"); line.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0";
      line.append(el("span", "", u.displayName || u.username || "User"));
      line.append(btn("Unblock", async ev => {
        const b = ev.currentTarget;
        if (b.disabled) return;
        b.disabled = true; b.classList.add("btn-spin"); b.textContent = "Unblocking…";
        try { await M.safety.unblock(uid); } catch (e) { /* cloud.js already shows the error */ }
        // pag nagtagumpay, mapapalitan ang listahan; kung hindi, ibalik ang button
        setTimeout(() => { if (b.isConnected) { b.disabled = false; b.classList.remove("btn-spin"); b.textContent = "Unblock"; } }, 2500);
      }, "post-btn"));
      blkList.append(line);
    });
  }
  gSec.add(blkRow);
  // safety.js ay naglo-load PAGKATAPOS ng settings.js, kaya hintayin muna bago mag-subscribe
  let safetyHooked = false;
  function hookSafety() {
    if (safetyHooked || !M.safety) return;
    safetyHooked = true;
    M.safety.onChange(paintBlocked);
    paintBlocked();
  }
  hookSafety();
  document.addEventListener("DOMContentLoaded", hookSafety);
  window.addEventListener("load", hookSafety);
  M.hooks.push(hookSafety);
  paintBlocked();

  // ---------- PREFERENCES ----------
  const gPref = group("sliders", "Preferences", false);
  take(themeSeg); take(soundSeg); notifNodes.forEach(take);
  if (themeSeg) gPref.add(row("moon", "Appearance", { sub: "Dark, light or automatic", panel: themeSeg }));
  if (soundSeg) gPref.add(row("sound", "Sound", { sub: "In-app sounds", panel: soundSeg }));
  if (notifNodes.length) gPref.add(row("bell", "Phone notifications", { sub: "Messages, reactions, comments", panel: notifNodes }));

  // ---------- HELP AND SUPPORT ----------
  const gHelp = group("help", "Help and support", false);
  const rep = el("textarea"); rep.maxLength = 500; rep.placeholder = "Describe the problem or share your feedback (max 500 characters)";
  const repWrap = el("div"); repWrap.append(rep, btn("Send report", async () => {
    const t = rep.value.trim(); if (t.length < 5) return alert("Please write at least a few words.");
    if (!cloud()) return alert("Please log in online to send a report.");
    if (!cloud().emailVerified()) return alert("Please verify your email first, then send your report.");
    if (await cloud().report(t)) { rep.value = ""; alert("Thank you! Your report has been sent."); }
  }));
  gHelp.add(row("flag", "Report a problem", { sub: "Bugs, abuse or feedback", panel: repWrap }));
  const rules = el("ul"); [
    "Be respectful. No harassment, hate speech or threats.",
    "Do not post illegal, violent or sexually explicit content.",
    "Only share photos and content you have the right to share.",
    "No spam, scams or impersonation of other people.",
    "Never share passwords, ID numbers or other private details.",
    "Accounts that break these rules may be limited or removed."
  ].forEach(t => rules.append(el("li", "", t)));
  gHelp.add(row("doc", "Privacy Policy", { sub: "How we handle your data", noChev: false, onClick: () => window.open("privacy.html", "_blank", "noopener") }));
  gHelp.add(row("doc", "Terms of Use", { sub: "Rules for using MEFLUE", noChev: false, onClick: () => window.open("terms.html", "_blank", "noopener") }));
  gHelp.add(row("doc", "Community guidelines", { sub: "How we keep MEFLUE friendly", panel: rules }));
  const about = el("div"); about.append(el("p", "", "MEFLUE v" + VERSION + " — Create, Connect, Grow."), el("p", "", "A creator-first community to share your work, find inspiration and grow together."));
  gHelp.add(row("info", "About MEFLUE", { sub: "Version " + VERSION, panel: about }));

  // ---------- DATA ----------
  const gData = group("data", "Data", false);
  take(resetBtn);
  if (resetBtn) {
    const wrap = el("div"); wrap.append(el("p", "", "Deletes your posts, profile and settings stored on this device. Online accounts are not deleted."), resetBtn);
    gData.add(row("trash", "Reset app data", { sub: "Clear data on this device", danger: true, panel: wrap }));
  }

  // ---------- assemble ----------
  const root = el("div"); root.id = "settingsGroups";
  root.append(card, gAccount, gSec, gPref, gHelp, gData);
  head.after(root);
  page.querySelector("#settingsBack") && (page.querySelector("#settingsBack").textContent = "Back");

  function refresh() { paintCard(); paintVerify(); }
  M.hooks.push(refresh);
  refresh();
})();
