/* MEFLUE app lock: PIN + device fingerprint / face unlock (WebAuthn).
   Protects the app if someone else holds your unlocked phone.
   Saved only on this device (localStorage); nothing is sent to the server. */
(function () {
  "use strict";
  const K_ON = "meflue_lock_on", K_PIN = "meflue_lock_pin", K_BIO = "meflue_lock_bio",
        K_DELAY = "meflue_lock_delay", K_FAIL = "meflue_lock_fail";
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ok */ } },
    del: k => { try { localStorage.removeItem(k); } catch (e) { /* ok */ } }
  };
  const enc = new TextEncoder();
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  const unhex = s => new Uint8Array((s.match(/../g) || []).map(h => parseInt(h, 16)));
  const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));

  // ---------- PIN (PBKDF2 + salt; hindi naka-save ang mismong PIN) ----------
  async function hashPin(pin, saltHex) {
    const key = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unhex(saltHex), iterations: 150000 }, key, 256);
    return hex(bits);
  }
  async function makePin(pin) {
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    return salt + ":" + await hashPin(pin, salt);
  }
  async function checkPin(pin) {
    const saved = ls.get(K_PIN); if (!saved) return false;
    const [salt, h] = saved.split(":");
    return (await hashPin(pin, salt)) === h;
  }

  // ---------- limit sa maling PIN ----------
  const fails = () => { try { return JSON.parse(ls.get(K_FAIL) || "{}"); } catch (e) { return {}; } };
  function waitLeft() { const f = fails(); return Math.max(0, Math.ceil(((f.until || 0) - Date.now()) / 1000)); }
  function addFail() {
    const f = fails(); f.n = (f.n || 0) + 1;
    if (f.n % 5 === 0) f.until = Date.now() + Math.min(30 * Math.pow(2, f.n / 5 - 1), 900) * 1000;
    ls.set(K_FAIL, JSON.stringify(f));
  }

  // ---------- fingerprint / face ----------
  async function bioAvailable() {
    try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); }
    catch (e) { return false; }
  }
  async function bioEnroll() {
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: "MEFLUE" },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: "meflue-lock", displayName: "MEFLUE lock" },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
      timeout: 60000, attestation: "none"
    } });
    ls.set(K_BIO, b64u(cred.rawId));
  }
  async function bioCheck() {
    const id = ls.get(K_BIO); if (!id) return false;
    try {
      await navigator.credentials.get({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        allowCredentials: [{ type: "public-key", id: unb64u(id), transports: ["internal"] }],
        userVerification: "required", timeout: 60000
      } });
      return true;
    } catch (e) { return false; }
  }

  // ---------- CSS ----------
  const st = el("style");
  st.textContent = `
  html.locked body > *:not(#appLock):not(#appLockDlg){visibility:hidden}
  #appLock,#appLockDlg{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;
    background:var(--m-bg,#0b0913);color:var(--m-txt,#f3f0fb)}
  #appLockDlg{background:rgba(0,0,0,.7)}
  .al-box{width:min(340px,100%);text-align:center;display:flex;flex-direction:column;gap:12px}
  #appLockDlg .al-box{background:var(--m-card,#1a1727);border:1px solid var(--m-line,#2a2640);border-radius:20px;padding:20px;text-align:left}
  .al-logo{width:72px;height:72px;border-radius:18px;margin:0 auto;object-fit:contain}
  .al-box h2{margin:0;font-size:1.3rem}
  .al-box p{margin:0;color:var(--m-dim,#9a94b3);font-size:.9rem;line-height:1.45}
  .al-in{width:100%;box-sizing:border-box;padding:14px;border-radius:14px;border:1px solid var(--m-line,#2a2640);background:var(--m-in,#221e33);
    color:var(--m-txt,#f3f0fb);font-size:1.4rem;letter-spacing:.5em;text-align:center}
  #appLockDlg .al-in{font-size:1.1rem;letter-spacing:.3em}
  .al-btn{padding:13px;border-radius:14px;border:1px solid var(--m-pur,#8b3ff0);background:var(--m-pur,#8b3ff0);color:#fff;font-weight:700;font-size:1rem;cursor:pointer}
  .al-btn.alt{background:transparent;color:var(--m-pur,#8b3ff0)}
  .al-btn[disabled]{opacity:.5}
  .al-err{color:#ff6b7a !important;min-height:1.2em}
  .al-link{background:none;border:0;color:var(--m-dim,#9a94b3);text-decoration:underline;font-size:.85rem;cursor:pointer}
  .al-row{display:flex;gap:8px}.al-row .al-btn{flex:1}
  `;
  document.head.append(st);

  // ---------- lock screen ----------
  let lockEl = null, busy = false;
  const lockOn = () => ls.get(K_ON) === "1" && !!ls.get(K_PIN);
  const delayMs = () => { const d = Number(ls.get(K_DELAY)); return [0, 60000, 300000].includes(d) ? d : 60000; };

  function unlock() {
    if (lockEl) { lockEl.remove(); lockEl = null; }
    document.documentElement.classList.remove("locked");
    document.body.style.overflow = "";
  }

  function showLock() {
    if (lockEl || !lockOn()) return;
    document.documentElement.classList.add("locked");
    document.body.style.overflow = "hidden";
    lockEl = el("div"); lockEl.id = "appLock";
    const box = el("div", "al-box");
    const logo = el("img", "al-logo"); logo.src = "assets/icon-192.png"; logo.alt = "";
    const msg = el("p", "al-err", "");
    const pin = el("input", "al-in"); pin.type = "password"; pin.inputMode = "numeric"; pin.maxLength = 8; pin.autocomplete = "off";
    pin.placeholder = "• • • •"; pin.setAttribute("aria-label", "PIN");
    const go = el("button", "al-btn", "Unlock"); go.type = "button";
    const bio = el("button", "al-btn alt", "Use fingerprint / face"); bio.type = "button";
    bio.hidden = !ls.get(K_BIO);
    const forgot = el("button", "al-link", "Forgot PIN? Log out"); forgot.type = "button";
    box.append(logo, el("h2", "", "MEFLUE is locked"), el("p", "", "Enter your PIN to continue."), pin, msg, go, bio, forgot);
    lockEl.append(box);
    document.body.append(lockEl);

    let timer = null;
    function tick() {
      const w = waitLeft();
      if (w > 0) {
        go.disabled = pin.disabled = true; msg.textContent = "Too many incorrect attempts. Try again in " + w + "s.";
        clearTimeout(timer); timer = setTimeout(tick, 1000);
      } else { go.disabled = pin.disabled = false; if (msg.textContent.startsWith("Too many")) msg.textContent = ""; }
    }
    async function tryPin() {
      if (busy || waitLeft() > 0) return;
      const v = pin.value.trim(); if (v.length < 4) { msg.textContent = "PIN must be at least 4 digits."; return; }
      busy = true;
      try {
        if (await checkPin(v)) { ls.del(K_FAIL); clearTimeout(timer); unlock(); return; }
        addFail(); pin.value = ""; msg.textContent = "Incorrect PIN."; tick();
      } finally { busy = false; }
    }
    async function tryBio() {
      if (await bioCheck()) { ls.del(K_FAIL); clearTimeout(timer); unlock(); }
    }
    go.addEventListener("click", tryPin);
    pin.addEventListener("keydown", e => { if (e.key === "Enter") tryPin(); });
    pin.addEventListener("input", () => { pin.value = pin.value.replace(/\D/g, ""); });
    bio.addEventListener("click", tryBio);
    forgot.addEventListener("click", () => {
      if (!confirm("You will be logged out and the app lock on this device will be removed. You will need to sign in again with your email and password. Continue?")) return;
      disableLock(); unlock();
      try { if (window.cloud && window.cloud.ready) window.cloud.signOut(); } catch (e) { /* ok */ }
    });
    tick();
    if (ls.get(K_BIO) && !waitLeft()) setTimeout(tryBio, 250);
    else if (!ls.get(K_BIO)) setTimeout(() => pin.focus(), 100);
  }

  function disableLock() {
    [K_ON, K_PIN, K_BIO, K_FAIL].forEach(ls.del);
    paintSettings();
  }

  // ---------- auto-lock paglabas / pagbalik sa app ----------
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", () => {
    if (!lockOn()) return;
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt >= delayMs()) showLock();
    hiddenAt = 0;
  });

  // ---------- maliit na dialog ----------
  function dialog(title, note, fields, okLabel) {
    return new Promise(resolve => {
      const ov = el("div"); ov.id = "appLockDlg";
      const box = el("div", "al-box");
      box.append(el("h2", "", title)); if (note) box.append(el("p", "", note));
      const ins = fields.map(ph => {
        const i = el("input", "al-in"); i.type = "password"; i.inputMode = "numeric"; i.maxLength = 8; i.placeholder = ph; i.autocomplete = "off";
        i.addEventListener("input", () => { i.value = i.value.replace(/\D/g, ""); });
        box.append(i); return i;
      });
      const err = el("p", "al-err", ""); box.append(err);
      const row = el("div", "al-row");
      const no = el("button", "al-btn alt", "Cancel"); no.type = "button";
      const ok = el("button", "al-btn", okLabel || "OK"); ok.type = "button";
      row.append(no, ok); box.append(row); ov.append(box); document.body.append(ov);
      const close = v => { ov.remove(); resolve(v); };
      no.onclick = () => close(null);
      ok.onclick = () => close({ values: ins.map(i => i.value), err });
      setTimeout(() => ins[0] && ins[0].focus(), 80);
    });
  }
  async function askPin(title, note) {
    for (;;) {
      if (waitLeft() > 0) { alert("Too many incorrect attempts. Try again in " + waitLeft() + "s."); return false; }
      const r = await dialog(title, note, ["PIN"], "Confirm"); if (!r) return false;
      if (await checkPin(r.values[0])) { ls.del(K_FAIL); return true; }
      addFail(); note = "Incorrect PIN. Please try again.";
    }
  }
  async function newPin() {
    let note = "Choose 4 to 8 digits. Avoid birthdays and easy patterns like 1234.";
    for (;;) {
      const r = await dialog("Create a PIN", note, ["New PIN", "Confirm PIN"], "Save PIN"); if (!r) return null;
      const [a, b] = r.values;
      if (a.length < 4) { note = "PIN must be at least 4 digits."; continue; }
      if (a !== b) { note = "The two PINs do not match."; continue; }
      if (/^(\d)\1+$/.test(a) || a === "1234" || a === "123456" || a === "0000") { note = "That PIN is too easy to guess. Please choose another."; continue; }
      return a;
    }
  }

  // ---------- Settings ----------
  const anchor = $("resetBtn") && $("resetBtn").previousElementSibling;   // "Data" heading
  const sec = [];
  const h = el("h3", "", "App lock");
  const note = el("p", "", ""); note.style.cssText = "margin:6px 0 10px;opacity:.75;font-size:.9rem";
  const toggle = el("button", "post-btn", ""); toggle.type = "button";
  const bioBtn = el("button", "post-btn", ""); bioBtn.type = "button"; bioBtn.style.marginLeft = "8px";
  const pinBtn = el("button", "link-btn", "Change PIN"); pinBtn.type = "button";
  const delayWrap = el("div", "seg"); delayWrap.style.margin = "12px 0 6px";
  const delays = [[0, "Right away"], [60000, "After 1 min"], [300000, "After 5 min"]];
  delays.forEach(([ms, label]) => {
    const b = el("button", "", label); b.type = "button"; b.dataset.ms = ms;
    b.addEventListener("click", () => { ls.set(K_DELAY, String(ms)); paintSettings(); });
    delayWrap.append(b);
  });
  const delayNote = el("p", "", "Lock the app after leaving it:"); delayNote.style.cssText = "margin:12px 0 0;opacity:.75;font-size:.85rem";
  const wrap = el("div"); wrap.append(note, toggle, bioBtn, pinBtn, delayNote, delayWrap);
  if (anchor) anchor.before(h, wrap);

  let bioOK = false;
  function paintSettings() {
    const on = lockOn();
    note.textContent = on
      ? "On ✓ — MEFLUE will ask for your PIN" + (ls.get(K_BIO) ? " or fingerprint / face" : "") + " when you open it. This protects this device only."
      : "Protect MEFLUE with a PIN (and fingerprint / face unlock if your phone supports it) so nobody else can open it.";
    toggle.textContent = on ? "Turn off" : "🔒 Turn on app lock";
    bioBtn.hidden = !on || !bioOK;
    bioBtn.textContent = ls.get(K_BIO) ? "Turn off fingerprint" : "Use fingerprint / face";
    pinBtn.hidden = !on; delayNote.hidden = delayWrap.hidden = !on;
    delayWrap.querySelectorAll("button").forEach(b => b.classList.toggle("active", Number(b.dataset.ms) === delayMs()));
  }
  toggle.addEventListener("click", async () => {
    if (lockOn()) { if (await askPin("Turn off app lock", "Enter your PIN to turn off app lock.")) disableLock(); return; }
    const p = await newPin(); if (!p) return;
    ls.set(K_PIN, await makePin(p)); ls.set(K_ON, "1"); ls.del(K_FAIL);
    paintSettings();
    if (bioOK && confirm("Would you also like to unlock with your fingerprint / face?")) {
      try { await bioEnroll(); } catch (e) { alert("Fingerprint setup failed. Your PIN will be used for now."); }
      paintSettings();
    }
    alert("App lock is on. 🔒");
  });
  bioBtn.addEventListener("click", async () => {
    if (ls.get(K_BIO)) { if (await askPin("Turn off fingerprint", "Enter your PIN.")) { ls.del(K_BIO); paintSettings(); } return; }
    try { await bioEnroll(); } catch (e) { alert("Fingerprint setup failed. Make sure a fingerprint or screen lock is set up on your phone."); }
    paintSettings();
  });
  pinBtn.addEventListener("click", async () => {
    if (!(await askPin("Change PIN", "Enter your current PIN first."))) return;
    const p = await newPin(); if (!p) return;
    ls.set(K_PIN, await makePin(p)); alert("Your PIN has been changed.");
  });
  bioAvailable().then(v => { bioOK = v; paintSettings(); });
  paintSettings();

  // cold start
  if (lockOn()) showLock(); else document.documentElement.classList.remove("locked");
})();
