
const $ = id => document.getElementById(id);

// ==========================================
// EVERYONES MUSIC — BY RYLO23K
// ==========================================

// 1. SUPABASE CONNECTION
const SUPABASE_URL = "https://xbspmtwyxdfquzgtmywf.supabase.co";
const SUPABASE_KEY = "sb_publishable_BJmZEJPw-vrGyyQYaCjA3g_pMR6Z2ba";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// 2. PAGE SETUP
$("year").textContent = new Date().getFullYear();

const modal = $("authModal");
let authMode = "signup";

// 3. OPEN SIGNUP AND LOGIN
function openAuth(mode) {
  authMode = mode;

  $("modalTitle").textContent =
    mode === "signup" ? "Create your account" : "Welcome back";

  $("authSubmit").textContent =
    mode === "signup" ? "Create account" : "Log in";

  $("authStatus").textContent =
    mode === "signup"
      ? "Create your free EVERYONES MUSIC account."
      : "Log in to your EVERYONES MUSIC account.";

  modal.classList.add("show");
}

$("signupOpen").onclick = () => openAuth("signup");
$("loginOpen").onclick = () => openAuth("login");

$("closeModal").onclick = () => {
  modal.classList.remove("show");
};

modal.addEventListener("click", e => {
  if (e.target === modal) {
    modal.classList.remove("show");
  }
});

// 4. SUPABASE ACCOUNT SIGNUP AND LOGIN
$("authForm").addEventListener("submit", async e => {
  e.preventDefault();

  const email = $("email").value.trim();
  const password = $("password").value;
  const submit = $("authSubmit");
  const status = $("authStatus");

  submit.disabled = true;
  submit.textContent = "Please wait...";

  try {
    let result;

    if (authMode === "signup") {
      result = await supabaseClient.auth.signUp({
        email: email,
        password: password
      });
    } else {
      result = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
      });
    }

    if (result.error) {
      throw result.error;
    }

    if (authMode === "signup" && !result.data.session) {
      status.textContent =
        "Account created! Check your email for a confirmation link before logging in.";
    } else {
      status.textContent =
        "Welcome to EVERYONES MUSIC! You are signed in.";

      setTimeout(() => {
        modal.classList.remove("show");
      }, 1800);
    }

  } catch (error) {
    status.textContent =
      error.message || "Something went wrong. Please try again.";
  } finally {
    submit.disabled = false;

    submit.textContent =
      authMode === "signup" ? "Create account" : "Log in";
  }
});

// 5. EVERYONES MUSIC+ MEMBERSHIP
$("premiumBtn").onclick = () => {
  alert(
    "EVERYONES MUSIC+ is planned at $5.00/month with automatic renewal. Payment checkout is not connected yet."
  );
};

// 6. NEW PROJECT
$("newProject").onclick = () => {
  if (
    confirm("Start a new local demo project? Unsaved audio will be cleared.")
  ) {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();

    $("wave").getContext("2d").clearRect(
      0,
      0,
      $("wave").width,
      $("wave").height
    );

    $("waveHint").style.display = "grid";
  }
};

// 7. TRACK CREATION
let tracks = 1;

$("addTrack").onclick = () => {
  tracks++;

  $("trackCount").textContent = tracks;

  const el = document.createElement("div");
  el.className = "track-row";

  el.innerHTML =
    '<span class="track-color"></span>' +
    '<div><b>Audio track ' + tracks + '</b>' +
    '<small>Empty track</small></div>' +
    '<span>•••</span>';

  $("trackCount").parentElement.after(el);
};

// 8. AUDIO PLAYER
const audio = $("player");
let audioUrl = null;

$("audioFile").addEventListener("change", e => {
  const f = e.target.files[0];

  if (!f) return;

  if (audioUrl) {
    URL.revokeObjectURL(audioUrl);
  }

  audioUrl = URL.createObjectURL(f);
  audio.src = audioUrl;
  audio.hidden = false;

  $("waveHint").style.display = "none";

  const canvas = $("wave");
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#a5ff65";
  ctx.lineWidth = 2;
  ctx.beginPath();

  for (let x = 0; x < canvas.width; x += 4) {
    const y =
      canvas.height / 2 +
      (Math.sin(x * 0.07) * Math.sin(x * 0.013) * 38) +
      (Math.random() * 12 - 6);

    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 2);
  }

  ctx.stroke();
});

// 9. PLAY AND STOP
$("playBtn").onclick = () => {
  audio.play().catch(() => {
    alert("Import an audio file first.");
  });
};

$("stopBtn").onclick = () => {
  audio.pause();
  audio.currentTime = 0;
};

// 10. MICROPHONE RECORDING
let recorder;
let chunks = [];

$("recordBtn").onclick = async () => {
  try {
    if (recorder && recorder.state === "recording") {
      recorder.stop();
      $("recordBtn").textContent = "● Record mic";
      return;
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true
    });

    recorder = new MediaRecorder(stream);
    chunks = [];

    recorder.ondataavailable = e => {
      chunks.push(e.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, {
        type: "audio/webm"
      });

      const url = URL.createObjectURL(blob);

      audio.src = url;
      audio.hidden = false;

      $("waveHint").style.display = "none";

      stream.getTracks().forEach(t => t.stop());
    };

    recorder.start();

    $("recordBtn").textContent = "■ Stop recording";

  } catch (err) {
    alert(
      "Microphone access was unavailable. Use a secure HTTPS website and allow microphone access."
    );
  }
};

// 11. PROJECT METADATA EXPORT
$("exportBtn").onclick = () => {
  const data = {
    platform: "EVERYONE'S MUSIC",
    project: "Untitled project",
    tracks: tracks,
    createdAt: new Date().toISOString(),
    note: "This is project metadata only. Audio export and cloud saving are not included in this starter."
  };

  const a = document.createElement("a");

  a.href = URL.createObjectURL(
    new Blob(
      [JSON.stringify(data, null, 2)],
      { type: "application/json" }
    )
  );

  a.download = "everyones-music-project.json";
  a.click();

  URL.revokeObjectURL(a.href);
};

// 12. MOBILE NAVIGATION
$("menuBtn").onclick = () => {
  document.querySelector(".top nav").classList.toggle("mobile-open");
};

// 13. DECORATIVE WAVEFORM
const bars = document.querySelector(".bars");

for (let i = 0; i < 62; i++) {
  const b = document.createElement("i");

  b.style.setProperty(
    "--h",
    (12 + Math.random() * 85) + "%"
  );

  bars.appendChild(b);
}
