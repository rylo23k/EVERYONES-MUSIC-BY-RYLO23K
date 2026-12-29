
/* ==========================================
   EVERYONE'S MUSIC — OWNED BY RYLO23K
   Supabase accounts + Multitrack Studio
========================================== */

const SUPABASE_URL = "https://xbspmtwyxdfquzgtmywf.supabase.co";
const SUPABASE_KEY = "sb_publishable_BJmZEJPw-vrGyyQYaCjA3g_pMR6Z2ba";
const SITE_URL = "https://rylo23k.github.io/EVERYONES-MUSIC-BY-RYLO23K/";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);

let currentUser = null;
let isSignup = false;
let projects = [];

function status(id,message,error=false){
  const el=$(id);
  if(!el)return;
  el.textContent=message;
  el.classList.toggle("error",error);
}
function initials(name){
  return (name||"M").trim().charAt(0).toUpperCase();
}
function showApp(){
  $("authScreen").classList.add("hidden");
  $("app").classList.remove("hidden");
}
function showAuth(){
  $("app").classList.add("hidden");
  $("authScreen").classList.remove("hidden");
}

/* NAVIGATION */
function goToPage(page){
  document.querySelectorAll(".page").forEach(el=>el.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(el=>
    el.classList.toggle("active",el.dataset.page===page)
  );
  $("page-"+page)?.classList.add("active");

  const titles={
    home:"Home",studio:"Studio",discover:"Discover",
    library:"My Library",profile:"My Profile",
    settings:"Settings",membership:"EVERYONE'S MUSIC+"
  };
  $("pageTitle").textContent=titles[page]||"Home";
  $("sidebar").classList.remove("open");

  if(page==="library"||page==="home")loadProjects();
  if(page==="profile")loadProfile();
  if(page==="settings")$("settingsEmail").textContent=currentUser?.email||"";
}
document.addEventListener("click",event=>{
  const button=event.target.closest("[data-page]");
  if(button){
    event.preventDefault();
    goToPage(button.dataset.page);
  }
});
$("menuBtn").addEventListener("click",()=>$("sidebar").classList.toggle("open"));

/* AUTHENTICATION */
function setAuthMode(signup){
  isSignup=signup;
  $("authSubmit").textContent=signup?"Create account":"Sign in";
  $("authMode").textContent=signup?"Sign in instead":"Create an account";
  $("authPrompt").textContent=signup?"Already have an account?":"New here?";
  $("password").autocomplete=signup?"new-password":"current-password";
  status("authStatus","");
}
$("authMode").addEventListener("click",()=>setAuthMode(!isSignup));

$("authForm").addEventListener("submit",async event=>{
  event.preventDefault();
  const email=$("email").value.trim();
  const password=$("password").value;
  $("authSubmit").disabled=true;
  status("authStatus",isSignup?"Creating your account...":"Signing in...");
  try{
    let result;
    if(isSignup){
      result=await db.auth.signUp({
        email,password,
        options:{emailRedirectTo:SITE_URL}
      });
    }else{
      result=await db.auth.signInWithPassword({email,password});
    }
    if(result.error)throw result.error;
    if(isSignup&&!result.data.session){
      status("authStatus","Account created. Check your email to confirm, then sign in.");
    }else if(result.data.session){
      currentUser=result.data.user;
      await enterWorkspace();
    }else{
      status("authStatus","Please check your email and sign in.");
    }
  }catch(error){
    status("authStatus",error.message||"Authentication failed.",true);
  }finally{
    $("authSubmit").disabled=false;
  }
});

async function enterWorkspace(){
  if(!currentUser)return;
  showApp();
  $("sideEmail").textContent=currentUser.email||"";
  $("settingsEmail").textContent=currentUser.email||"";
  await loadProfile();
  await loadProjects();
  goToPage("home");
}
async function signOut(){
  await stopPlayback();
  const {error}=await db.auth.signOut();
  if(error)return alert(error.message);
  currentUser=null;
  showAuth();
}
$("signOut").addEventListener("click",signOut);
$("settingsSignOut").addEventListener("click",signOut);

db.auth.onAuthStateChange(async(_event,session)=>{
  if(session?.user){
    currentUser=session.user;
    await enterWorkspace();
  }else{
    currentUser=null;
    showAuth();
  }
});

/* PROFILES */
async function loadProfile(){
  if(!currentUser)return;
  const {data,error}=await db.from("profiles")
    .select("artist_name,bio").eq("id",currentUser.id).maybeSingle();
  if(error){
    status("profileStatus","Profile could not be loaded.",true);
    return;
  }
  const name=data?.artist_name||currentUser.email?.split("@")[0]||"My account";
  $("artistName").value=data?.artist_name||"";
  $("artistBio").value=data?.bio||"";
  $("sideName").textContent=name;
  $("sideAvatar").textContent=initials(name);
  $("topAvatar").textContent=initials(name);
  $("profileAvatar").textContent=initials(name);
}
$("profileForm").addEventListener("submit",async event=>{
  event.preventDefault();
  if(!currentUser)return;
  const artist_name=$("artistName").value.trim();
  const bio=$("artistBio").value.trim();
  if(!artist_name)return status("profileStatus","Enter an artist name.",true);
  const {error}=await db.from("profiles").upsert({
    id:currentUser.id,artist_name,bio,updated_at:new Date().toISOString()
  });
  if(error)return status("profileStatus",error.message,true);
  $("sideName").textContent=artist_name;
  $("sideAvatar").textContent=initials(artist_name);
  $("topAvatar").textContent=initials(artist_name);
  $("profileAvatar").textContent=initials(artist_name);
  status("profileStatus","Profile saved.");
});

/* PROJECT LIBRARY */
async function loadProjects(){
  if(!currentUser)return;
  const {data,error}=await db.from("projects")
    .select("id,title,created_at").eq("user_id",currentUser.id)
    .order("created_at",{ascending:false});
  if(error){
    $("homeProjects").textContent="Project database could not be loaded.";
    $("libraryProjects").textContent="Project database could not be loaded.";
    return;
  }
  projects=data||[];
  renderProjects();
}
function projectCard(project){
  const card=document.createElement("article");
  card.className="project-card";
  const art=document.createElement("div");
  art.className="project-art";
  art.textContent="♫";
  const title=document.createElement("h4");
  title.textContent=project.title;
  const date=document.createElement("small");
  date.textContent=new Date(project.created_at).toLocaleDateString();
  const remove=document.createElement("button");
  remove.className="outline";
  remove.textContent="Delete project";
  remove.addEventListener("click",()=>deleteProject(project.id));
  card.append(art,title,date,remove);
  return card;
}
function renderProjects(){
  $("homeProjects").replaceChildren();
  $("libraryProjects").replaceChildren();
  if(!projects.length){
    for(const id of ["homeProjects","libraryProjects"]){
      const empty=document.createElement("div");
      empty.className="empty-state";
      empty.textContent="No saved projects yet. Open Studio to start creating.";
      $(id).append(empty);
    }
    return;
  }
  projects.forEach(project=>{
    $("homeProjects").append(projectCard(project));
    $("libraryProjects").append(projectCard(project));
  });
}
async function deleteProject(id){
  if(!confirm("Delete this project from your library?"))return;
  const {error}=await db.from("projects").delete().eq("id",id);
  if(error)return alert(error.message);
  await loadProjects();
}

/* ==========================================
   MULTITRACK AUDIO ENGINE
========================================== */

const AudioEngine={
  context:null,
  master:null,
  playing:false,
  startedAt:0,
  offset:0,
  frame:null,
  scheduled:[],
  metronome:null
};

let tracks=[];
let selectedTrackId=null;
let nextTrackId=1;
let zoom=100;
let mediaRecorder=null;
let recordingStream=null;
let recordedChunks=[];
let recording=false;

const trackColors=[
  "#a5ff65","#58d6ca","#ae91ff","#ffb45e",
  "#ff718b","#65a9ff","#e4d76b","#f18ee4"
];

function getAudioContext(){
  if(!AudioEngine.context){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)throw new Error("Web Audio is not supported by this browser.");
    AudioEngine.context=new AC();
    AudioEngine.master=AudioEngine.context.createGain();
    AudioEngine.master.gain.value=.9;
    AudioEngine.master.connect(AudioEngine.context.destination);
  }
  if(AudioEngine.context.state==="suspended")AudioEngine.context.resume();
  return AudioEngine.context;
}

