/* MEFLUE cloud: Firebase Auth + Firestore (real accounts, shared posts,
   online profiles and follows).
   If firebase-config.js is not filled in, the app keeps running in local demo mode. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile, onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, query, orderBy, limit, where, onSnapshot, addDoc, setDoc, getDoc, getDocs, deleteDoc, updateDoc, doc, arrayUnion, arrayRemove, serverTimestamp }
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
  let user = null, unsubs = [], registering = false, warned = false;

  const run = async fn => { try { await fn(); } catch (e) { alert(friendly(e)); } };
  // isang alert lang kahit sunod-sunod ang error ng listeners
  const report = e => {
    if (warned) return;
    warned = true;
    alert(friendly(e));
    setTimeout(() => { warned = false; }, 4000);
  };
  const ref = post => doc(db, "posts", post._id);

  window.cloud = {
    ready: true,
    uid: () => (user ? user.uid : null),
    signOut: () => signOut(auth),
    create: text => run(() => addDoc(collection(db, "posts"), {
      uid: user.uid, username: activeUsername, content: text,
      likedBy: [], comments: [], createdAt: serverTimestamp()
    })),
    toggleLike: post => run(() => updateDoc(ref(post), {
      likedBy: post.liked ? arrayRemove(user.uid) : arrayUnion(user.uid)
    })),
    comment: (post, text) => run(() => updateDoc(ref(post), {
      comments: arrayUnion({ uid: user.uid, username: activeUsername, text, at: Date.now() })
    })),
    remove: post => run(() => deleteDoc(ref(post))),
    // follow = isang dokumento sa "follows": <myUid>_<targetUid>
    toggleFollow: (targetUid, isOn) => run(() => {
      const r = doc(db, "follows", user.uid + "_" + targetUid);
      return isOn
        ? deleteDoc(r)
        : setDoc(r, { follower: user.uid, target: targetUid, createdAt: serverTimestamp() });
    }),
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
      query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(100)),
      snap => {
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
  }

  onAuthStateChanged(auth, u => {
    if (registering) return;
    if (u) { enter(u); return; }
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
    submitBtn.disabled = true;
    try {
      if (currentMode === "register") {
        registering = true;
        const cred = await createUserWithEmailAndPassword(auth, email, pass);
        await updateProfile(cred.user, { displayName: usernameInput.value.trim().slice(0, 30) });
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
