/* MEFLUE cloud: Firebase Auth + Firestore (real accounts, shared posts,
   online profiles and follows).
   If firebase-config.js is not filled in, the app keeps running in local demo mode. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { initializeAppCheck, ReCaptchaV3Provider }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile, onAuthStateChanged, sendEmailVerification, sendPasswordResetEmail, EmailAuthProvider, reauthenticateWithCredential, deleteUser }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, query, orderBy, limit, where, onSnapshot, addDoc, setDoc, getDoc, getDocs, deleteDoc, updateDoc, doc, arrayUnion, arrayRemove, deleteField, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const cfg = window.FIREBASE_CONFIG;
if (!cfg || !cfg.apiKey || cfg.apiKey.startsWith("PASTE")) {
  console.warn("MEFLUE: Firebase not configured, running in local demo mode.");
} else {
  start();
}

function friendly(e) {
  const map = {
    "auth/email-already-in-use": "That email is already registered. Try logging in.",
    "auth/invalid-credential": "Wrong email or password.",
    "auth/wrong-password": "Wrong email or password.",
    "auth/user-not-found": "No account with that email. Tap Register.",
    "auth/weak-password": "Password is too weak. Use at least 8 characters.",
    "auth/invalid-email": "That email doesn't look right.",
    "auth/network-request-failed": "No internet connection.",
    "auth/too-many-requests": "Too many tries. Please wait a bit.",
    "auth/missing-email": "Type your email first.",
    "auth/unauthorized-domain": "This website is not authorized in Firebase (Authentication > Settings > Authorized domains).",
    "permission-denied": "Action not allowed. Please verify your email first (see the banner at the top), then tap \"I've verified\"."
  };
  // Verified account but still denied: the problem is not the email. Say so instead of the misleading banner text.
  if (e.code === "permission-denied" && window.__meflueVerified && window.__meflueVerified()) {
    return "This action was refused by the server rules (permission-denied). Please reload the app and try again. If it keeps happening, the latest Firestore rules may not be published yet.";
  }
  return map[e.code] || ("Something went wrong: " + (e.code || e.message));
}

function start() {
  const app = initializeApp(cfg);
  // App Check (libre): ang MEFLUE app mo lang ang makakagamit ng database. Kailangan ang appCheckSiteKey sa firebase-config.js
  if (cfg.appCheckSiteKey) {
    try {
      initializeAppCheck(app, { provider: new ReCaptchaV3Provider(cfg.appCheckSiteKey), isTokenAutoRefreshEnabled: true });
    } catch (e) { console.warn("MEFLUE: App Check failed to start", e); }
  }
  const auth = getAuth(app);
  const db = getFirestore(app);
  let user = null, unsubs = [], registering = false, warned = false;
  window.__meflueVerified = () => !!(auth.currentUser && auth.currentUser.emailVerified);

  // Firestore sees the email_verified claim only after the ID token is refreshed. If an action is denied but the
  // account IS verified, refresh the token silently and retry once before showing any message.
  const freshToken = async () => {
    const u = auth.currentUser; if (!u) return false;
    try { await u.reload(); if (!u.emailVerified) return false; await u.getIdToken(true); return true; } catch (e) { return false; }
  };
  const run = async fn => {
    try { await fn(); }
    catch (e) {
      if (e && e.code === "permission-denied" && await freshToken()) {
        try { await fn(); MEFLUE.setVerified(true); return; } catch (e2) { e = e2; }
      }
      alert(friendly(e));
    }
  };
  // isang alert lang kahit sunod-sunod ang error ng listeners
  const report = e => {
    if (warned) return;
    warned = true;
    alert(friendly(e));
    setTimeout(() => { warned = false; }, 4000);
  };
  const ref = post => doc(db, "posts", post._id);

  // Notification para sa ibang user (like / comment / follow). Tahimik kung pumalya.
  const notify = (to, type, nid, post, text) => {
    if (!user || !to || to === user.uid) return;
    const data = {
      to, from: user.uid, fromName: activeUsername.slice(0, 30), type,
      postId: post ? post._id : "", text: (text || "").slice(0, 80),
      read: false, createdAt: serverTimestamp()
    };
    const p = nid ? setDoc(doc(db, "notifications", nid), data) : addDoc(collection(db, "notifications"), data);
    p.catch(() => { /* existing notification o hindi pinayagan: okay lang */ });
  };
  const chatId = other => [user.uid, other].sort().join("_");
  const ms = t => (t && t.toMillis) ? t.toMillis() : Date.now();

  window.cloud = {
    ready: true,
    uid: () => (user ? user.uid : null),
    signOut: () => signOut(auth),
    // ---------- email verification / forgot password ----------
    emailVerified: () => !!(user && user.emailVerified),
    email: () => (user && user.email) || "",
    resetPassword: async () => {
      try { await sendPasswordResetEmail(auth, auth.currentUser.email); return true; }
      catch (e) { alert(friendly(e)); return false; }
    },
    report: async text => {
      try {
        await addDoc(collection(db, "reports"), { uid: user.uid, message: String(text).slice(0, 500), createdAt: serverTimestamp() });
        return true;
      } catch (e) { alert(friendly(e)); return false; }
    },
    // ---------- ADMIN (kailangan ng admins/<uid> document sa Firestore) ----------
    isAdmin: async () => {
      try { const s = await getDoc(doc(db, "admins", user.uid)); return s.exists(); } catch (e) { return false; }
    },
    adminReports: async () => {
      const s = await getDocs(query(collection(db, "reports"), orderBy("createdAt", "desc"), limit(100)));
      return s.docs.map(d => ({ id: d.id, uid: d.data().uid, message: d.data().message || "", ts: ms(d.data().createdAt) }));
    },
    adminGetPost: async id => {
      const s = await getDoc(doc(db, "posts", id));
      return s.exists() ? s.data() : null;
    },
    adminDeletePost: async id => {
      try { await deleteDoc(doc(db, "posts", id)); return true; } catch (e) { alert(friendly(e)); return false; }
    },
    adminDeleteReport: async id => {
      try { await deleteDoc(doc(db, "reports", id)); return true; } catch (e) { alert(friendly(e)); return false; }
    },
    resendVerification: async () => {
      try { await sendEmailVerification(auth.currentUser); return true; }
      catch (e) { alert(friendly(e)); return false; }
    },
    block: uid => run(() => setDoc(doc(db, "blocks", user.uid + "_" + uid), { blocker: user.uid, target: uid, createdAt: serverTimestamp() })),
    unblock: uid => run(() => deleteDoc(doc(db, "blocks", user.uid + "_" + uid))),
    // Permanently deletes the account and the data tied to it (posts, stories, follows, friends, blocks, notifications, profile).
    // Chat messages stay with the other person. Needs the password again (Firebase requires a recent sign-in).
    deleteAccount: async password => {
      try {
        const u = auth.currentUser;
        if (!u || !u.email) throw new Error("not-signed-in");
        await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, password));
        const me = u.uid;
        const wipe = async q => { const s = await getDocs(q); await Promise.all(s.docs.map(d => deleteDoc(d.ref))); };
        await wipe(query(collection(db, "posts"), where("uid", "==", me)));
        await wipe(query(collection(db, "stories"), where("uid", "==", me)));
        await wipe(query(collection(db, "follows"), where("follower", "==", me)));
        await wipe(query(collection(db, "friendRequests"), where("from", "==", me)));
        await wipe(query(collection(db, "friendRequests"), where("to", "==", me)));
        await wipe(query(collection(db, "friends"), where("members", "array-contains", me)));
        await wipe(query(collection(db, "blocks"), where("blocker", "==", me)));
        await wipe(query(collection(db, "notifications"), where("to", "==", me)));
        await deleteDoc(doc(db, "users", me));
        stopListening();
        await deleteUser(u);
        return true;
      } catch (e) {
        if (e && (e.code === "auth/wrong-password" || e.code === "auth/invalid-credential")) alert("Wrong password.");
        else alert(friendly(e));
        return false;
      }
    },
    checkVerified: async () => {
      try { await auth.currentUser.reload(); } catch (e) { /* offline */ }
      const ok = !!(auth.currentUser && auth.currentUser.emailVerified);
      // i-refresh ang token para makita ng Firestore Rules na verified na (email_verified)
      if (ok) { try { await auth.currentUser.getIdToken(true); } catch (e) { /* offline */ } }
      return ok;
    },
    create: (text, image, video) => run(() => {
      const data = {
        uid: user.uid, username: activeUsername, content: text || "",
        likedBy: [], comments: [], createdAt: serverTimestamp()
      };
      if (image) data.image = image;   // JPEG data URL (compressed; poster for videos)
      if (video) data.video = video;   // Cloudinary video URL
      return addDoc(collection(db, "posts"), data);
    }),
    toggleLike: post => run(async () => {
      await updateDoc(ref(post), {
        likedBy: post.liked ? arrayRemove(user.uid) : arrayUnion(user.uid)
      });
      if (!post.liked) notify(post.uid, "like", "like_" + post._id + "_" + user.uid, post, post.content);
    }),
    // reaction: ❤️ 👍 😂 😮 😢 😡 ... (likedBy = sino ang may reaction; reacts = anong emoji)
    react: (post, emoji) => run(async () => {
      const was = post.myReact || (post.liked ? "❤️" : "");
      const upd = {};
      if (was === emoji) {
        upd.likedBy = arrayRemove(user.uid);
        upd["reacts." + user.uid] = deleteField();
      } else {
        upd.likedBy = arrayUnion(user.uid);
        upd["reacts." + user.uid] = emoji;
      }
      await updateDoc(ref(post), upd);
      if (was !== emoji && !post.liked) notify(post.uid, "like", "like_" + post._id + "_" + user.uid, post, emoji + " " + post.content);
    }),
    comment: (post, text) => run(async () => {
      await updateDoc(ref(post), {
        comments: arrayUnion({ uid: user.uid, username: activeUsername, text, at: Date.now() })
      });
      notify(post.uid, "comment", null, post, text);
    }),
    remove: post => run(() => deleteDoc(ref(post))),
    // follow = isang dokumento sa "follows": <myUid>_<targetUid>
    toggleFollow: (targetUid, isOn) => run(async () => {
      const r = doc(db, "follows", user.uid + "_" + targetUid);
      if (isOn) { await deleteDoc(r); return; }
      await setDoc(r, { follower: user.uid, target: targetUid, createdAt: serverTimestamp() });
      notify(targetUid, "follow", "follow_" + user.uid + "_" + targetUid, null, "");
    }),


    // ---------- stories (24 oras) ----------
    addStory: (image, caption, video) => run(() => {
      const data = {
        uid: user.uid, username: activeUsername.slice(0, 30), image,
        caption: String(caption || "").slice(0, 100), createdAt: serverTimestamp()
      };
      if (video) data.video = video;
      return addDoc(collection(db, "stories"), data);
    }),
    deleteStory: id => run(() => deleteDoc(doc(db, "stories", id))),

    // ---------- friend requests ----------
    sendFriendRequest: target => run(async () => {
      if (!target || target === user.uid) return;
      await setDoc(doc(db, "friendRequests", user.uid + "_" + target),
        { from: user.uid, to: target, fromName: activeUsername.slice(0, 30), createdAt: serverTimestamp() });
      notify(target, "friend", "freq_" + user.uid + "_" + target, null, "");
    }),
    cancelFriendRequest: target => run(() => deleteDoc(doc(db, "friendRequests", user.uid + "_" + target))),
    declineFriendRequest: from => run(() => deleteDoc(doc(db, "friendRequests", from + "_" + user.uid))),
    acceptFriendRequest: from => run(async () => {
      await setDoc(doc(db, "friends", chatId(from)),
        { members: [user.uid, from].sort(), createdAt: serverTimestamp() });
      await deleteDoc(doc(db, "friendRequests", from + "_" + user.uid));
      notify(from, "friendok", "fok_" + user.uid + "_" + from, null, "");
    }),
    unfriend: other => run(() => deleteDoc(doc(db, "friends", chatId(other)))),

    // ---------- notifications ----------
    markNotifsRead: ids => ids.forEach(id =>
      updateDoc(doc(db, "notifications", id), { read: true }).catch(() => {})),
    clearNotifs: ids => ids.forEach(id =>
      deleteDoc(doc(db, "notifications", id)).catch(() => {})),

    // ---------- messenger ----------
    chatId: other => chatId(other),
    sendMessage: (other, text) => run(async () => {
      text = String(text || "").trim().slice(0, 1000);
      if (!text || !other || other === user.uid) return;
      const id = chatId(other);
      await setDoc(doc(db, "chats", id), {
        members: [user.uid, other].sort(),
        lastMessage: text.slice(0, 60), lastFrom: user.uid,
        lastAt: serverTimestamp(), lastRead: { [user.uid]: Date.now() }
      }, { merge: true });
      await addDoc(collection(db, "chats", id, "messages"),
        { from: user.uid, text, createdAt: serverTimestamp() });
    }),
    markChatRead: other => {
      if (!user || !other) return;
      setDoc(doc(db, "chats", chatId(other)), { lastRead: { [user.uid]: Date.now() } }, { merge: true })
        .catch(() => {});
    },
    watchChat: (other, cb) => onSnapshot(
      query(collection(db, "chats", chatId(other), "messages"), orderBy("createdAt", "asc"), limit(200)),
      snap => cb(snap.docs.map(d => { const x = d.data(); return { id: d.id, from: x.from, text: x.text, at: ms(x.createdAt) }; })),
      () => cb([])),
    // ilan ang follower at following ng isang user (para sa profile ng iba)
    counts: async uid => {
      const [a, b] = await Promise.all([
        getDocs(query(collection(db, "follows"), where("target", "==", uid))),
        getDocs(query(collection(db, "follows"), where("follower", "==", uid)))
      ]);
      return { followers: a.size, following: b.size };
    },
    saveProfile: p => run(() => updateDoc(doc(db, "users", user.uid), {
      displayName: p.displayName, bio: p.bio || "", photo: p.photo || ""
    }))
  };

  // Ang "Save" ng Edit Profile / larawan ay mapupunta na sa Firestore
  window.saveProfile = () => window.cloud.saveProfile(profileData);

  // Gumawa ng profile doc kung wala pa (unang login ng account)
  async function ensureProfile(u) {
    const r = doc(db, "users", u.uid);
    const snap = await getDoc(r);
    if (snap.exists()) return;
    const name = (u.displayName || (u.email || "user").split("@")[0]).slice(0, 30);
    await setDoc(r, {
      username: name, displayName: name,
      bio: "Welcome to my MEFLUE profile. 💜", photo: "",
      createdAt: serverTimestamp()
    });
  }

  function listen() {
    if (unsubs.length) return;
    const myUid = user.uid;

    // posts
    unsubs.push(onSnapshot(
      query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(50)),
      snap => {
        MEFLUE.setPosts(snap.docs.map(d => {
          const x = d.data(), likedBy = x.likedBy || [];
          return {
            id: x.createdAt ? x.createdAt.toMillis() : Date.now(),
            _id: d.id, uid: x.uid, username: x.username, time: "",
            content: x.content, image: x.image || "", video: x.video || "", likes: likedBy.length,
            liked: user ? likedBy.includes(user.uid) : false,
            reacts: x.reacts || {},
            myReact: (user && x.reacts && x.reacts[user.uid]) || "",
            comments: x.comments || []
          };
        }));
      }, report));

    // mga user (profile ng lahat, para sa Explore at sa litrato sa posts)
    unsubs.push(onSnapshot(collection(db, "users"), snap => {
      const map = {};
      snap.docs.forEach(d => { map[d.id] = d.data(); });
      const me = map[myUid];
      if (me) {
        profileData = {
          displayName: me.displayName || activeUsername,
          bio: me.bio || "",
          photo: me.photo || ""
        };
        currentUsername.textContent = profileData.displayName;
      }
      MEFLUE.setUsers(map);
    }, report));

    // sino ang sinusundan ko
    unsubs.push(onSnapshot(
      query(collection(db, "follows"), where("follower", "==", myUid)),
      snap => MEFLUE.setFollowing(snap.docs.map(d => d.data().target)), report));

    // mga na-block ko
    unsubs.push(onSnapshot(
      query(collection(db, "blocks"), where("blocker", "==", myUid)),
      snap => MEFLUE.setBlocked(snap.docs.map(d => d.data().target)), report));

    // mga notification ko
    unsubs.push(onSnapshot(
      query(collection(db, "notifications"), where("to", "==", myUid)),
      snap => MEFLUE.setNotifs(snap.docs.map(d => {
        const x = d.data();
        return { id: d.id, type: x.type, from: x.from, fromName: x.fromName, text: x.text,
                 read: !!x.read, ts: ms(x.createdAt) };
      })), report));

    // mga usapan (chats) ko
    unsubs.push(onSnapshot(
      query(collection(db, "chats"), where("members", "array-contains", myUid)),
      snap => MEFLUE.setChats(snap.docs.map(d => {
        const x = d.data(), other = (x.members || []).find(m => m !== myUid);
        return { id: d.id, other, lastMessage: x.lastMessage || "", lastFrom: x.lastFrom,
                 lastAt: ms(x.lastAt), lastRead: (x.lastRead && x.lastRead[myUid]) || 0 };
      })), report));


    // stories (huling 60; 24 oras lang ang ipinapakita)
    unsubs.push(onSnapshot(
      query(collection(db, "stories"), orderBy("createdAt", "desc"), limit(60)),
      snap => {
        const arr = snap.docs.map(d => { const x = d.data();
          return { id: d.id, uid: x.uid, username: x.username, image: x.image, video: x.video || "", caption: x.caption || "", at: ms(x.createdAt) }; });
        MEFLUE.setStories(arr);
        // linisin ang sarili kong expired stories
        arr.filter(s => s.uid === myUid && Date.now() - s.at > 86400000)
           .forEach(s => deleteDoc(doc(db, "stories", s.id)).catch(() => {}));
      }, report));

    // friend requests (papasok / palabas) at mga friend ko
    let reqIn = [], reqOut = [];
    unsubs.push(onSnapshot(query(collection(db, "friendRequests"), where("to", "==", myUid)),
      snap => { reqIn = snap.docs.map(d => ({ uid: d.data().from, ts: ms(d.data().createdAt) })); MEFLUE.setFriendRequests(reqIn, reqOut); }, report));
    unsubs.push(onSnapshot(query(collection(db, "friendRequests"), where("from", "==", myUid)),
      snap => { reqOut = snap.docs.map(d => d.data().to); MEFLUE.setFriendRequests(reqIn, reqOut); }, report));
    unsubs.push(onSnapshot(query(collection(db, "friends"), where("members", "array-contains", myUid)),
      snap => MEFLUE.setFriends(snap.docs.map(d => (d.data().members || []).find(m => m !== myUid)).filter(Boolean)), report));

    // ilan ang sumusunod sa akin
    unsubs.push(onSnapshot(
      query(collection(db, "follows"), where("target", "==", myUid)),
      snap => MEFLUE.setFollowers(snap.size), report));
  }

  function stopListening() {
    unsubs.forEach(fn => { try { fn(); } catch (e) { /* ignore */ } });
    unsubs = [];
  }

  function enter(u) {
    user = u;
    activeUsername = (u.displayName || (u.email || "user").split("@")[0]).slice(0, 30);
    profileData = { displayName: activeUsername, bio: "Welcome to my MEFLUE profile. 💜", photo: "" };
    currentUsername.textContent = profileData.displayName;
    authScreen.hidden = true; feedScreen.hidden = false;
    listen();
    ensureProfile(u).catch(report);
    MEFLUE.afterLogin();
    MEFLUE.setVerified(!!u.emailVerified);
    // sync the verified state + ID token right after login so Firestore Rules see email_verified
    freshToken().then(ok => { if (ok) MEFLUE.setVerified(true); });
  }

  const release = () => document.documentElement.classList.remove("restoring");
  onAuthStateChanged(auth, u => {
    if (registering) return;
    if (u) { try { localStorage.setItem("meflue_session", "1"); } catch (e) { /* ignore */ } enter(u); release(); return; }
    try { localStorage.removeItem("meflue_session"); } catch (e) { /* ignore */ }
    release();
    user = null;
    stopListening();
    MEFLUE.reset();
    MEFLUE.setPosts([]);
    feedScreen.hidden = true; authScreen.hidden = false;
    passwordInput.value = "";
  });

  // Login / Register (capture phase: replaces the old demo login)
  authForm.addEventListener("submit", async e => {
    e.preventDefault(); e.stopImmediatePropagation();
    if (!authForm.reportValidity()) return;
    const email = emailInput.value.trim(), pass = passwordInput.value;
    if (currentMode === "register") {
      if (pass.length < 8) { alert("Password must be at least 8 characters."); return; }
      if (usernameInput.value.trim().length < 3) { alert("Username must be at least 3 characters."); return; }
    }
    submitBtn.disabled = true;
    try {
      if (currentMode === "register") {
        registering = true;
        const cred = await createUserWithEmailAndPassword(auth, email, pass);
        await updateProfile(cred.user, { displayName: usernameInput.value.trim().slice(0, 30) });
        // padalhan ng verification email (tahimik kung pumalya; may Resend button)
        try { await sendEmailVerification(cred.user); } catch (er2) { /* ignore */ }
        registering = false;
        enter(auth.currentUser);
      } else {
        await signInWithEmailAndPassword(auth, email, pass);
      }
    } catch (er) {
      registering = false;
      alert(friendly(er));
    }
    submitBtn.disabled = false;
  }, true);

  // Forgot password (link sa ilalim ng login button)
  const forgot = document.createElement("button");
  forgot.type = "button"; forgot.id = "forgotBtn"; forgot.textContent = "Forgot password?";
  forgot.style.cssText = "display:block;margin:12px auto 0;background:none;border:0;color:#a56cff;font-size:.95rem;text-decoration:underline;cursor:pointer";
  submitBtn.after(forgot);
  forgot.addEventListener("click", async () => {
    const email = emailInput.value.trim();
    if (!email) { alert("Type your email in the Email box first, then tap Forgot password."); emailInput.focus(); return; }
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (er) {
      // huwag ipakita kung may account o wala (privacy); network/format errors lang ang sasabihin
      if (er.code === "auth/invalid-email" || er.code === "auth/network-request-failed" || er.code === "auth/too-many-requests") { alert(friendly(er)); return; }
    }
    alert("If an account exists for that email, we have sent a password reset link. Please check your inbox and spam folder.");
  });

  // Publish from the feed box
  postForm.addEventListener("submit", e => {
    e.preventDefault(); e.stopImmediatePropagation();
    const t = postInput.value.trim(); if (!t) return;
    window.cloud.create(t);
    postInput.value = ""; characterCount.textContent = "0 / 500";
  }, true);
}