/* MEFLUE cloud: Firebase Auth + Firestore (real accounts, shared posts,
   online profiles and follows).
   If firebase-config.js is not filled in, the app keeps running in local demo mode. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile, onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, query, orderBy, limit, where, onSnapshot, addDoc, setDoc, getDoc, getDocs, deleteDoc, updateDoc, doc, arrayUnion, arrayRemove, serverTimestamp, writeBatch }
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

  // Notification para sa ibang user (like / comment / follow). Tahimik kapag pumalya.
  const notify = (to, type, id, extra) => {
    if (!to || to === user.uid) return;
    const data = Object.assign({
      to, from: user.uid, fromName: activeUsername, type,
      createdAt: serverTimestamp(), read: false
    }, extra || {});
    const p = id ? setDoc(doc(db, "notifications", id), data) : addDoc(collection(db, "notifications"), data);
    p.catch(() => {});
  };
  const unnotify = id => { deleteDoc(doc(db, "notifications", id)).catch(() => {}); };

  window.cloud = {
    ready: true,
    uid: () => (user ? user.uid : null),
    signOut: () => signOut(auth),
    create: (text, image) => run(() => addDoc(collection(db, "posts"), Object.assign({
      uid: user.uid, username: activeUsername, content: text,
      likedBy: [], comments: [], createdAt: serverTimestamp()
    }, image ? { image } : {}))),
    toggleLike: post => run(async () => {
      const wasLiked = post.liked, nid = "like_" + post._id + "_" + user.uid;
      await updateDoc(ref(post), {
        likedBy: wasLiked ? arrayRemove(user.uid) : arrayUnion(user.uid)
      });
      if (wasLiked) unnotify(nid);
      else notify(post.uid, "like", nid, { postId: post._id });
    }),
    comment: (post, text) => run(async () => {
      await updateDoc(ref(post), {
        comments: arrayUnion({ uid: user.uid, username: activeUsername, text, at: Date.now() })
      });
      notify(post.uid, "comment", null, { postId: post._id, text: text.slice(0, 100) });
    }),
    remove: post => run(() => deleteDoc(ref(post))),
    // follow = isang dokumento sa "follows": <myUid>_<targetUid>
    toggleFollow: (targetUid, isOn) => run(async () => {
      const r = doc(db, "follows", user.uid + "_" + targetUid);
      const nid = "follow_" + user.uid + "_" + targetUid;
      if (isOn) { await deleteDoc(r); unnotify(nid); }
      else {
        await setDoc(r, { follower: user.uid, target: targetUid, createdAt: serverTimestamp() });
        notify(targetUid, "follow", nid);
      }
    }),
    markNotifsRead: ids => {
      const b = writeBatch(db);
      ids.forEach(i => b.update(doc(db, "notifications", i), { read: true }));
      return b.commit().catch(() => {});
    },
    // Messenger: chats/<uidA_uidB (sorted)>/messages/<id>
    chat: {
      id: other => [user.uid, other].sort().join("_"),
      send: (other, text) => run(async () => {
        const members = [user.uid, other].sort(), cid = members.join("_");
        await setDoc(doc(db, "chats", cid), {
          members, lastMessage: text.slice(0, 100), lastAt: serverTimestamp(),
          lastFrom: user.uid, seen: { [user.uid]: serverTimestamp() }
        }, { merge: true });
        await addDoc(collection(db, "chats", cid, "messages"), {
          from: user.uid, text, createdAt: serverTimestamp()
        });
      }),
      typing: cid => {
        updateDoc(doc(db, "chats", cid), { ["typing." + user.uid]: Date.now() }).catch(() => {});
      },
      markSeen: cid => {
        updateDoc(doc(db, "chats", cid), { ["seen." + user.uid]: serverTimestamp() }).catch(() => {});
      },
      watch: (cid, cb) => onSnapshot(
        query(collection(db, "chats", cid, "messages"), orderBy("createdAt", "asc"), limit(200)),
        snap => cb(snap.docs.map(d => {
          const x = d.data();
          return { id: d.id, from: x.from, text: x.text, ts: x.createdAt ? x.createdAt.toMillis() : Date.now() };
        })), report)
    },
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
            comments: x.comments || [],
            image: typeof x.image === "string" ? x.image : ""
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

    // notifications para sa akin (galing sa ibang tao)
    unsubs.push(onSnapshot(
      query(collection(db, "notifications"), where("to", "==", myUid)),
      snap => MEFLUE.setNotifs(snap.docs.map(d => {
        const x = d.data();
        return {
          id: d.id, type: x.type, from: x.from, fromName: x.fromName || "",
          text: x.text || "", ts: x.createdAt ? x.createdAt.toMillis() : Date.now(), read: !!x.read
        };
      })), report));

    // mga usapan ko (Messenger)
    unsubs.push(onSnapshot(
      query(collection(db, "chats"), where("members", "array-contains", myUid)),
      snap => MEFLUE.setChats(snap.docs.map(d => {
        const x = d.data();
        const other = (x.members || []).find(m => m !== myUid);
        const ms = v => (v && v.toMillis ? v.toMillis() : 0);
        const seen = ms(x.seen && x.seen[myUid]);
        const ts = x.lastAt ? x.lastAt.toMillis() : Date.now();
        return {
          id: d.id, other, last: x.lastMessage || "",
          lastFrom: x.lastFrom, ts, unread: x.lastFrom !== myUid && ts > seen,
          otherSeen: ms(x.seen && x.seen[other]),
          otherTyping: Number(x.typing && x.typing[other]) || 0
        };
      })), report));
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
