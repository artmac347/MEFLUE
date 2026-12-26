// MEFLUE Firebase web config (safe to be public; Firestore rules protect the data)
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyBtcqTzZvf4rq8mfzE5OSaquh2tPk2BLKs",
  authDomain: "meflue.firebaseapp.com",
  projectId: "meflue",
  storageBucket: "meflue.firebasestorage.app",
  messagingSenderId: "765565815573",
  appId: "1:765565815573:web:c39baeb0e0b141beaef71c",
  measurementId: "G-0PJDGFDFEF",
  // App Check (libre): ilagay dito ang reCAPTCHA v3 SITE key (hindi secret key). Iwang blanko kung wala pa.
  appCheckSiteKey: ""
};

// Video uploads (Cloudinary free plan). Fill these in after creating your Cloudinary account + UNSIGNED upload preset.
// Both values are public by design (they are not secrets). Leave blank to turn video uploads off.
window.CLOUDINARY = { cloudName: "xaug7fkv", uploadPreset: "meflue_unsigned" };
