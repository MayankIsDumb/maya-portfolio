import {leaders,discover,routes,inventory,showBuilds,setupGallery} from "./library.js";
import { CONTENT } from "./content.js";

/* ------------------------------------------------------------------ *
 * Small helpers
 * ------------------------------------------------------------------ */

const $ = (id) => document.getElementById(id);

const compact = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n));
const fmt = (n) => n.toLocaleString("en-US");
const metaRefs = new Map();

// A mod can live on Modrinth, CurseForge or both — everything sums across listings.
const projectDownloads = (p) => p.listings.reduce((sum, l) => sum + l.downloads, 0);
const listingBreakdown = (p) => p.listings.map((l) => `${l.platform}: ${fmt(l.downloads)}`).join(" · ");

let audioCtx = null;

function unlockAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

// One short envelope on an oscillator: the whole soundtrack of the page.
function tone({ freq = 440, to = freq, dur = 0.07, type = "square", gain = 0.03, delay = 0 }) {
  if (!audioCtx && navigator.userActivation?.hasBeenActive === false) return;
  const ac = unlockAudio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

const sfx = {
  hover: () => tone({ freq: 620, to: 700, dur: 0.04, type: "triangle", gain: 0.014 }),
  click: () => tone({ freq: 340, to: 220, dur: 0.07, gain: 0.03 }),
  open: () => {
    tone({ freq: 392, dur: 0.09, gain: 0.026 });
    tone({ freq: 588, dur: 0.13, gain: 0.026, delay: 0.07 });
  },
  close: () => tone({ freq: 420, to: 240, dur: 0.1, gain: 0.024 }),
};

for (const event of ["pointerdown", "keydown", "touchend"]) {
  window.addEventListener(event, unlockAudio, { once: true, passive: true });
}

// One delegated pair covers every link, button and work row on the page.
const interactive = (el) => (el && el.closest ? el.closest("a, button, .work__row") : null);
let hovered = null;

document.addEventListener("pointerover", (event) => {
  const target = interactive(event.target);
  if (!target || target === hovered) return;
  hovered = target;
  if (audioCtx?.state === "running") sfx.hover();
});

document.addEventListener("pointerout", (event) => {
  const target = interactive(event.target);
  if (target && target === hovered && !target.contains(event.relatedTarget)) hovered = null;
});

document.addEventListener("click", (event) => {
  const target = interactive(event.target);
  if (!target) return;
  sfx.click();
});

$("foot-name").textContent = CONTENT.name;
$("year").textContent = new Date().getFullYear();

function statsValues() {
  const byPlatform = {};
  let total = 0;
  CONTENT.projects.forEach((p) => {
    p.listings.forEach((listing) => {
      byPlatform[listing.platform] = (byPlatform[listing.platform] || 0) + listing.downloads;
      total += listing.downloads;
    });
  });
  return {
    mods: CONTENT.projects.length,
    total,
    modrinth: byPlatform.Modrinth || 0,
    curseforge: byPlatform.CurseForge || 0,
  };
}

let counting=false, counted=false;
function paintStats() {
 const v=statsValues();
 if(!counting)for(const [key,value] of Object.entries(v))$("stat-"+key).textContent=fmt(value);
 $("stats-live").textContent=`${v.mods} mods totalling ${fmt(v.total)} downloads.`;
 leaders(openProject,projectDownloads);
}
paintStats();
const statsObserver=new IntersectionObserver(entries=>{
 if(!entries[0].isIntersecting||counted)return;
 statsObserver.disconnect();
 counted=true;
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){paintStats();return;}
 counting=true;
 const start=performance.now();
 function step(t){
   const progress=Math.min(1,Math.max(0,(t-start)/1150));
   for(const [key,n] of Object.entries(statsValues()))$("stat-"+key).textContent=fmt(Math.round(n*(1-(1-progress)**3)));
   if(progress<1)requestAnimationFrame(step);
   else counting=false;
 }
 requestAnimationFrame(step);
});
statsObserver.observe(document.querySelector('.stats'));
$("stats-note").textContent = "Recorded " + CONTENT.statsAsOf;
discover();

