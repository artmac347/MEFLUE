/* MEFLUE v3.4: profile photo as the Profile tab icon (like modern social apps). */
(function () {
  "use strict";
  const M = window.MEFLUE;
  if (!M || !M.api) return;
  const A = M.api;
  const item = document.querySelector('.bottom-nav .nav-item[data-page="profile"]');
  if (!item) return;
  const slot = item.querySelector("span");
  if (!slot) return;
  const av = document.createElement("div");
  av.className = "nav-avatar";
  slot.replaceChildren(av);
  function paint() {
    const me = A.me(), uid = window.cloud && window.cloud.ready ? window.cloud.uid() : null;
    A.paint(av, (me && me.name) || "?", uid);
  }
  M.hooks.push(paint);
  paint();
})();
