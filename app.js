
const SUPABASE_URL = "https://xbspmtwyxdfquzgtmywf.supabase.co";
const SUPABASE_KEY = "sb_publishable_BJmZEJPw-vrGyyQYaCjA3g_pMR6Z2ba";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);

let currentUser = null;
let isSignup = false;
let projects = [];
let mediaRecorder = null;
let recordedChunks = [];
let audioUrl = null;

const authScreen = $("authScreen");
const app = $("app");

function status(id, message, error = false) {
  const el = $(id);
  if (!el) return;
  el.textContent = message;
  el.classList.toggle("error", error);
}

function initials(name) {
  return (name || "M").trim().charAt(0).toUpperCase();
}

function showApp() {
  authScreen.classList.add("hidden");
  app.classList.remove("hidden");
}

function showAuth() {
  app.classList.add("hidden");
  authScreen.classList.remove("hidden");
}

function goToPage(page) {
  document.querySelectorAll(".page").forEach(el => el.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(el => el.classList.toggle("active", el.dataset.page === page));
  const target = $("page-" + page);
  if (target) target.classList.add("active");

  const titles = {
    home: "Home",
    studio: "Studio",
    discover: "Discover",
    library: "My Library",
    profile: "My Profile",
    settings: "Settings",
    membership: "EVERYONE'S MUSIC+"
  };
  $("pageTitle").textContent = titles[page] || "Home";
  $("sidebar").classList.remove("open");

  if (page === "library" || page === "home") loadProjects();
  if (page === "profile") loadProfile();
  if (page === "settings") $("settingsEmail").textContent = currentUser?.email || "";
}

document.addEventListener("click", event => {
  const pageButton = event.target.closest("[data-page]");
  if (pageButton) {
    event.preventDefault();
    goToPage(pageButton.dataset.page);
  }
});

$("menuBtn").addEventListener("click", () => $("sidebar").classList.toggle("open"));

function setAuthMode(signup) {
  isSignup = signup;
  $("authSubmit").textContent = signup ? "Create account" : "Sign in";
  $("authMode").textContent = signup ? "Sign in instead" : "Create an account";
  $("authPrompt").textContent = signup ? "Already have an account?" : "New here?";
  $("password").autocomplete = signup ? "new-password" : "current-password";
  status("authStatus", "");
}

$("authMode").addEventListener("click", () => setAuthMode(!isSignup));

$("authForm").addEventListener("submit", async event => {
  event.preventDefault();
  const email = $("email").value.trim();
  const password = $("password").value;
  $("authSubmit").disabled = true;
  status("authStatus", isSignup ? "Creating your account..." : "Signing in...");

  try {
    let result;
    if (isSignup) {
      result = await db.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: "https://rylo23k.github.io/EVERYONE-S-MUSIC-Owned-by-RYLO23K/"
        }
      });
    } else {
      result = await db.auth.signInWithPassword({ email, password });
    }

    if (result.error) throw result.error;

    if (isSignup && !result.data.session) {
      status("authStatus", "Account created. Check your email to confirm your address, then return here to sign in.");
    } else if (result.data.session) {
      currentUser = result.data.user;
      await enterWorkspace();
    } else {
      status("authStatus", "Please check your email and sign in.");
    }
  } catch (error) {
    status("authStatus", error.message || "Authentication failed.", true);
  } finally {
    $("authSubmit").disabled = false;
  }
});

async function enterWorkspace() {
  if (!currentUser) return;
  showApp();
  $("sideEmail").textContent = currentUser.email || "";
  $("settingsEmail").textContent = currentUser.email || "";
  await loadProfile();
  await loadProjects();
  goToPage("home");
}

async function signOut() {
  const { error } = await db.auth.signOut();
  if (error) {
    alert(error.message);
    return;
  }
  currentUser = null;
  showAuth();
}

$("signOut").addEventListener("click", signOut);
$("settingsSignOut").addEventListener("click", signOut);

db.auth.onAuthStateChange(async (_event, session) => {
  if (session?.user) {
    currentUser = session.user;
    await enterWorkspace();
  } else {
    currentUser = null;
    showAuth();
  }
});

async function loadProfile() {
  if (!currentUser) return;
  const { data, error } = await db
    .from("profiles")
    .select("artist_name,bio")
    .eq("id", currentUser.id)
    .maybeSingle();

  if (error) {
    status("profileStatus", "Profile table needs setup in Supabase.", true);
    return;
  }

  const name = data?.artist_name || currentUser.email?.split("@")[0] || "My account";
  $("artistName").value = data?.artist_name || "";
  $("artistBio").value = data?.bio || "";
  $("sideName").textContent = name;
  $("sideAvatar").textContent = initials(name);
  $("topAvatar").textContent = initials(name);
  $("profileAvatar").textContent = initials(name);
}

