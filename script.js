
/* =================================
   MEFLUE V1.2 - SOCIAL ENGINE
================================= */

// =================================
// ELEMENTS
// =================================

const authScreen = document.getElementById("authScreen");
const feedScreen = document.getElementById("feedScreen");

const authForm = document.getElementById("authForm");
const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");
const switchBtn = document.getElementById("switchBtn");

const formTitle = document.getElementById("formTitle");
const formSubtitle = document.getElementById("formSubtitle");
const usernameGroup = document.getElementById("usernameGroup");

const usernameInput = document.getElementById("username");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const submitBtn = document.getElementById("submitBtn");

const postForm = document.getElementById("postForm");
const postInput = document.getElementById("postInput");
const postsContainer = document.getElementById("postsContainer");
const characterCount = document.getElementById("characterCount");

const currentUsername = document.getElementById("currentUsername");

// =================================
// AUTH INTERFACE
// =================================

let currentMode = "login";
let activeUsername = "MEFLUE User";

function setMode(mode) {

  currentMode = mode;

  const isLogin = mode === "login";

  loginTab.classList.toggle("active", isLogin);
  registerTab.classList.toggle("active", !isLogin);

  formTitle.textContent = isLogin
    ? "Welcome Back"
    : "Create Account";

  formSubtitle.textContent = isLogin
    ? "Sign in to continue to MEFLUE."
    : "Join the MEFLUE community today.";

  usernameGroup.style.display = isLogin ? "none" : "block";
  usernameInput.required = !isLogin;

  submitBtn.textContent = isLogin
    ? "Login to MEFLUE"
    : "Create Account";

  switchBtn.textContent = isLogin
    ? "Create one"
    : "Login here";

  document.getElementById("switchText").firstChild.textContent =
    isLogin
      ? "Don't have an account? "
      : "Already have an account? ";
}

loginTab.addEventListener("click", () => setMode("login"));
registerTab.addEventListener("click", () => setMode("register"));

switchBtn.addEventListener("click", () => {
  setMode(currentMode === "login" ? "register" : "login");
});



// =================================
// DEMO ENTRY
// =================================

authForm.addEventListener("submit", (event) => {

  event.preventDefault();

  if (!authForm.reportValidity()) return;

  activeUsername = currentMode === "register"
    ? usernameInput.value.trim()
    : emailInput.value.split("@")[0];

  if (!activeUsername) {
    activeUsername = "MEFLUE User";
  }

  // LOAD PROFILE
  profileData = loadProfile();

  currentUsername.textContent = profileData.displayName;

  // OPEN HOME FEED
  authScreen.hidden = true;
  feedScreen.hidden = false;

  renderPosts();

  window.scrollTo(0, 0);

  console.log("MEFLUE demo session started.");

});


// =================================
// POST DATA
// =================================

const STORAGE_KEY = "meflue_demo_posts";

const samplePosts = [
  {
    id: 1,
    username: "MEFLUE Community",
    time: "Welcome",
    content: "Welcome to MEFLUE! ✨ A new space to connect, share, and express yourself. This is just the beginning!",
    likes: 12,
    liked: false,
    comments: [
      {
        username: "MEFLUE",
        text: "Let's build something amazing!"
      }
    ]
  },
  {
    id: 2,
    username: "Creative Mind",
    time: "Welcome",
    content: "Every great idea starts somewhere. Keep creating, keep learning, and never stop exploring. 💜",
    likes: 8,
    liked: false,
    comments: []
  }
];

let posts = loadPosts();

function loadPosts() {

  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (error) {
    console.error("Could not load posts:", error);
  }

  return samplePosts.map(post => ({ ...post,
    comments: [...post.comments]
  }));
}

function savePosts() {

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(posts)
    );
  } catch (error) {
    console.error("Could not save posts:", error);
    alert("Unable to save demo posts on this device.");
  }
}

// =================================
// CREATE POST
// =================================

postInput.addEventListener("input", () => {

  characterCount.textContent =
    `${postInput.value.length} / 500`;

});

