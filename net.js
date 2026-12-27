/* MEFLUE v3.9: weak-signal comfort.
   - startup splash never turns into the login screen while your session is being restored
   - "No connection" banner, feed skeleton while posts load, friendly fallback if startup takes too long */
(function () {
  "use strict";
  const M = window.MEFLUE;
  const $ = id => document.getElementById(id);
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };

  const css = el("style");
  css.textContent = `
  #netBar{position:fixed;left:0;right:0;top:0;z-index:1900;padding:calc(env(safe-area-inset-top) + 6px) 12px 7px;text-align:center;font-size:.85rem;font-weight:600;
    background:#f59e0b;color:#1b1203;transform:translateY(-110%);transition:transform .25s}
  #netBar.on{transform:none}
  #feedSkel{padding:8px 4px 24px}
  #feedSkel .sk-card{margin:10px 0 22px}
  #feedSkel .sk-head{display:flex;align-items:center;gap:12px;margin-bottom:12px}
  #feedSkel .sk-av{width:42px;height:42px;border-radius:50%}
  #feedSkel .sk-line{height:12px;border-radius:8px}
  #feedSkel .sk-img{height:260px;border-radius:16px}
  #feedSkel .sk{background:linear-gradient(90deg,rgba(255,255,255,.06),rgba(255,255,255,.14),rgba(255,255,255,.06));background-size:200% 100%;animation:skShimmer 1.3s linear infinite}
  @keyframes skShimmer{to{background-position:-200% 0}}
  body.skel-on #postsContainer{display:none}
  `;
  document.head.append(css);

  // ---- connection banner
  const bar = el("div"); bar.id = "netBar"; bar.setAttribute("role", "status"); document.body.append(bar);
  function paintNet() {
    if (navigator.onLine === false) { bar.textContent = "No connection. Waiting for the network…"; bar.classList.add("on"); }
    else bar.classList.remove("on");
  }
  window.addEventListener("online", () => { bar.textContent = "Back online"; bar.style.background = "#22c55e"; bar.classList.add("on"); setTimeout(() => { bar.classList.remove("on"); bar.style.background = ""; }, 1800); });
  window.addEventListener("offline", () => { bar.style.background = ""; paintNet(); });
  paintNet();

  // ---- startup splash: if it takes long, say so instead of silently showing the login screen
  const root = document.documentElement, msg = document.querySelector("#bootSplash .bs-msg"), splash = $("bootSplash");
  if (root.classList.contains("restoring") && splash) {
    setTimeout(() => {
      if (!root.classList.contains("restoring")) return;
      if (msg) msg.textContent = navigator.onLine === false ? "No connection. Your session is safe, MEFLUE will open when the network is back." : "Weak connection. Still trying…";
    }, 6000);
    setTimeout(() => {
      if (!root.classList.contains("restoring") || splash.querySelector("button")) return;
      const b = el("button", "", "Reload"); b.type = "button"; b.onclick = () => location.reload();
      splash.append(b);
    }, 15000);
  }

  // ---- feed skeleton until the first posts arrive
  let got = false;
  const skel = el("div"); skel.id = "feedSkel"; skel.hidden = true;
  for (let i = 0; i < 2; i++) {
    const c = el("div", "sk-card"), h = el("div", "sk-head");
    const av = el("div", "sk sk-av"), ln = el("div"); ln.style.flex = "1";
    const l1 = el("div", "sk sk-line"), l2 = el("div", "sk sk-line"); l1.style.width = "40%"; l2.style.cssText = "width:25%;margin-top:8px";
    ln.append(l1, l2); h.append(av, ln); c.append(h, el("div", "sk sk-img")); skel.append(c);
  }
  const box = $("postsContainer"); if (box) box.before(skel);
  function paintSkel() {
    const feed = $("feedScreen"), home = $("homePage");
    const show = !got && feed && !feed.hidden && home && !home.hidden && !!(window.cloud && window.cloud.ready);
    skel.hidden = !show; document.body.classList.toggle("skel-on", show);
  }
  if (M) {
    const sp = M.setPosts; M.setPosts = function (arr) { got = true; const r = sp.apply(M, arguments); paintSkel(); return r; };
    const rs = M.reset; M.reset = function () { got = false; const r = rs.apply(M, arguments); paintSkel(); return r; };
    const al = M.afterLogin; M.afterLogin = function () { got = false; const r = al.apply(M, arguments); paintSkel(); return r; };
    M.hooks.push(paintSkel);
  }
  paintSkel();
})();