const liveIds = CONTENT.projects.flatMap((p) => p.listings.filter((l) => l.mid).map((l) => l.mid));
const curseJobs = CONTENT.projects.flatMap((project) =>
  project.listings
    .filter((l) => l.platform === "CurseForge")
    .map((listing) => ({
      project,
      listing,
      // CurseForge's own slug lookup misses newly published projects, but the
      // numeric id always resolves.
      path: listing.cid
        ? String(listing.cid)
        : `minecraft/mc-mods/${listing.url.split("/").filter(Boolean).pop()}`,
    })),
);
const CF_API = "https://api.cfwidget.com/";
const LIVE_EVERY = 60_000;
const CURSE_EVERY = 300_000;
const live = { modrinth: false, curse: false };
let liveTimer = 0;
let lastLiveAt = 0;
let lastCurseAt = 0;

function stampNote() {
  const at = new Date(lastLiveAt || Date.now()).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const curse = live.curse ? "curseforge live" : `curseforge recorded ${CONTENT.statsAsOf}`;
  $("stats-note").textContent = `modrinth ${live.modrinth ? "live" : "recorded"} · ${curse} · checked ${at}`;
}

function applyCounts(changed) {
  changed.forEach((project) => {
    const meta = metaRefs.get(project);
    if (!meta) return;
    meta.textContent = compact(projectDownloads(project));
    meta.title = listingBreakdown(project);
    meta.setAttribute("aria-label", meta.title);
  });
  if (changed.length) paintStats();
}

function refreshModrinth() {
  if (!liveIds.length) return Promise.resolve();
  const url = `https://api.modrinth.com/v2/projects?ids=${encodeURIComponent(JSON.stringify(liveIds))}`;

  return fetch(url, { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
    .then((list) => {
      const changed = new Set();
      list.forEach((entry) => {
        const project = CONTENT.projects.find((p) => p.listings.some((l) => l.mid === entry.id));
        if (!project) return;
        const listing = project.listings.find((l) => l.mid === entry.id);
        if (!Number.isFinite(entry.downloads) || listing.downloads === entry.downloads) return;
        listing.downloads = entry.downloads;
        changed.add(project);
      });
      live.modrinth = list.length === liveIds.length;
      lastLiveAt = Date.now();
      stampNote();
      applyCounts([...changed]);
    })
    .catch(() => {
      /* Offline or rate limited: recorded numbers stay, nothing breaks. */
    });
}

function refreshCurse() {
  if (!curseJobs.length) return Promise.resolve();
  lastCurseAt = Date.now();

  return Promise.allSettled(
    curseJobs.map((job) =>
      fetch(CF_API + job.path, { cache: "no-store" }).then((res) => (res.ok ? res.json() : null)),
    ),
  ).then((results) => {
    const changed = new Set();
    let answered = 0;
    results.forEach((result, i) => {
      const data = result.status === "fulfilled" ? result.value : null;
      if (!data || !data.downloads || typeof data.downloads.total !== "number") return;
      answered += 1;
      const { project, listing } = curseJobs[i];
      if (listing.downloads === data.downloads.total) return;
      listing.downloads = data.downloads.total;
      changed.add(project);
    });
    if (!answered) return;
    live.curse = answered === curseJobs.length;
    lastLiveAt = Date.now();
    stampNote();
    applyCounts([...changed]);
  });
}

function refreshLive() {
  refreshModrinth();
  if (Date.now() - lastCurseAt > CURSE_EVERY) refreshCurse();
}

if (liveIds.length || curseJobs.length) {
  refreshLive();

  // Only poll while the page is actually on screen; background tabs do not
  // need to spend requests on numbers nobody is reading.
  liveTimer = setInterval(() => {
    if (document.visibilityState === "visible") refreshLive();
  }, LIVE_EVERY);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    if (Date.now() - lastLiveAt > 20_000) refreshLive();
  });
}

const workList = $("work-list");
const dialog = $("project-dialog");