postForm.addEventListener("submit", (event) => {

  event.preventDefault();

  const content = postInput.value.trim();

  if (!content) return;

  const newPost = {
    id: Date.now(),
    username: activeUsername,
    time: "Just now",
    content: content,
    likes: 0,
    liked: false,
    comments: []
  };

  posts.unshift(newPost);

  savePosts();
  renderPosts();

  postInput.value = "";
  characterCount.textContent = "0 / 500";

});

// =================================
// RENDER POSTS
// =================================

function createElement(tag, className, text) {

  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (text !== undefined) {
    element.textContent = text;
  }

  return element;
}

// Sino ang may-ari ng post? (online: gamit ang uid; demo: gamit ang pangalan)
function isMine(post) {

  if (window.cloud && window.cloud.ready && post.uid) {
    return post.uid === window.cloud.uid();
  }

  return post.username === activeUsername;

}

function renderPosts() {

  postsContainer.replaceChildren();

  posts.forEach(post => {

    const card = createElement("article", "post-card");

    // HEADER

    const header = createElement("div", "post-header");

    const avatar = createElement(
      "div",
      "avatar",
      post.username.charAt(0).toUpperCase()
    );

    const info = createElement("div");
    const name = createElement("strong", "", post.username);
    const time = createElement("p", "", post.time);

    info.append(name, time);

    header.append(avatar, info);

    const postTime = createElement(
      "span",
      "post-time",
      "MEFLUE"
    );

    header.append(postTime);

    // CONTENT

    const content = createElement(
      "div",
      "post-content",
      post.content
    );

    // ACTIONS

    const actions = createElement("div", "post-actions");

    const likeBtn = createElement(
      "button",
      post.liked ? "action-btn liked" : "action-btn",
      `${post.liked ? "♥" : "♡"} ${post.likes} Likes`
    );

    const commentBtn = createElement(
      "button",
      "action-btn",
      `◯ ${post.comments.length} Comments`
    );

    likeBtn.type = "button";
    commentBtn.type = "button";

    likeBtn.addEventListener("click", () => {

      post.liked = !post.liked;

      post.likes += post.liked ? 1 : -1;

      savePosts();
      renderPosts();

    });

    actions.append(likeBtn, commentBtn);

    // COMMENTS

    const commentArea = createElement(
      "div",
      "comment-area"
    );

    const commentList = createElement(
      "div",
      "comment-list"
    );

    post.comments.forEach(comment => {

      const item = createElement("div", "comment-item");

      const commenter = createElement(
        "strong",
        "",
        comment.username
      );

      const commentText = document.createTextNode(
        comment.text
      );

      item.append(commenter, commentText);
      commentList.append(item);

    });

    const commentForm = createElement(
      "form",
      "comment-form"
    );

    const commentInput = createElement("input");

    commentInput.type = "text";
    commentInput.placeholder = "Write a comment...";
    commentInput.maxLength = 200;
    commentInput.required = true;

    const sendBtn = createElement(
      "button",
      "",
      "Send"
    );

    sendBtn.type = "submit";

    commentForm.append(commentInput, sendBtn);

    commentForm.addEventListener("submit", event => {

      event.preventDefault();

      const text = commentInput.value.trim();

      if (!text) return;

      post.comments.push({
        username: activeUsername,
        text: text
      });

      savePosts();
      renderPosts();

    });

    commentArea.append(commentList, commentForm);

    commentBtn.addEventListener("click", () => {

      commentArea.classList.toggle("open");

      if (commentArea.classList.contains("open")) {
        commentInput.focus();
      }

    });

    card.append(
      header,
      content,
      actions,
      commentArea
    );

    postsContainer.append(card);

  });

}


/* =================================
   MEFLUE V1.3 - PROFILE SYSTEM
================================= */

const homePage = document.getElementById("homePage");
const profilePage = document.getElementById("profilePage");

const profileName = document.getElementById("profileName");
const profileHandle = document.getElementById("profileHandle");
const profileBio = document.getElementById("profileBio");
const profileAvatar = document.getElementById("profileAvatar");

const postCount = document.getElementById("postCount");
const myPostsContainer = document.getElementById("myPostsContainer");

const editProfileBtn = document.getElementById("editProfileBtn");
const editProfileForm = document.getElementById("editProfileForm");

const displayNameInput = document.getElementById("displayNameInput");
const bioInput = document.getElementById("bioInput");
const cancelEditBtn = document.getElementById("cancelEditBtn");

