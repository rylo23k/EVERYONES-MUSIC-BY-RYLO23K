
const SUPABASE_URL = "https://xbspmtwyxdfquzgtmywf.supabase.co";
const SUPABASE_KEY = "sb_publishable_BJmZEJPw-vrGyyQYaCjA3g_pMR6Z2ba";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);

let currentUser = null;
let isSignup = false;
let projects = [];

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
  document.querySelectorAll(".nav-item").forEach(el =>
    el.classList.toggle("active", el.dataset.page === page)
  );
  $("page-" + page)?.classList.add("active");
  const titles = {
    home:"Home",studio:"Studio",discover:"Discover",
    library:"My Library",profile:"My Profile",
    settings:"Settings",membership:"EVERYONE'S MUSIC+"
  };
  $("pageTitle").textContent = titles[page] || "Home";
  $("sidebar").classList.remove("open");
  if (page === "library" || page === "home") loadProjects();
  if (page === "profile") loadProfile();
  if (page === "settings") $("settingsEmail").textContent = currentUser?.email || "";
}

document.addEventListener("click", event => {
  const button = event.target.closest("[data-page]");
  if (button) {
    event.preventDefault();
    goToPage(button.dataset.page);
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
      result = await db.auth.signInWithPassword({email,password});
    }
    if (result.error) throw result.error;
    if (isSignup && !result.data.session) {
      status("authStatus","Account created. Check your email to confirm, then sign in.");
    } else if (result.data.session) {
      currentUser = result.data.user;
      await enterWorkspace();
    } else {
      status("authStatus","Please check your email and sign in.");
    }
  } catch (error) {
    status("authStatus",error.message || "Authentication failed.",true);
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
  const {error} = await db.auth.signOut();
  if (error) return alert(error.message);
  currentUser = null;
  stopPlayback();
  showAuth();
}
$("signOut").addEventListener("click",signOut);
$("settingsSignOut").addEventListener("click",signOut);

db.auth.onAuthStateChange(async (_event,session) => {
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
  const {data,error} = await db.from("profiles")
    .select("artist_name,bio").eq("id",currentUser.id).maybeSingle();
  if (error) {
    status("profileStatus","Profile table needs setup in Supabase.",true);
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

$("profileForm").addEventListener("submit",async event => {
  event.preventDefault();
  if (!currentUser) return;
  const artist_name = $("artistName").value.trim();
  const bio = $("artistBio").value.trim();
  if (!artist_name) return status("profileStatus","Enter an artist name.",true);
  const {error} = await db.from("profiles").upsert({
    id:currentUser.id,artist_name,bio,updated_at:new Date().toISOString()
  });
  if (error) return status("profileStatus",error.message,true);
  $("sideName").textContent = artist_name;
  $("sideAvatar").textContent = initials(artist_name);
  $("topAvatar").textContent = initials(artist_name);
  $("profileAvatar").textContent = initials(artist_name);
  status("profileStatus","Profile saved.");
});

async function loadProjects() {
  if (!currentUser) return;
  const {data,error} = await db.from("projects")
    .select("id,title,created_at").eq("user_id",currentUser.id)
    .order("created_at",{ascending:false});
  if (error) {
    $("homeProjects").textContent = "Project database needs setup.";
    $("libraryProjects").textContent = "Project database needs setup.";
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
  remove.addEventListener("click",() => deleteProject(project.id));
  card.append(art,title,date,remove);
  return card;
}
function renderProjects() {
  $("homeProjects").replaceChildren();
  $("libraryProjects").replaceChildren();
  if (!projects.length) {
    for (const id of ["homeProjects","libraryProjects"]) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No saved projects yet. Open Studio to start creating.";
      $(id).append(empty);
    }
    return;
  }
  projects.forEach(project => {
    $("homeProjects").append(projectCard(project));
    $("libraryProjects").append(projectCard(project));
  });
}
async function deleteProject(id) {
  if (!confirm("Delete this project from your library?")) return;
  const {error} = await db.from("projects").delete().eq("id",id);
  if (error) return alert(error.message);
  await loadProjects();
}

/* MULTITRACK STUDIO */
const trackColors = ["#a5ff65","#5fd6d0","#b28aff","#ffb45e","#ff718b","#65a9ff","#e4d76b"];
let tracks = [];
let selectedTrackId = null;
let nextTrackId = 1;
let zoom = 100;
let playing = false;
let playStart = 0;
let playOffset = 0;
let animationFrame = null;
let mediaRecorder = null;
let recordingStream = null;
let recordedChunks = [];
let metronomeTimer = null;
let audioContext = null;

function makeTrack(name) {
  const track = {
    id:nextTrackId++,
    name,
    color:trackColors[(nextTrackId-2) % trackColors.length],
    volume:0.85,
    muted:false,
    solo:false,
    clips:[]
  };
  tracks.push(track);
  selectedTrackId = track.id;
  renderStudio();
  return track;
}
function selectedTrack() {
  return tracks.find(t => t.id === selectedTrackId) || tracks[0];
}
function makeWaveform(container,color) {
  container.replaceChildren();
  for (let i=0;i<46;i++) {
    const bar = document.createElement("i");
    bar.style.setProperty("--wave-height",(15+Math.random()*80)+"%");
    bar.style.setProperty("--clip-color",color);
    container.append(bar);
  }
}
function renderStudio() {
  $("trackCount").textContent = tracks.length;
  $("trackList").replaceChildren();
  $("timelineTracks").replaceChildren();

  tracks.forEach(track => {
    const control = document.createElement("div");
    control.className = "track-control";
    const title = document.createElement("div");
    title.className = "track-title";
    const dot = document.createElement("span");
    dot.className = "track-dot";
    dot.style.background = track.color;
    const name = document.createElement("span");
    name.textContent = track.name;
    title.append(dot,name);
    control.append(title);

    const actions = document.createElement("div");
    actions.className = "track-actions";
    [["M", "mute"],["S","solo"]].forEach(([label,key]) => {
      const button = document.createElement("button");
      button.textContent = label;
      button.classList.toggle("active",track[key]);
      button.title = key === "mute" ? "Mute track" : "Solo track";
      button.addEventListener("click",() => {
        track[key] = !track[key];
        renderStudio();
      });
      actions.append(button);
    });
    const volume = document.createElement("input");
    volume.type = "range";
    volume.min = "0";
    volume.max = "1";
    volume.step = ".01";
    volume.value = track.volume;
    volume.className = "track-volume";
    volume.title = "Track volume";
    volume.addEventListener("input",() => track.volume = Number(volume.value));
    control.append(actions,volume);
    control.style.outline = track.id === selectedTrackId ? "1px solid #6cae56" : "none";
    control.addEventListener("click",event => {
      if (event.target.tagName === "BUTTON" || event.target.tagName === "INPUT") return;
      selectedTrackId = track.id;
      renderStudio();
    });
    $("trackList").append(control);

    const lane = document.createElement("div");
    lane.className = "timeline-track";
    lane.dataset.trackId = track.id;
    track.clips.forEach(clip => lane.append(makeClipElement(track,clip)));
    $("timelineTracks").append(lane);
  });
  renderRuler();
  updateTimelineWidth();
}
function makeClipElement(track,clip) {
  const el = document.createElement("div");
  el.className = "clip";
  el.dataset.clipId = clip.id;
  el.style.left = (clip.offset * 50 * zoom/100) + "px";
  el.style.width = Math.max(45,clip.duration * 50 * zoom/100) + "px";
  el.style.borderColor = track.color;
  el.style.background = track.color + "25";
  const title = document.createElement("div");
  title.className = "clip-name";
  title.textContent = clip.name;
  const wave = document.createElement("div");
  wave.className = "clip-wave";
  makeWaveform(wave,track.color);
  const remove = document.createElement("button");
  remove.className = "clip-delete";
  remove.textContent = "×";
  remove.title = "Delete clip";
  remove.addEventListener("click",event => {
    event.stopPropagation();
    if (playing) stopPlayback();
    track.clips = track.clips.filter(c => c.id !== clip.id);
    URL.revokeObjectURL(clip.url);
    renderStudio();
  });
  el.append(title,wave,remove);
  el.addEventListener("pointerdown",event => {
    if (event.target === remove) return;
    if (playing) stopPlayback();
    const startX = event.clientX;
    const original = clip.offset;
    el.setPointerCapture(event.pointerId);
    const move = e => {
      const pixelsPerSecond = 50 * zoom/100;
      clip.offset = Math.max(0,original + (e.clientX-startX)/pixelsPerSecond);
      el.style.left = (clip.offset*pixelsPerSecond)+"px";
    };
    const end = () => {
      el.removeEventListener("pointermove",move);
      el.removeEventListener("pointerup",end);
      el.removeEventListener("pointercancel",end);
    };
    el.addEventListener("pointermove",move);
    el.addEventListener("pointerup",end);
    el.addEventListener("pointercancel",end);
  });
  return el;
}
function renderRuler() {
  const ruler = $("ruler");
  ruler.replaceChildren();
  const bars = 18;
  for (let i=0;i<bars;i++) {
    const span = document.createElement("span");
    span.textContent = "Bar " + (i+1);
    ruler.append(span);
  }
}
function updateTimelineWidth() {
  const maxEnd = Math.max(18,...tracks.flatMap(t => t.clips.map(c => c.offset+c.duration+4)));
  const width = Math.max(1800,maxEnd*50*zoom/100);
  $("timelineInner").style.width = width+"px";
  $("ruler").style.width = width+"px";
  $("timelineTracks").style.width = width+"px";
  $("playhead").style.left = (playOffset*50*zoom/100)+"px";
}
function addClip(track,file,url,duration) {
  track.clips.push({
    id:"clip-"+Date.now()+"-"+Math.random().toString(16).slice(2),
    name:file.name,
    file,
    url,
    duration:Number.isFinite(duration) && duration>0 ? duration : 10,
    offset:0
  });
  renderStudio();
  status("studioStatus","Audio added to "+track.name+". Drag the clip to arrange it.");
}
function loadAudioFile(file,track) {
  const url = URL.createObjectURL(file);
  const audio = new Audio();
  audio.preload = "metadata";
  audio.addEventListener("loadedmetadata",() => {
    addClip(track,file,url,audio.duration);
    audio.remove();
  },{once:true});
  audio.addEventListener("error",() => {
    addClip(track,file,url,10);
    audio.remove();
  },{once:true});
  audio.src = url;
}
$("addTrack").addEventListener("click",() => {
  makeTrack("Audio "+(tracks.length+1));
  status("studioStatus","New track created. Select it and import audio or record.");
});
$("audioFile").addEventListener("change",event => {
  const files = [...event.target.files];
  if (!files.length) return;
  let track = selectedTrack();
  if (!track) track = makeTrack("Audio 1");
  files.forEach(file => loadAudioFile(file,track));
  if ($("projectName").value === "Untitled Project") {
    $("projectName").value = files[0].name.replace(/\.[^/.]+$/,"");
  }
  event.target.value = "";
});

function trackShouldPlay(track) {
  const hasSolo = tracks.some(t => t.solo);
  return !track.muted && (!hasSolo || track.solo);
}
function allClips() {
  return tracks.flatMap(track => track.clips.map(clip => ({track,clip})));
}
function stopPlayback() {
  playing = false;
  if (animationFrame) cancelAnimationFrame(animationFrame);
  animationFrame = null;
  allClips().forEach(({clip}) => {
    if (clip.audio) {
      clip.audio.pause();
      clip.audio.currentTime = 0;
      clip.audio = null;
    }
  });
  playOffset = 0;
  $("playhead").style.left = "0px";
  $("timeDisplay").textContent = "00:00.0";
  $("audioState") && ($("audioState").textContent = "READY");
  stopMetronome();
}
function pausePlayback() {
  if (!playing) return;
  playOffset = (performance.now()-playStart)/1000 + playOffset;
  playing = false;
  if (animationFrame) cancelAnimationFrame(animationFrame);
  allClips().forEach(({clip}) => {
    if (clip.audio) {
      clip.audio.pause();
      clip.audio = null;
    }
  });
  stopMetronome();
}
function updatePlayhead() {
  if (!playing) return;
  const elapsed = (performance.now()-playStart)/1000 + playOffset;
  $("playhead").style.left = (elapsed*50*zoom/100)+"px";
  $("timeDisplay").textContent = formatTime(elapsed);
  if (elapsed > 60*30) {
    stopPlayback();
    return;
  }
  animationFrame = requestAnimationFrame(updatePlayhead);
}
function formatTime(seconds) {
  const mins = Math.floor(seconds/60);
  const secs = (seconds%60).toFixed(1).padStart(4,"0");
  return String(mins).padStart(2,"0")+":"+secs;
}
async function startPlayback() {
  if (playing) return;
  const clips = allClips();
  if (!clips.length) return status("studioStatus","Import audio or record a clip first.",true);
  const startAt = playOffset;
  playing = true;
  playStart = performance.now();
  clips.forEach(({track,clip}) => {
    if (!trackShouldPlay(track) || clip.offset+clip.duration <= startAt) return;
    const audio = new Audio(clip.url);
    audio.volume = track.volume;
    audio.currentTime = Math.max(0,startAt-clip.offset);
    clip.audio = audio;
    const delay = Math.max(0,clip.offset-startAt)*1000;
    setTimeout(() => {
      if (playing && clip.audio === audio) audio.play().catch(() => {});
    },delay);
  });
  startMetronome();
  updatePlayhead();
}
$("playBtn").addEventListener("click",startPlayback);
$("pauseBtn").addEventListener("click",pausePlayback);
$("stopBtn").addEventListener("click",stopPlayback);

function startMetronome() {
  stopMetronome();
  if (!$("metronome").checked || !playing) return;
  const bpm = Math.max(40,Math.min(240,Number($("bpm").value)||120));
  const interval = 60000/bpm;
  metronomeTimer = setInterval(() => {
    if (!playing) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.frequency.value = 1000;
      gain.gain.value = .07;
      osc.connect(gain);
      gain.connect(audioContext.destination);
      osc.start();
      osc.stop(audioContext.currentTime+.035);
    } catch (_) {}
  },interval);
}
function stopMetronome() {
  if (metronomeTimer) clearInterval(metronomeTimer);
  metronomeTimer = null;
}
$("metronome").addEventListener("change",() => {
  if (playing) startMetronome();
});

$("zoom").addEventListener("input",event => {
  zoom = Number(event.target.value);
  renderStudio();
});
$("zoomIn").addEventListener("click",() => {
  zoom = Math.min(220,zoom+20);
  $("zoom").value = zoom;
  renderStudio();
});
$("zoomOut").addEventListener("click",() => {
  zoom = Math.max(60,zoom-20);
  $("zoom").value = zoom;
  renderStudio();
});

/* MICROPHONE RECORDING INTO THE SELECTED TRACK */
$("recordBtn").addEventListener("click",async () => {
  if (mediaRecorder?.state === "recording") {
    mediaRecorder.stop();
    $("recordBtn").textContent = "● Record";
    $("recordBtn").classList.remove("recording");
    return;
  }
  const track = selectedTrack() || makeTrack("Audio 1");
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    return status("studioStatus","Microphone recording is not supported in this browser.",true);
  }
  try {
    recordingStream = await navigator.mediaDevices.getUserMedia({audio:true});
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(recordingStream);
    mediaRecorder.ondataavailable = event => {
      if (event.data.size) recordedChunks.push(event.data);
    };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks,{type:mediaRecorder.mimeType || "audio/webm"});
      const file = new File([blob],"Microphone recording.webm",{type:blob.type});
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.addEventListener("loadedmetadata",() => {
        addClip(track,file,url,audio.duration);
      },{once:true});
      audio.addEventListener("error",() => addClip(track,file,url,10),{once:true});
      audio.src = url;
      recordingStream?.getTracks().forEach(t => t.stop());
      recordingStream = null;
      status("studioStatus","Recording added to "+track.name+".");
    };
    mediaRecorder.start();
    $("recordBtn").textContent = "■ Stop recording";
    $("recordBtn").classList.add("recording");
    status("studioStatus","Recording your microphone. Press Stop recording when finished.");
  } catch (error) {
    status("studioStatus","Microphone permission was denied or unavailable. Allow microphone access in your browser.",true);
  }
});

/* SAVE PROJECT INFORMATION TO THE SIGNED-IN USER'S PRIVATE LIBRARY */
$("saveProject").addEventListener("click",async () => {
  if (!currentUser) return status("studioStatus","Sign in to save projects.",true);
  const title = $("projectName").value.trim();
  if (!title) return status("studioStatus","Give your project a name first.",true);
  $("saveProject").disabled = true;
  const {error} = await db.from("projects").insert({
    user_id:currentUser.id,
    title
  });
  $("saveProject").disabled = false;
  if (error) return status("studioStatus",error.message,true);
  status("studioStatus","Project name saved to your private library.");
  await loadProjects();
});

/* START WITH ONE TRACK */
makeTrack("Audio 1");
updateTimelineWidth();