function openProject(index, origin, push=true) {
  const project = CONTENT.projects[index];
  if (!project) return;

  const platforms = project.listings.map((listing) => listing.platform).join(" + ");
  $("dialog-meta").textContent =
    `${platforms} · ${fmt(projectDownloads(project))} downloads · ${project.year}`;
  $("dialog-title").textContent = project.title;
  $("dialog-blurb").textContent = project.blurb;
  $("dialog-detail").textContent = project.detail;
  $("dialog-zip").textContent = project.zip;
  setupGallery(project);
  showBuilds(project);
  const dialogIcon = $("dialog-icon");
  if (project.icon) {
    dialogIcon.src = project.icon;
    dialogIcon.hidden = false;
  } else {
    dialogIcon.hidden = true;
    dialogIcon.removeAttribute("src");
  }

  const tags = $("dialog-tags");
  tags.replaceChildren();
  project.tags.forEach((tag) => {
    const li = document.createElement("li");
    li.textContent = tag;
    tags.appendChild(li);
  });

  const links = $("dialog-links");
  links.replaceChildren();
  project.listings.forEach((listing) => {
    const a = document.createElement("a");
    a.className = "dialog__link mono";
    a.href = listing.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = `${listing.platform} · ${fmt(listing.downloads)} ↗`;
    a.setAttribute(
      "aria-label",
      `${listing.platform} listing, ${fmt(listing.downloads)} downloads (opens in new tab)`,
    );
    links.appendChild(a);
  });
  if(push){
   const url=new URL(location.href);
   url.searchParams.set('mod',project.slug);
   url.hash='';
   history.pushState({mod:project.slug},'',url);
  }
  const card = (origin||workList.children[index]).getBoundingClientRect();
  dialog.style.setProperty("--from-x", (card.left + card.width / 2 - innerWidth / 2) * 0.18 + "px");
  dialog.style.setProperty("--from-y", (card.top + card.height / 2 - innerHeight / 2) * 0.18 + "px");
  dialog.showModal();
  dialog.scrollTop = 0;
  sfx.open();
}

CONTENT.projects.forEach((project, index) => {
  const li = document.createElement("li");
  li.className = "work__row";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "work__btn";
  btn.setAttribute("aria-haspopup", "dialog");
  btn.dataset.index = String(index);

  // The icon sits in an inventory slot, the way an item would.
  const icon = document.createElement("span");
  icon.className = "work__icon";
  icon.setAttribute("aria-hidden", "true");
  if (project.icon) {
    const img = document.createElement("img");
    img.src = project.icon;
    img.alt = "";
    img.width = 32;
    img.height = 32;
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener("error", () => {
      icon.textContent = project.title.slice(0, 1);
    });
    icon.appendChild(img);
  }

  const title = document.createElement("span");
  title.className = "work__title";
  title.textContent = project.title;

  const tags = document.createElement("span");
  tags.className = "work__tags mono";
  tags.textContent = project.tags.join(" · ");

  const year = document.createElement("span");
  year.className = "work__year mono";
  year.textContent = compact(projectDownloads(project));
  year.title = listingBreakdown(project);
  metaRefs.set(project, year);

  const description = document.createElement("span");
  description.className = "description";
  description.textContent = project.blurb;
  year.setAttribute("aria-label", listingBreakdown(project));
  btn.append(icon, title, tags, description, year);
  li.appendChild(btn);
  workList.appendChild(li);
  btn.addEventListener("click", () => openProject(index,btn));
});

let loader = "All";
function filterProjects() {
  const selected=$("version").value;
  const query = $("search").value.trim().toLowerCase();
  let count = 0;
  CONTENT.projects.forEach((project, i) => {
    const matches =
      Object.entries(project.builds).some(([name,list])=>(loader==="All"||name===loader)&&(!selected||list.includes(selected))) &&
      [project.title, project.blurb, ...project.tags].join(" ").toLowerCase().includes(query);
    workList.children[i].hidden = !matches;
    if (matches) count++;
  });
  $("results").textContent = count
    ? `${count} of ${CONTENT.projects.length} mods`
    : "No matches. Try another name, loader or version.";
}
$("version").addEventListener("change",filterProjects);
$("search").addEventListener("input", filterProjects);
const filters = document.querySelectorAll(".filters button");
filters.forEach((button) =>
  button.addEventListener("click", () => {
    loader = button.textContent;
    filters.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
    filterProjects();
  }),
);
filterProjects();
routes(openProject);