function makeTrack(name){
  const track={
    id:nextTrackId++,
    name,
    color:trackColors[(nextTrackId-2)%trackColors.length],
    volume:.85,
    muted:false,
    solo:false,
    clips:[]
  };
  tracks.push(track);
  selectedTrackId=track.id;
  renderStudio();
  return track;
}
function selectedTrack(){
  return tracks.find(t=>t.id===selectedTrackId)||tracks[0];
}
function trackCanPlay(track){
  const anySolo=tracks.some(t=>t.solo);
  return !track.muted&&(!anySolo||track.solo);
}

/* WAVEFORMS FROM THE ACTUAL AUDIO BUFFER */
function waveformPeaks(buffer,count=150){
  const data=buffer.getChannelData(0);
  const block=Math.max(1,Math.floor(data.length/count));
  const peaks=[];
  for(let i=0;i<count;i++){
    let peak=0;
    const start=i*block;
    const end=Math.min(data.length,start+block);
    for(let j=start;j<end;j++){
      peak=Math.max(peak,Math.abs(data[j]));
    }
    peaks.push(peak);
  }
  return peaks;
}
function drawWaveform(container,peaks,color){
  container.replaceChildren();
  const fragment=document.createDocumentFragment();
  peaks.forEach(peak=>{
    const bar=document.createElement("i");
    const height=Math.max(5,peak*100);
    bar.style.height=height+"%";
    bar.style.setProperty("--clip-color",color);
    fragment.append(bar);
  });
  container.append(fragment);
}

