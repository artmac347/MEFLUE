/* MEFLUE Messenger: 1-on-1 chat (kailangan ng online account) */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const M = () => window.MEFLUE;
  const cloud = () => (window.cloud && window.cloud.ready ? window.cloud : null);
  let unsubChat = null, openOther = null, pick = false, markedFor = "";

  const nameOf = uid => {
    const u = M().users()[uid] || {};
    return u.displayName || u.username || "User";
  };

  function updateBadge() {
    const b = $("msgBadge"); if (!b) return;
    const n = M().getChats().filter(c => c.unread && c.other !== openOther).length;
    b.hidden = !n; b.textContent = n > 9 ? "9+" : n;
  }

  // ---------- listahan ng usapan ----------
  function renderPicker() {
    const c = cloud(); if (!c) return;
    const q = $("chatSearch").value.trim().toLowerCase();
    const users = M().users();
    const box = $("chatPeople"); box.replaceChildren();
    const ids = Object.keys(users).filter(uid => uid !== c.uid() && nameOf(uid).toLowerCase().includes(q));
    if (!ids.length) box.append(createElement("div", "no-posts", "No people found."));
    ids.forEach(uid => {
      const row = createElement("div", "person-row");
      const av = createElement("div", "avatar"); M().paint(av, nameOf(uid), uid);
      const info = createElement("div");
      info.append(createElement("strong", "", nameOf(uid)), createElement("p", "", "@" + (users[uid].username || "")));
      row.append(av, info);
      row.style.cursor = "pointer";
      row.addEventListener("click", () => openChat(uid));
      box.append(row);
    });
  }

  function renderMessages() {
    const list = $("chatList"); list.replaceChildren();
    const c = cloud();
    $("newChatBox").hidden = !pick || !c;
    if (!c) {
      list.append(createElement("div", "no-posts", "Messages need an online account. Log in to chat. 💬"));
      return;
    }
    if (pick) renderPicker();
    const chats = M().getChats().slice().sort((a, b) => b.ts - a.ts);
    if (!chats.length) {
      list.append(createElement("div", "no-posts", "No conversations yet. Tap “+ New” to start one. 💜"));
      return;
    }
    chats.forEach(ch => {
      const row = createElement("div", "person-row" + (ch.unread ? " unread" : ""));
      const av = createElement("div", "avatar"); M().paint(av, nameOf(ch.other), ch.other);
      const info = createElement("div", "chat-info");
      info.append(createElement("strong", "", nameOf(ch.other)),
        createElement("p", "", (ch.lastFrom === c.uid() ? "You: " : "") + ch.last));
      row.append(av, info, createElement("small", "", M().ago(ch.ts)));
      if (ch.unread) row.append(createElement("span", "unread-dot"));
      row.style.cursor = "pointer";
      row.addEventListener("click", () => openChat(ch.other));
      list.append(row);
    });
  }

  // ---------- usapan (chat view) ----------
  function closeChat() {
    if (unsubChat) { unsubChat(); unsubChat = null; }
    const v = $("chatView"); if (v) v.remove();
    openOther = null;
    document.body.style.overflow = "";
    updateBadge();
  }

  function openChat(uid) {
    const c = cloud();
    if (!c || !uid || uid === c.uid()) return;
    closeChat();
    openOther = uid; markedFor = "";
    const cid = c.chat.id(uid);

    const view = createElement("div", "chat-view"); view.id = "chatView";
    const head = createElement("div", "chat-head");
    const back = createElement("button", "link-btn", "←"); back.type = "button";
    back.addEventListener("click", () => { closeChat(); if ($("messagesPage") && !$("messagesPage").hidden) renderMessages(); });
    const av = createElement("div", "avatar"); M().paint(av, nameOf(uid), uid);
    const nm = createElement("strong", "", nameOf(uid));
    [av, nm].forEach(el => { el.style.cursor = "pointer"; el.addEventListener("click", () => M().openUser(uid)); });
    head.append(back, av, nm);

    const box = createElement("div", "chat-msgs");
    const form = createElement("form", "chat-form");
    const input = createElement("input");
    input.type = "text"; input.placeholder = "Message..."; input.maxLength = 500; input.autocomplete = "off";
    const send = createElement("button", "", "Send"); send.type = "submit";
    form.append(input, send);
    form.addEventListener("submit", e => {
      e.preventDefault();
      const t = input.value.trim(); if (!t) return;
      input.value = "";
      c.chat.send(uid, t);
      input.focus();
    });

    view.append(head, box, form);
    $("feedScreen").append(view);
    document.body.style.overflow = "hidden";

    unsubChat = c.chat.watch(cid, arr => {
      box.replaceChildren();
      if (!arr.length) box.append(createElement("div", "no-posts", "Say hi to " + nameOf(uid) + " 👋"));
      arr.forEach(m => {
        const b = createElement("div", "bubble " + (m.from === c.uid() ? "me" : "them"));
        b.append(createElement("span", "", m.text), createElement("small", "", M().ago(m.ts)));
        box.append(b);
      });
      box.scrollTop = box.scrollHeight;
      const last = arr[arr.length - 1];
      if (last && last.from !== c.uid() && markedFor !== last.id) { markedFor = last.id; c.chat.markSeen(cid); }
    });
  }

  // ---------- buttons ----------
  $("msgBtn").addEventListener("click", () => { pick = false; M().showPage("messages"); });
  $("newChatBtn").addEventListener("click", () => {
    pick = !pick; renderMessages();
    if (pick) $("chatSearch").focus();
  });
  $("chatSearch").addEventListener("input", renderPicker);

  Object.assign(window.MEFLUE, {
    renderMessages, openChat, closeChat,
    onChats() {
      updateBadge();
      if ($("messagesPage") && !$("messagesPage").hidden) renderMessages();
    }
  });
})();