const PROFILE_KEY = "meflue_demo_profile";

function loadProfile() {

  try {
    const saved = localStorage.getItem(PROFILE_KEY);

    if (saved) {
      return JSON.parse(saved);
    }
  } catch (error) {
    console.error("Profile loading error:", error);
  }

  return {
    displayName: activeUsername,
    bio: "Welcome to my MEFLUE profile. 💜"
  };
}

let profileData = loadProfile();

function saveProfile() {

  try {
    localStorage.setItem(
      PROFILE_KEY,
      JSON.stringify(profileData)
    );
  } catch (error) {
    console.error("Profile saving error:", error);
    alert("Could not save profile.");
  }

}

function renderProfile() {

  profileName.textContent = profileData.displayName;
  profileHandle.textContent = "@" + activeUsername;
  profileBio.textContent = profileData.bio;

  profileAvatar.textContent =
    profileData.displayName.charAt(0).toUpperCase();

  const myPosts = posts.filter(isMine);

  postCount.textContent = myPosts.length;

  myPostsContainer.replaceChildren();

  if (myPosts.length === 0) {

    const emptyMessage = createElement(
      "div",
      "no-posts",
      "You haven't shared anything yet. Start creating! 💜"
    );

    myPostsContainer.append(emptyMessage);

    return;
  }

  myPosts.forEach(post => {

    const item = createElement(
      "article",
      "my-post-item"
    );

    const content = createElement(
      "p",
      "",
      post.content
    );

    const details = createElement(
      "small",
      "",
      `♥ ${post.likes} Likes  •  ${post.comments.length} Comments`
    );

    item.append(content, details);
    myPostsContainer.append(item);

  });

}

// OPEN EDIT PROFILE

editProfileBtn.addEventListener("click", () => {

  displayNameInput.value = profileData.displayName;
  bioInput.value = profileData.bio;

  editProfileForm.hidden = false;

  editProfileForm.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

});

// SAVE PROFILE

editProfileForm.addEventListener("submit", event => {

  event.preventDefault();

  const newName = displayNameInput.value.trim();
  const newBio = bioInput.value.trim();

  if (!newName) {
    alert("Please enter a display name.");
    return;
  }

  profileData.displayName = newName;
  profileData.bio = newBio;

  saveProfile();
  renderProfile();

  editProfileForm.hidden = true;

  alert("Your profile has been updated!");

});

// CANCEL EDIT

cancelEditBtn.addEventListener("click", () => {

  editProfileForm.hidden = true;

});

// =================================
// BOTTOM NAVIGATION
// =================================

function showPage(page) {

  homePage.hidden = page !== "home";
  profilePage.hidden = page !== "profile";

  if (page === "profile") {
    renderProfile();
    window.scrollTo(0, 0);
  }

  if (page === "home") {
    window.scrollTo(0, 0);
  }

  document.querySelectorAll(".nav-item").forEach(button => {

    button.classList.toggle(
      "active",
      button.dataset.page === page
    );

  });

}

document.querySelectorAll(".nav-item").forEach(button => {

  button.addEventListener("click", () => {

    const page = button.dataset.page;

    if (page === "create") {

      showPage("home");

      postInput.focus();

      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });

      return;
    }

    if (page === "home" || page === "profile") {

      showPage(page);

      return;
    }

    alert(
      `${page.charAt(0).toUpperCase() + page.slice(1)} is coming soon!`
    );

  });

});


   
// NOTIFICATIONS
// =================================

document.getElementById("notificationBtn")
  .addEventListener("click", () => {

    alert("No new notifications yet. Stay tuned!");

  });

// =================================
// FILTER INTERFACE
// =================================

document.querySelectorAll(".filter").forEach(button => {

  button.addEventListener("click", () => {

    document.querySelectorAll(".filter")
      .forEach(item => item.classList.remove("active"));

    button.classList.add("active");

    if (button.textContent !== "For You") {
      alert("This feed filter is coming soon!");
      document.querySelectorAll(".filter")
        .forEach(item => item.classList.remove("active"));
      document.querySelector(".filter").classList.add("active");
    }

  });

});

// =================================
// INITIALIZATION
// =================================

setMode("login");

console.log("MEFLUE V1.2 - Home Feed Ready!");