/* IMPORT AUDIO */
async function importAudio(file,track){
  try{
    const context=getAudioContext();
    const bytes=await file.arrayBuffer();
    const buffer=await context.decodeAudioData(bytes.slice(0));
    const clip={
      id:"clip-"+Date.now()+"-"+Math.random().toString(16).slice(2),
      name:file.name,
      buffer,
      peaks:waveformPeaks(buffer),
      duration:buffer.duration,
      offset:0,
      trimStart:0,
      trimEnd:buffer.duration
    };
    track.clips.push(clip);
    renderStudio();
    status("studioStatus","Imported "+file.name+" into "+track.name+".");
  }catch(error){
    status("studioStatus","Could not decode "+file.name+". Try a WAV, MP3 or supported audio file.",true);
  }
}
$("audioFile").addEventListener("change",async event=>{
  const files=[...event.target.files];
  if(!files.length)return;
  let track=selectedTrack()||makeTrack("Audio 1");
  for(const file of files)await importAudio(file,track);
  if($("projectName").value==="Untitled Project"){
    $("projectName").value=files[0].name.replace(/\.[^/.]+$/,"");
  }
  event.target.value="";
});

/* TRACK MIXER */
function renderStudio(){
  $("trackCount").textContent=tracks.length;
  $("trackList").replaceChildren();
  $("timelineTracks").replaceChildren();

  tracks.forEach(track=>{
    const control=document.createElement("div");
    control.className="track-control";
    control.style.outline=track.id===selectedTrackId?"1px solid #a5ff65":"none";

    const title=document.createElement("div");
    title.className="track-title";
    const dot=document.createElement("span");
    dot.className="track-dot";
    dot.style.background=track.color;
    const name=document.createElement("span");
    name.textContent=track.name;
    title.append(dot,name);

    const actions=document.createElement("div");
    actions.className="track-actions";
    [["M","muted"],["S","solo"]].forEach(([label,key])=>{
      const button=document.createElement("button");
      button.textContent=label;
      button.classList.toggle("active",track[key]);
      button.title=key==="muted"?"Mute track":"Solo track";
      button.addEventListener("click",event=>{
        event.stopPropagation();
        track[key]=!track[key];
        renderStudio();
      });
      actions.append(button);
    });

    const volume=document.createElement("input");
    volume.type="range";
    volume.min="0";
    volume.max="1";
    volume.step=".01";
    volume.value=track.volume;
    volume.className="track-volume";
    volume.title="Track volume";
    volume.addEventListener("click",event=>event.stopPropagation());
    volume.addEventListener("input",()=>track.volume=Number(volume.value));

    control.append(title,actions,volume);
    control.addEventListener("click",()=>{
      selectedTrackId=track.id;
      renderStudio();
    });
    $("trackList").append(control);

    const lane=document.createElement("div");
    lane.className="timeline-track";
    lane.dataset.trackId=track.id;
    track.clips.forEach(clip=>lane.append(makeClipElement(track,clip)));
    $("timelineTracks").append(lane);
  });

  renderRuler();
  updateTimelineWidth();
}

