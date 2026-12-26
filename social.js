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
  const safeVideo = s => (typeof s === "string" && s.length < 300 && /^https:\/\/res\.cloudinary\.com\/[A-Za-z0-9_-]+\/video\/upload\/[A-Za-z0-9_\/.,%-]+\.mp4$/.test(s)) ? s : "";
  const safeImg = s => (typeof s === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(s)) ? s : "";
  const DAY = 86400000;
  const nm = uid => { const u = A.users()[uid] || {}; return u.displayName || u.username || "User"; };


  // ---------------------------------------------------------------- ICONS (malinis na line icons, sumusunod sa kulay ng theme)
  const P = {
    home: '<path d="M12 2.6 2.4 11.1c-.4.4-.1 1.1.5 1.1H5v8.2c0 .6.4 1 1 1h4v-6h4v6h4c.6 0 1-.4 1-1v-8.2h2.1c.6 0 .9-.7.5-1.1z"/>',
    explore: '<path fill-rule="evenodd" d="M10.5 3a7.5 7.5 0 0 1 5.9 12.1l4.3 4.3a1.1 1.1 0 0 1-1.6 1.6l-4.3-4.3A7.5 7.5 0 1 1 10.5 3zm0 2.2a5.3 5.3 0 1 0 0 10.6 5.3 5.3 0 0 0 0-10.6z"/>',
    friends: '<path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-3.6 0-7 1.8-7 4.5V20h14v-2.5C16 14.8 12.6 13 9 13zm7.2-2.1a3.6 3.6 0 0 0 0-6.8 5 5 0 0 1 0 6.8zM18 13.2c2.3.7 4 2.2 4 4.3V20h-4v-2.5c0-1.7-.7-3.2-2-4.3.7-.1 1.4-.1 2 0z"/>',
    messages: '<path d="M12 2C6.5 2 2 6.1 2 11.3c0 2.9 1.4 5.4 3.6 7.1V22l3.3-1.8c1 .3 2 .4 3.1.4 5.5 0 10-4.1 10-9.3S17.5 2 12 2z"/>',
    bell: '<path d="M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22zm7-6.5V11a7 7 0 0 0-5.5-6.8V3.5a1.5 1.5 0 0 0-3 0v.7A7 7 0 0 0 5 11v4.5l-1.7 1.7c-.3.3-.1.8.3.8h16.8c.4 0 .6-.5.3-.8z"/>',
    bellOff: '<path d="M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22zm7-6.5V11a7 7 0 0 0-5.5-6.8V3.5a1.5 1.5 0 0 0-3 0v.7A7 7 0 0 0 5 11v4.5l-1.7 1.7c-.3.3-.1.8.3.8h16.8c.4 0 .6-.5.3-.8z"/><path d="M3.3 4.7 4.7 3.3l16 16-1.4 1.4z"/>',
    profile: '<path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.4 0-8 2.2-8 5v1.2c0 .5.3.8.8.8h14.4c.5 0 .8-.3.8-.8V19c0-2.8-3.6-5-8-5z"/>',
    settings: '<path fill-rule="evenodd" d="M19.4 13a7.7 7.7 0 0 0 0-2l2-1.6a.5.5 0 0 0 .1-.6l-1.9-3.3a.5.5 0 0 0-.6-.2l-2.4 1a7.4 7.4 0 0 0-1.7-1l-.4-2.5a.5.5 0 0 0-.5-.4h-3.8a.5.5 0 0 0-.5.4l-.4 2.5c-.6.2-1.2.6-1.7 1l-2.4-1a.5.5 0 0 0-.6.2L2.6 8.8a.5.5 0 0 0 .1.6l2 1.6a7.7 7.7 0 0 0 0 2l-2 1.6a.5.5 0 0 0-.1.6l1.9 3.3c.1.2.4.3.6.2l2.4-1c.5.4 1.1.8 1.7 1l.4 2.5c0 .2.2.4.5.4h3.8c.3 0 .5-.2.5-.4l.4-2.5c.6-.2 1.2-.6 1.7-1l2.4 1c.2.1.5 0 .6-.2l1.9-3.3a.5.5 0 0 0-.1-.6zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>',
    plus: '<path d="M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z"/>',
    minus: '<path d="M5 11h14v2H5z"/>',
    heart: '<path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1z"/>',
    heartO: '<path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1z"/>',
    comment: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.7A8 8 0 1 1 21 12z"/>',
    trash: '<path d="M9 3h6l1 1.5h4v2H4v-2h4zM5.5 8h13l-1 12.2a1.5 1.5 0 0 1-1.5 1.3H8a1.5 1.5 0 0 1-1.5-1.3z"/>',
    camera: '<path fill-rule="evenodd" d="M9 4 7.6 6H5a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3V9a3 3 0 0 0-3-3h-2.6L15 4zm3 5.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/>',
    close: '<path d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z"/>',
    back: '<path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z"/>',
    check: '<path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>',
    sun: '<path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v3h-2zM11 20h2v3h-2zM1 11h3v2H1zM20 11h3v2h-3zM4.2 5.6l1.4-1.4 2.1 2.1-1.4 1.4zM16.3 17.7l1.4-1.4 2.1 2.1-1.4 1.4zM4.2 18.4l2.1-2.1 1.4 1.4-2.1 2.1zM16.3 6.3l2.1-2.1 1.4 1.4-2.1 2.1z"/>',
    phone: '<path fill-rule="evenodd" d="M8 1h8a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2zm4 18.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM8 4v14h8V4z"/>',
    userAdd: '<path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-3.9 0-7 2-7 4.6V20h9.2a6.5 6.5 0 0 1-.1-1.2c0-2 .9-3.8 2.4-5-1.3-.5-2.7-.8-4.5-.8zM19 13v3h3v2h-3v3h-2v-3h-3v-2h3v-3z"/>',
    edit: '<path d="M3 17.3V21h3.7l10.9-10.9-3.7-3.7zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7z"/>',
    smile: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM8.5 8.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm7 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM12 18c-2.3 0-4.2-1.3-5-3h10c-.8 1.7-2.7 3-5 3z"/>',
    mail: '<path d="M3 5h18a1 1 0 0 1 1 1v.5l-10 6.2L2 6.5V6a1 1 0 0 1 1-1zM2 8.8l10 6.2 10-6.2V18a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/>'
  };
  // mga emoji na papalitan ng icon (sa loob lang ng buttons / icon slots, hindi sa post text)
  const EMO = { "⚙": "settings", "🔔": "bell", "🔕": "bellOff", "💬": "messages", "👥": "friends", "🤝": "friends",
    "🌙": "moon", "☀": "sun", "📱": "phone", "⌂": "home", "⌕": "explore", "＋": "plus", "➕": "userAdd", "➖": "minus",
    "♡": "heartO", "♥": "heart", "❤": "heart", "◯": "comment", "◎": "profile", "🗑": "trash", "📷": "camera",
    "✕": "close", "←": "back", "✓": "check", "🎉": "bell", "📝": "edit", "✏": "edit", "📧": "mail", "☺": "smile" };
  const OUTLINE = { heartO: 1, comment: 1 };
  function icon(name) {
    const w = document.createElement("span");
    w.className = "mi-wrap";
    w.innerHTML = '<svg class="mi' + (OUTLINE[name] ? " mi-o" : "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[name] || "") + "</svg>";
    return w.firstChild;
  }
  // palitan ang emoji/text sa loob ng button pero iwan ang badge
  function swapIcon(btn, name) {
    if (!btn) return;
    [...btn.childNodes].forEach(n => { if (n.nodeType === 3 || (n.nodeType === 1 && n.classList.contains("mi"))) n.remove(); });
    btn.prepend(icon(name));
  }
  const style2 = el("style");
  style2.textContent = ".mi{width:1.15em;height:1.15em;fill:currentColor;stroke:none;vertical-align:-.2em;flex:none}" +
    ".mi-o{fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}" +
    ".mi-t{margin-right:.45em}" +
    ".icon-btn .mi{width:20px;height:20px;margin:0}.nav-item span .mi{width:1em;height:1em;margin:0}#dSide .ds-ic .mi{width:22px;height:22px}" +
    ".composer-cam .mi{width:22px;height:22px;margin:0}.notif-icon .mi{width:20px;height:20px;margin:0}.sv-btn .mi,.u-back .mi{margin:0}";
  document.head.append(style2);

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
  fBtn.append(icon("friends"));
  const fBadge = el("i", "badge", "0"); fBadge.hidden = true; fBtn.append(fBadge);
  (($("msgBtn") || $("notificationBtn"))).after(fBtn);
  fBtn.onclick = () => A.showPage("friends");

  // ---------------------------------------------------------------- DESKTOP: sidebar, right panel, search
  const side = el("nav"); side.id = "dSide";
  const items = [
    ["home", "home", "Home"], ["explore", "explore", "Explore"], ["friends", "friends", "Friends"],
    ["messages", "messages", "Messages"], ["notif", "bell", "Notifications"], ["profile", "profile", "Profile"], ["settings", "settings", "Settings"]
  ];
  const sideEls = {};
  items.forEach(([k, ic, label]) => {
    const b = el("button", "ds-item"); b.type = "button";
    const ico = el("span", "ds-ic"); ico.append(icon(ic)); b.append(ico, el("span", "", label));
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
  const fileIn = el("input"); fileIn.type = "file"; fileIn.accept = "image/*,video/*"; fileIn.hidden = true;
  document.body.append(fileIn);
  function pickStoryPhoto() { fileIn.click(); }
  fileIn.addEventListener("change", async () => {
    const f = fileIn.files[0]; fileIn.value = "";
    if (!f) return;
    try {
      if (/^video\//.test(f.type || "")) {
        if (!M.video) throw new Error("Video is not available.");
        const r = await M.video.prepare(f);
        openMaker(r.poster, r.file);
      } else openMaker(await A.compressImage(f, 900, 190000));
    } catch (e) { alert(/photo|picture/.test(e.message) ? e.message : (e.message && !/^(Failed|Cannot|undefined)/.test(e.message) ? e.message : "We could not load that file. Please try a different one.")); }
  });
  function openMaker(data, vfile) {
    const ov = el("div"); ov.id = "storyMake";
    const box = el("div", "sm-box");
    const im = el("img"); im.src = data; im.alt = "Story preview";
    const cap = el("input"); cap.type = "text"; cap.maxLength = 100; cap.placeholder = "Add a caption (optional)";
    const act = el("div", "sm-act");
    const cancel = el("button", "", "Cancel"); cancel.type = "button";
    const go = el("button", "go", "Share to story");
    if (vfile) im.style.opacity = ".85"; go.type = "button";
    act.append(cancel, go); box.append(el("strong", "", "New story (24 hours)"), im, cap, act); ov.append(box);
    cancel.onclick = () => ov.remove();
    go.onclick = async () => {
      go.disabled = true;
      try {
        let vurl = "";
        if (vfile) vurl = await M.video.upload(vfile, p => { go.textContent = "Uploading… " + p + "%"; });
        await cloud().addStory(data, cap.value.trim(), vurl);
        ov.remove();
      } catch (er) { alert(er.message || "Upload failed. Please try again."); go.disabled = false; go.textContent = "Share to story"; }
    };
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
      const vurl = safeVideo(s.video);
      let im;
      if (vurl) { im = el("video", "sv-img"); im.src = vurl; im.poster = safeImg(s.image); im.autoplay = true; im.muted = true; im.playsInline = true; }
      else { im = el("img", "sv-img"); im.src = safeImg(s.image); im.alt = "Story"; }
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
      if (vurl) {
        const startBar = () => { cur.firstChild.style.transitionDuration = Math.min(im.duration || 15, 30) + "s"; cur.classList.add("run"); };
        im.addEventListener("loadedmetadata", () => { clearTimeout(sv.timer); sv.timer = setTimeout(next, (Math.min(im.duration || 15, 30) + 1) * 1000); });
        im.addEventListener("playing", startBar, { once: true });
        im.addEventListener("ended", next);
        sv.timer = setTimeout(next, 35000);
        const mute = el("button", "sv-btn", "🔇"); mute.type = "button"; mute.setAttribute("aria-label", "Sound");
        mute.onclick = () => { im.muted = !im.muted; mute.textContent = im.muted ? "🔇" : "🔊"; };
        head.insertBefore(mute, head.lastChild);
      } else {
        requestAnimationFrame(() => requestAnimationFrame(() => cur.classList.add("run")));
        sv.timer = setTimeout(next, 5000);
      }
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
  // header + bottom nav icons
  swapIcon($("settingsBtn"), "settings"); swapIcon($("notificationBtn"), "bell"); swapIcon($("msgBtn"), "messages");
  const navIc = { home: "home", explore: "explore", create: "plus", activity: "heart", profile: "profile" };
  document.querySelectorAll(".nav-item").forEach(b => {
    const sp = b.querySelector("span"), n = navIc[b.dataset.page];
    if (sp && n) { sp.textContent = ""; sp.append(icon(n)); }
  });
  renderAll();

  // ---------------------------------------------------------------- emoji -> icon (sa buttons at icon slots lang)
  (function () {
    const keys = Object.keys(EMO);
    const re = new RegExp("^(\\s*)(" + keys.join("|") + ")\\uFE0F?\\s*");
    const SEL = "button, .notif-icon, .nav-item span";
    let busy = false, queued = false;
    function fix(root) {
      const els = root.nodeType === 1 ? (root.matches(SEL) ? [root] : []).concat([...root.querySelectorAll(SEL)]) : [];
      els.forEach(e => {
        [...e.childNodes].forEach(n => {
          if (n.nodeType !== 3) return;
          const m = re.exec(n.nodeValue);
          if (!m) return;
          const rest = n.nodeValue.slice(m[0].length);
          const ic = icon(EMO[m[2]]);
          if (rest) ic.classList.add("mi-t");
          n.nodeValue = rest;
          e.insertBefore(ic, n);
          if (!rest) n.remove();
        });
      });
    }
    function run(nodes) {
      busy = true;
      try { nodes.forEach(fix); } finally { busy = false; }
    }
    let pending = new Set();
    const mo = new MutationObserver(list => {
      if (busy) return;
      list.forEach(r => {
        if (r.type === "characterData") { const p = r.target.parentElement; if (p) pending.add(p); }
        else r.addedNodes.forEach(n => { if (n.nodeType === 1) pending.add(n); });
      });
      if (!queued) {
        queued = true;
        requestAnimationFrame(() => { queued = false; const arr = [...pending]; pending = new Set(); run(arr); });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    run([document.body]);
  })();
})();
