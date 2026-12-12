/* MEFLUE cloud: Firebase Auth + Firestore (real accounts, shared posts).
   If firebase-config.js is not filled in, the app keeps running in local demo mode. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile, onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, query, orderBy, limit, onSnapshot, addDoc, deleteDoc, updateDoc, doc, arrayUnion, arrayRemove, serverTimestamp }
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
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/invalid-email": "That email doesn't look right.",
    "auth/network-request-failed": "No internet connection.",
    "auth/too-many-requests": "Too many tries. Please wait a bit.",
    "auth/unauthorized-domain": "This website is not authorized in Firebase (Authentication > Settings > Authorized domains).",
    "permission-denied": "Not allowed. Check your Firestore rules."
  };
  return map[e.code] || ("Something went wrong: " + (e.code || e.message));
}

function start() {
  const app = initializeApp(cfg);
  const auth = getAuth(app);
  const db = getFirestore(app);
  let user = null, unsub = null, registering = false;

  const run = async fn => { try { await fn(); } catch (e) { alert(friendly(e)); } };
  const ref = post => doc(db, "posts", post._id);

  window.cloud = {
    ready: true,
    signOut: () => signOut(auth),
    create: text => run(() => addDoc(collection(db, "posts"), {
      uid: user.uid, username: activeUsername, content: text,
      likedBy: [], comments: [], createdAt: serverTimestamp()
    })),
    toggleLike: post => run(() => updateDoc(ref(post), {
      likedBy: post.liked ? arrayRemove(user.uid) : arrayUnion(user.uid)
    })),
    comment: (post, text) => run(() => updateDoc(ref(post), {
      comments: arrayUnion({ uid: user.uid, username: activeUsername, text })
    })),
    remove: post => run(() => deleteDoc(ref(post)))
  };

  function listen() {
    if (unsub) return;
    const q = query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(100));
    unsub = onSnapshot(q, snap => {
      MEFLUE.setPosts(snap.docs.map(d => {
        const x = d.data(), likedBy = x.likedBy || [];
        return {
          id: x.createdAt ? x.createdAt.toMillis() : Date.now(),
          _id: d.id, uid: x.uid, username: x.username, time: "",
          content: x.content, likes: likedBy.length,
          liked: user ? likedBy.includes(user.uid) : false,
          comments: x.comments || []
        };
      }));
    }, e => alert(friendly(e)));
  }

  function enter(u) {
    user = u;
    activeUsername = u.displayName || (u.email || "user").split("@")[0];
    profileData = loadProfile();
    currentUsername.textContent = profileData.displayName;
    authScreen.hidden = true; feedScreen.hidden = false;
    listen();
    MEFLUE.afterLogin();
  }

  onAuthStateChanged(auth, u => {
    if (registering) return;
    if (u) { enter(u); return; }
    user = null;
    if (unsub) { unsub(); unsub = null; }
    MEFLUE.setPosts([]);
    feedScreen.hidden = true; authScreen.hidden = false;
    passwordInput.value = "";
  });

  // Login / Register (capture phase: replaces the old demo login)
  authForm.addEventListener("submit", async e => {
    e.preventDefault(); e.stopImmediatePropagation();
    if (!authForm.reportValidity()) return;
    const email = emailInput.value.trim(), pass = passwordInput.value;
    submitBtn.disabled = true;
    try {
      if (currentMode === "register") {
        registering = true;
        const cred = await createUserWithEmailAndPassword(auth, email, pass);
        await updateProfile(cred.user, { displayName: usernameInput.value.trim() });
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

  // Publish from the feed box
  postForm.addEventListener("submit", e => {
    e.preventDefault(); e.stopImmediatePropagation();
    const t = postInput.value.trim(); if (!t) return;
    window.cloud.create(t);
    postInput.value = ""; characterCount.textContent = "0 / 500";
  }, true);
}