function makeClipElement(track,clip){
  const el=document.createElement("div");
  el.className="clip";
  el.style.left=(clip.offset*pixelsPerSecond())+"px";
  el.style.width=Math.max(40,(clip.trimEnd-clip.trimStart)*pixelsPerSecond())+"px";
  el.style.borderColor=track.color;
  el.style.background=track.color+"25";

  const title=document.createElement("div");
  title.className="clip-name";
  title.textContent=clip.name;

  const wave=document.createElement("div");
  wave.className="clip-wave";
  drawWaveform(wave,clip.peaks,track.color);

  const remove=document.createElement("button");
  remove.className="clip-delete";
  remove.textContent="×";
  remove.title="Delete clip";
  remove.addEventListener("click",event=>{
    event.stopPropagation();
    track.clips=track.clips.filter(c=>c.id!==clip.id);
    renderStudio();
  });

  el.append(title,wave,remove);
  el.addEventListener("pointerdown",event=>{
    if(event.target===remove)return;
    selectedTrackId=track.id;
    const startX=event.clientX;
    const original=clip.offset;
    el.setPointerCapture(event.pointerId);
    const move=e=>{
      clip.offset=Math.max(0,original+(e.clientX-startX)/pixelsPerSecond());
      el.style.left=(clip.offset*pixelsPerSecond())+"px";
    };
    const end=()=>{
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

function renderRuler(){
  const ruler=$("ruler");
  ruler.replaceChildren();
  for(let i=0;i<30;i++){
    const span=document.createElement("span");
    span.textContent="Bar "+(i+1);
    ruler.append(span);
  }
}
function pixelsPerSecond(){
  return 50*zoom/100;
}
function updateTimelineWidth(){
  const maxEnd=Math.max(30,...tracks.flatMap(t=>
    t.clips.map(c=>c.offset+c.duration+3)
  ));
  const width=Math.max(2000,maxEnd*pixelsPerSecond());
  $("timelineInner").style.width=width+"px";
  $("ruler").style.width=width+"px";
  $("timelineTracks").style.width=width+"px";
  $("playhead").style.left=(AudioEngine.offset*pixelsPerSecond())+"px";
}

/* ADD AND REMOVE TRACKS */
$("addTrack").addEventListener("click",()=>{
  makeTrack("Audio "+(tracks.length+1));
  status("studioStatus","New track created.");
});

/* PLAYBACK — SHARED AUDIO CLOCK */
function stopScheduled(){
  AudioEngine.scheduled.forEach(source=>{
    try{source.stop()}catch(_){}
  });
  AudioEngine.scheduled=[];
}
function scheduleArrangement(fromTime){
  const context=getAudioContext();
  const now=context.currentTime+.06;
  tracks.forEach(track=>{
    if(!trackCanPlay(track))return;
    track.clips.forEach(clip=>{
      const clipStart=clip.offset;
      const clipEnd=clipStart+clip.duration-clip.trimStart;
      if(clipEnd<=fromTime)return;
      const source=context.createBufferSource();
      const gain=context.createGain();
      source.buffer=clip.buffer;
      gain.gain.value=track.volume;
      source.connect(gain);
      gain.connect(AudioEngine.master);
      const timelineStart=Math.max(clipStart,fromTime);
      const skipped=timelineStart-clipStart;
      const when=now+Math.max(0,clipStart-fromTime);
      const bufferStart=clip.trimStart+skipped;
      const remaining=clip.duration-bufferStart;
      if(remaining<=0)return;
      source.start(when,bufferStart,Math.min(remaining,clip.trimEnd-bufferStart));
      AudioEngine.scheduled.push(source);
    });
  });
}
function formatTime(seconds){
  const mins=Math.floor(seconds/60);
  const secs=(seconds%60).toFixed(1).padStart(4,"0");
  return String(mins).padStart(2,"0")+":"+secs;
}
function animatePlayhead(){
  if(!AudioEngine.playing)return;
  const elapsed=(AudioEngine.context.currentTime-AudioEngine.startedAt)+AudioEngine.offset;
  $("playhead").style.left=(elapsed*pixelsPerSecond())+"px";
  $("timeDisplay").textContent=formatTime(elapsed);
  AudioEngine.frame=requestAnimationFrame(animatePlayhead);
}
async function startPlayback(){
  if(AudioEngine.playing)return;
  if(!tracks.some(t=>t.clips.length)){
    status("studioStatus","Import audio or record a clip first.",true);
    return;
  }
  try{
    const context=getAudioContext();
    await context.resume();
    AudioEngine.playing=true;
    AudioEngine.startedAt=context.currentTime;
    scheduleArrangement(AudioEngine.offset);
    startMetronome();
    AudioEngine.frame=requestAnimationFrame(animatePlayhead);
    status("studioStatus","Playing arrangement.");
  }catch(error){
    status("studioStatus",error.message,true);
  }
}
function pausePlayback(){
  if(!AudioEngine.playing)return;
  AudioEngine.offset+=AudioEngine.context.currentTime-AudioEngine.startedAt;
  AudioEngine.playing=false;
  cancelAnimationFrame(AudioEngine.frame);
  stopScheduled();
  stopMetronome();
  $("timeDisplay").textContent=formatTime(AudioEngine.offset);
  status("studioStatus","Playback paused.");
}
async function stopPlayback(){
  AudioEngine.playing=false;
  if(AudioEngine.frame)cancelAnimationFrame(AudioEngine.frame);
  stopScheduled();
  stopMetronome();
  AudioEngine.offset=0;
  $("playhead").style.left="0px";
  $("timeDisplay").textContent="00:00.0";
}
$("playBtn").addEventListener("click",startPlayback);
$("pauseBtn").addEventListener("click",pausePlayback);
$("stopBtn").addEventListener("click",async()=>{
  await stopPlayback();
  status("studioStatus","Playback stopped.");
});

/* METRONOME */
function startMetronome(){
  stopMetronome();
  if(!$("metronome").checked)return;
  const bpm=Math.max(40,Math.min(240,Number($("bpm").value)||120));
  const interval=60000/bpm;
  AudioEngine.metronome=setInterval(()=>{
    if(!AudioEngine.playing)return;
    const context=getAudioContext();
    const oscillator=context.createOscillator();
    const gain=context.createGain();
    oscillator.frequency.value=1050;
    gain.gain.setValueAtTime(.09,context.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001,context.currentTime+.045);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime+.05);
  },interval);
}
function stopMetronome(){
  if(AudioEngine.metronome)clearInterval(AudioEngine.metronome);
  AudioEngine.metronome=null;
}
$("metronome").addEventListener("change",()=>{
  if(AudioEngine.playing)startMetronome();
});
$("bpm").addEventListener("change",()=>{
  const bpm=Number($("bpm").value);
  if(bpm<40||bpm>240)$("bpm").value=120;
  if(AudioEngine.playing&&$("metronome").checked)startMetronome();
});

/* MICROPHONE RECORDING */
$("recordBtn").addEventListener("click",async()=>{
  if(recording){
    mediaRecorder.stop();
    return;
  }
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
    return status("studioStatus","Microphone recording is unavailable in this browser.",true);
  }
  const track=selectedTrack()||makeTrack("Audio 1");
  try{
    recordingStream=await navigator.mediaDevices.getUserMedia({audio:true});
    recordedChunks=[];
    mediaRecorder=new MediaRecorder(recordingStream);
    mediaRecorder.ondataavailable=event=>{
      if(event.data.size)recordedChunks.push(event.data);
    };
    mediaRecorder.onstop=async()=>{
      recording=false;
      $("recordBtn").textContent="● Record";
      $("recordBtn").classList.remove("recording");
      recordingStream?.getTracks().forEach(t=>t.stop());
      recordingStream=null;
      try{
        const blob=new Blob(recordedChunks,{type:mediaRecorder.mimeType||"audio/webm"});
        const context=getAudioContext();
        const buffer=await context.decodeAudioData(await blob.arrayBuffer());
        const clip={
          id:"recording-"+Date.now(),
          name:"Microphone recording",
          buffer,
          peaks:waveformPeaks(buffer),
          duration:buffer.duration,
          offset:AudioEngine.offset,
          trimStart:0,
          trimEnd:buffer.duration
        };
        track.clips.push(clip);
        renderStudio();
        status("studioStatus","Microphone recording added to "+track.name+".");
      }catch(error){
        status("studioStatus","Recording was made, but this browser could not decode its format.",true);
      }
    };
    mediaRecorder.start();
    recording=true;
    $("recordBtn").textContent="■ Stop recording";
    $("recordBtn").classList.add("recording");
    status("studioStatus","Recording microphone. Press the button again to finish.");
  }catch(error){
    status("studioStatus","Allow microphone access in your browser and try again.",true);
  }
});

/* ZOOM */
$("zoom").addEventListener("input",event=>{
  zoom=Number(event.target.value);
  renderStudio();
});
$("zoomIn").addEventListener("click",()=>{
  zoom=Math.min(220,zoom+20);
  $("zoom").value=zoom;
  renderStudio();
});
$("zoomOut").addEventListener("click",()=>{
  zoom=Math.max(60,zoom-20);
  $("zoom").value=zoom;
  renderStudio();
});

/* SAVE PROJECT RECORD */
$("saveProject").addEventListener("click",async()=>{
  if(!currentUser)return status("studioStatus","Sign in to save projects.",true);
  const title=$("projectName").value.trim();
  if(!title)return status("studioStatus","Give your project a name first.",true);
  $("saveProject").disabled=true;
  const {error}=await db.from("projects").insert({
    user_id:currentUser.id,title
  });
  $("saveProject").disabled=false;
  if(error)return status("studioStatus",error.message,true);
  status("studioStatus","Project name saved to your private library.");
  await loadProjects();
});

/* INITIAL TRACK */
makeTrack("Audio 1");
updateTimelineWidth();