$("profileForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!currentUser) return;

  const artist_name = $("artistName").value.trim();
  const bio = $("artistBio").value.trim();

  if (!artist_name) {
    status("profileStatus", "Please enter an artist name.", true);
    return;
  }

  const { error } = await db.from("profiles").upsert({
    id: currentUser.id,
    artist_name,
    bio,
    updated_at: new Date().toISOString()
  });

  if (error) {
    status("profileStatus", error.message, true);
    return;
  }

  $("sideName").textContent = artist_name;
  $("sideAvatar").textContent = initials(artist_name);
  $("topAvatar").textContent = initials(artist_name);
  $("profileAvatar").textContent = initials(artist_name);
  status("profileStatus", "Profile saved.");
});

async function loadProjects() {
  if (!currentUser) return;

  const { data, error } = await db
    .from("projects")
    .select("id,title,created_at")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    $("homeProjects").innerHTML = '<div class="empty-state">Project database needs setup. Follow the Supabase SQL step below.</div>';
    $("libraryProjects").innerHTML = '<div class="empty-state">Project database needs setup. Follow the Supabase SQL step below.</div>';
    return;
  }

  projects = data || [];
  renderProjects();
}

function projectCard(project) {
  const card = document.createElement("article");
  card.className = "project-card";

  const art = document.createElement("div");
  art.className = "project-art";
  art.textContent = "♫";

  const title = document.createElement("h4");
  title.textContent = project.title;

  const date = document.createElement("small");
  date.textContent = new Date(project.created_at).toLocaleDateString();

  const remove = document.createElement("button");
  remove.className = "outline";
  remove.textContent = "Delete project";
  remove.addEventListener("click", () => deleteProject(project.id));

  card.append(art, title, date, remove);
  return card;
}

function renderProjects() {
  $("homeProjects").replaceChildren();
  $("libraryProjects").replaceChildren();

  if (!projects.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No saved projects yet. Open Studio to start creating.";
    $("homeProjects").append(empty.cloneNode(true));
    $("libraryProjects").append(empty);
    return;
  }

  projects.forEach(project => {
    $("homeProjects").append(projectCard(project));
    $("libraryProjects").append(projectCard(project));
  });
}

$("saveProject").addEventListener("click", async () => {
  if (!currentUser) return;
  const title = $("projectName").value.trim();

  if (!title) {
    status("studioStatus", "Give your project a name first.", true);
    return;
  }

  $("saveProject").disabled = true;
  const { error } = await db.from("projects").insert({
    user_id: currentUser.id,
    title
  });
  $("saveProject").disabled = false;

  if (error) {
    status("studioStatus", error.message, true);
    return;
  }

  status("studioStatus", "Project saved to your private library.");
  await loadProjects();
});

async function deleteProject(id) {
  if (!confirm("Delete this project from your library?")) return;
  const { error } = await db.from("projects").delete().eq("id", id);
  if (error) {
    alert(error.message);
    return;
  }
  await loadProjects();
}

$("audioFile").addEventListener("change", event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (audioUrl) URL.revokeObjectURL(audioUrl);
  audioUrl = URL.createObjectURL(file);
  $("player").src = audioUrl;
  $("audioName").textContent = file.name;
  $("audioState").textContent = "AUDIO LOADED";
  if (!$("projectName").value) {
    $("projectName").value = file.name.replace(/\.[^/.]+$/, "");
  }
});

$("playBtn").addEventListener("click", async () => {
  if (!$("player").src) {
    status("studioStatus", "Import an audio file or record something first.", true);
    return;
  }
  try {
    await $("player").play();
  } catch (error) {
    status("studioStatus", "Unable to play this audio file.", true);
  }
});

$("stopBtn").addEventListener("click", () => {
  $("player").pause();
  $("player").currentTime = 0;
});

$("recordBtn").addEventListener("click", async () => {
  if (mediaRecorder?.state === "recording") {
    mediaRecorder.stop();
    $("recordBtn").textContent = "● Record microphone";
    return;
  }

  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    status("studioStatus", "Microphone recording is not supported in this browser.", true);
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(stream);

    mediaRecorder.ondataavailable = event => {
      if (event.data.size) recordedChunks.push(event.data);
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: mediaRecorder.mimeType || "audio/webm" });
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      audioUrl = URL.createObjectURL(blob);
      $("player").src = audioUrl;
      $("audioName").textContent = "New microphone recording";
      $("audioState").textContent = "RECORDING READY";
      stream.getTracks().forEach(track => track.stop());
      status("studioStatus", "Recording ready. Play it or save the project name.");
    };

    mediaRecorder.start();
    $("recordBtn").textContent = "■ Stop recording";
    status("studioStatus", "Recording... Press Stop recording when finished.");
  } catch (error) {
    status("studioStatus", "Microphone permission was denied or unavailable.", true);
  }
});