$("dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

dialog.addEventListener("close", () => sfx.close());
$("dialog-icon").addEventListener("error", () => {
  $("dialog-icon").hidden = true;
});

// Start the short clip once, leaving replay and audio to the visitor.
const launch = $("launch");
const player = launch.parentElement;
const controls = player.querySelector(".controls");
const playButton = $("play");
const volume = $("volume");
const seek = $("seek");
const expand = $("expand");

function updatePlayer() {
  const action = launch.ended ? "Replay" : launch.paused ? "Play" : "Pause";
  playButton.dataset.action = action.toLowerCase();
  playButton.setAttribute("aria-label", action);
  volume.dataset.muted = String(launch.muted);
  volume.setAttribute("aria-label", launch.muted ? "Unmute" : "Mute");
  if (Number.isFinite(launch.duration) && launch.duration > 0) {
    seek.disabled = false;
    seek.max = launch.duration;
    seek.value = launch.currentTime;
    seek.style.setProperty("--progress", `${(100 * launch.currentTime) / launch.duration}%`);
    seek.setAttribute(
      "aria-valuetext",
      `${launch.currentTime.toFixed(1)} of ${launch.duration.toFixed(1)} seconds`,
    );
  }
  $("elapsed").textContent = "0:" + String(Math.floor(launch.currentTime)).padStart(2, "0");
}
function togglePlayback() {
  if (launch.paused) launch.play().catch(updatePlayer);
  else launch.pause();
}
for (const event of ["play", "pause", "ended", "timeupdate", "volumechange", "loadedmetadata"]) {
  launch.addEventListener(event, updatePlayer);
}
playButton.addEventListener("click", togglePlayback);
launch.addEventListener("click", togglePlayback);
volume.addEventListener("click", () => {
  launch.muted = !launch.muted;
});
seek.addEventListener("input", () => {
  launch.currentTime = Number(seek.value);
});
if (document.fullscreenEnabled) {
  expand.addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else player.requestFullscreen().catch(() => launch.webkitEnterFullscreen?.());
  });
  document.addEventListener("fullscreenchange", () => {
    expand.setAttribute("aria-label", document.fullscreenElement ? "Exit full screen" : "Full screen");
  });
} else if (launch.webkitEnterFullscreen) {
  expand.addEventListener("click", () => launch.webkitEnterFullscreen());
} else {
  expand.hidden = true;
}
updatePlayer();
launch.controls = false;
controls.hidden = false;
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.intersectionRatio < 0.5) return;
      observer.disconnect();
      if (launch.paused && !launch.played.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        launch.play().catch(() => {
          // Player controls remain available if autoplay is blocked.
        });
      }
    },
    { threshold: 0.5 },
  );
  observer.observe(launch);
}

const aboutBody = $("about-body");
const aboutText = document.createElement("div");
aboutText.className = "about__text";
CONTENT.about.paragraphs.forEach((text) => {
  const p = document.createElement("p");
  p.textContent = text;
  aboutText.appendChild(p);
});

const skills=document.createElement('div');
skills.className='skills';
inventory(skills);
aboutBody.append(aboutText, skills);

const contactLinks = $("contact-links");
Object.values(CONTENT.links).forEach((link) => {
  if (!link.url) return;
  const a = document.createElement("a");
  a.href = link.url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = link.handle ? `${link.label} · @${link.handle} ↗` : `${link.label} ↗`;
  a.setAttribute("aria-label", `${link.label} (opens in new tab)`);
  contactLinks.appendChild(a);
});

let idle;
function wakeControls(){
 player.classList.remove('cinematic');
 clearTimeout(idle);
 if(!launch.paused)idle=setTimeout(()=>player.classList.add('cinematic'),1550);
}
for(const type of ['play','pause','ended','seeked'])launch.addEventListener(type,wakeControls);
for(const type of ['pointermove','pointerdown','focusin','keydown'])player.addEventListener(type,wakeControls);

const chart=$('chart');
function chartUnavailable(){
 chart.hidden=true;
 $('activity-caption').textContent='The public chart is unavailable. View activity on GitHub ↗';
}
chart.addEventListener('error',chartUnavailable);
if(chart.complete&&!chart.naturalWidth)chartUnavailable();
