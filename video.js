/* MEFLUE video (posts + stories). Videos are uploaded to Cloudinary (free plan, unsigned preset);
   only the video URL and a small JPEG poster are saved in Firestore.
   Setup: set window.CLOUDINARY = { cloudName, uploadPreset } in firebase-config.js. */
(function () {
  "use strict";
  const M = window.MEFLUE;
  if (!M || !M.api) return;
  const A = M.api, $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const cloud = () => (window.cloud && window.cloud.ready ? window.cloud : null);
  const MAX_SEC = 30, MAX_MB = 40;
  const cfg = () => window.CLOUDINARY || {};
  const configured = () => !!(cfg().cloudName && cfg().uploadPreset);

  M.video = { configured, MAX_SEC, MAX_MB };

  function checkFile(f) {
    if (!f || !/^video\//.test(f.type || "")) throw new Error("Please choose a video file.");
    if (f.size > MAX_MB * 1048576) throw new Error("That video is too large. Maximum size is " + MAX_MB + " MB.");
    if (!configured()) throw new Error("Video uploads are not set up yet.");
    if (!cloud()) throw new Error("Video posts need the online version. Please log in.");
    if (!cloud().emailVerified()) throw new Error("Please verify your email before uploading videos.");
  }

  // poster (first frame) as a small JPEG data URL + duration check
  function prepare(file) {
    return new Promise((resolve, reject) => {
      try { checkFile(file); } catch (e) { reject(e); return; }
      const url = URL.createObjectURL(file);
      const v = document.createElement("video");
      v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
      let done = false;
      const finish = async poster => {
        if (done) return; done = true;
        URL.revokeObjectURL(url);
        resolve({ file, poster, duration: v.duration || 0 });
      };
      const fallback = () => {
        const c = document.createElement("canvas"); c.width = 480; c.height = 854;
        const x = c.getContext("2d"); x.fillStyle = "#1a1727"; x.fillRect(0, 0, 480, 854);
        x.fillStyle = "#c6a0ff"; x.beginPath(); x.moveTo(200, 377); x.lineTo(200, 477); x.lineTo(290, 427); x.closePath(); x.fill();
        return c.toDataURL("image/jpeg", 0.7);
      };
      const timer = setTimeout(() => finish(fallback()), 6000);
      v.onerror = () => { clearTimeout(timer); if (!done) { done = true; URL.revokeObjectURL(url); reject(new Error("This video format is not supported on your device.")); } };
      v.onloadedmetadata = () => {
        if (v.duration > MAX_SEC + 0.5) {
          clearTimeout(timer); done = true; URL.revokeObjectURL(url);
          reject(new Error("Videos can be up to " + MAX_SEC + " seconds. Yours is " + Math.round(v.duration) + " seconds."));
          return;
        }
        try { v.currentTime = Math.min(0.4, (v.duration || 1) / 2); } catch (e) { /* ignore */ }
      };
      v.onseeked = async () => {
        clearTimeout(timer);
        try {
          const sc = Math.min(1, 640 / Math.max(v.videoWidth || 640, v.videoHeight || 640));
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round((v.videoWidth || 640) * sc)); c.height = Math.max(1, Math.round((v.videoHeight || 360) * sc));
          c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
          let q = 0.8, d = c.toDataURL("image/jpeg", q);
          while (d.length > 150000 && q > 0.3) { q -= 0.1; d = c.toDataURL("image/jpeg", q); }
          finish(d.length <= 190000 ? d : fallback());
        } catch (e) { finish(fallback()); }
      };
    });
  }

  // upload to Cloudinary with progress -> returns delivery URL (mp4, max 720px)
  function upload(file, onProgress) {
    return new Promise((resolve, reject) => {
      if (!configured()) { reject(new Error("Video uploads are not set up yet.")); return; }
      const fd = new FormData();
      fd.append("file", file); fd.append("upload_preset", cfg().uploadPreset);
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "https://api.cloudinary.com/v1_1/" + encodeURIComponent(cfg().cloudName) + "/video/upload");
      xhr.upload.onprogress = e => { if (e.lengthComputable && onProgress) onProgress(Math.round(e.loaded / e.total * 100)); };
      xhr.onerror = () => reject(new Error("Upload failed. Check your internet connection."));
      xhr.ontimeout = () => reject(new Error("Upload timed out. Please try again."));
      xhr.timeout = 180000;
      xhr.onload = () => {
        let j = {}; try { j = JSON.parse(xhr.responseText); } catch (e) { /* ignore */ }
        if (xhr.status >= 200 && xhr.status < 300 && j.public_id) {
          resolve("https://res.cloudinary.com/" + encodeURIComponent(cfg().cloudName) + "/video/upload/q_auto,w_720,c_limit/" + j.public_id + ".mp4");
        } else {
          reject(new Error((j.error && j.error.message) ? "Upload failed: " + j.error.message : "Upload failed. Please try again."));
        }
      };
      xhr.send(fd);
    });
  }
  M.video.prepare = prepare; M.video.upload = upload;

  // ---------- compose sheet: Add video ----------
  const row = document.querySelector(".cmp-photo-row");
  const photoBtn = row && row.querySelector(".cmp-photo-btn");
  const prevX = document.querySelector(".cmp-preview button");
  if (!row || !photoBtn) return;
  const st = el("style");
  st.textContent = ".post-video{display:block;width:100%;max-height:70vh;border-radius:16px;margin:10px 0 4px;background:#000;object-fit:contain}" +
    ".vid-prev{position:relative;margin:8px 0}.vid-prev img{width:100%;max-height:260px;object-fit:cover;border-radius:14px;display:block}" +
    ".vid-prev .vp-x{position:absolute;top:8px;right:8px;width:32px;height:32px;border-radius:50%;border:0;background:rgba(0,0,0,.6);color:#fff;font-size:1rem;cursor:pointer}" +
    ".vid-prev .vp-badge{position:absolute;left:10px;bottom:10px;padding:3px 10px;border-radius:999px;background:rgba(0,0,0,.65);color:#fff;font-size:.8rem;font-weight:700}" +
    ".vid-prog{margin:6px 0;font-size:.9rem;opacity:.85}";
  document.head.append(st);

  const vBtn = el("button", "cmp-photo-btn", "🎬 Add video"); vBtn.type = "button";
  const vIn = el("input"); vIn.type = "file"; vIn.accept = "video/*"; vIn.hidden = true;
  row.append(vBtn, vIn);
  const prev = el("div", "vid-prev"); prev.hidden = true;
  const pImg = el("img"), pX = el("button", "vp-x", "✕"), pBadge = el("span", "vp-badge", "");
  pX.type = "button"; pX.setAttribute("aria-label", "Remove video");
  prev.append(pImg, pX, pBadge);
  const prog = el("div", "vid-prog"); prog.hidden = true;
  row.after(prev, prog);

  let picked = null, busy = false;
  function clearVideo() { picked = null; prev.hidden = true; prog.hidden = true; vBtn.textContent = "🎬 Add video"; }
  vBtn.addEventListener("click", () => {
    if (busy) return;
    if (!cloud()) { alert("Video posts need the online version. Please log in."); return; }
    if (!configured()) { alert("Video uploads are not set up yet."); return; }
    vIn.click();
  });
  vIn.addEventListener("change", async () => {
    const f = vIn.files[0]; vIn.value = ""; if (!f) return;
    try {
      const r = await prepare(f);
      if (prevX) prevX.click();            // a post has either a photo or a video
      picked = r; pImg.src = r.poster; pBadge.textContent = "▶ " + Math.max(1, Math.round(r.duration)) + "s";
      prev.hidden = false; vBtn.textContent = "🎬 Change video";
    } catch (e) { alert(e.message || "Could not load that video."); }
  });
  pX.addEventListener("click", () => { if (!busy) clearVideo(); });
  photoBtn.addEventListener("click", () => { if (!busy) clearVideo(); }, true);

  // publish: intercept the compose form when a video is selected
  const form = $("composeForm");
  form.addEventListener("submit", async e => {
    if (!picked) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (busy) return;
    const btn = form.querySelector('button[type="submit"]'), text = $("composeInput").value.trim();
    busy = true; btn.disabled = true; prog.hidden = false; prog.textContent = "Uploading video… 0%";
    try {
      const url = await upload(picked.file, p => { prog.textContent = "Uploading video… " + p + "%"; });
      prog.textContent = "Publishing…";
      await cloud().create(text, picked.poster, url);
      $("composeInput").value = ""; $("composeCount").textContent = "0 / 500";
      clearVideo();
      A.closeSheet("composeSheet"); A.setFilter("foryou"); A.showPage("home"); M.refresh();
    } catch (er) { alert(er.message || "Upload failed. Please try again."); prog.hidden = true; }
    busy = false; btn.disabled = false;
  }, true);
})();
