import { CONTENT } from "./content.js";

/* ------------------------------------------------------------------ *
 * Small helpers
 * ------------------------------------------------------------------ */

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
root.classList.add("js");

const compact = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n));
const fmt = (n) => n.toLocaleString("en-US");
const metaRefs = new Map();

// A mod can live on Modrinth, CurseForge or both — everything sums across listings.
const projectDownloads = (p) => p.listings.reduce((sum, l) => sum + l.downloads, 0);
const listingBreakdown = (p) => p.listings.map((l) => `${l.platform}: ${fmt(l.downloads)}`).join(" · ");

/* ------------------------------------------------------------------ *
 * Motion preference
 * The OS setting decides the default; an explicit choice wins and persists.
 * ------------------------------------------------------------------ */

const osReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;
const stored = localStorage.getItem("mg-motion");
let motionOn = stored === null ? !osReduced : stored === "on";

function applyMotion() {
  root.classList.toggle("nomotion", !motionOn);
  const toggle = $("motion-toggle");
  toggle.setAttribute("aria-pressed", String(motionOn));
  $("motion-state").textContent = motionOn ? "on" : "off";
}
applyMotion();

$("motion-toggle").addEventListener("click", () => {
  motionOn = !motionOn;
  localStorage.setItem("mg-motion", motionOn ? "on" : "off");
  applyMotion();
  $("motion-note").hidden = true;
  if (!motionOn) stopLoops();
  else startLoops();
});

if (osReduced && stored === null) {
  $("motion-note").hidden = false;
}

$("note-enable").addEventListener("click", () => {
  motionOn = true;
  localStorage.setItem("mg-motion", "on");
  applyMotion();
  $("motion-note").hidden = true;
  startLoops();
});

$("note-close").addEventListener("click", () => {
  $("motion-note").hidden = true;
});

/* ------------------------------------------------------------------ *
 * Sound
 * Every blip is synthesised with WebAudio, so the page still ships no audio
 * files. Browsers will not start an audio context before the visitor has
 * done something, so it is created on the first gesture; from then on the
 * clicks, hovers and dialogs all speak. Sound is on by default, and an
 * explicit choice sticks.
 * ------------------------------------------------------------------ */
const storedSound = localStorage.getItem("mg-sound");
let soundOn = storedSound === null ? true : storedSound === "on";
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
  if (!soundOn) return;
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
  toggle: () => tone({ freq: 520, to: 780, dur: 0.08, type: "triangle", gain: 0.026 }),
};

function applySound() {
  $("sound-toggle").setAttribute("aria-pressed", String(soundOn));
  $("sound-state").textContent = soundOn ? "on" : "off";
}
applySound();

$("sound-toggle").addEventListener("click", () => {
  soundOn = !soundOn;
  localStorage.setItem("mg-sound", soundOn ? "on" : "off");
  applySound();
  if (soundOn) sfx.toggle();
});

// The first gesture is what lets audio start at all.
["pointerdown", "keydown"].forEach((evt) =>
  window.addEventListener(evt, () => unlockAudio(), { once: true, passive: true })
);

// One delegated pair covers every link, button and work row on the page.
const interactive = (el) => (el && el.closest ? el.closest("a, button, .work__row") : null);
let hovered = null;

document.addEventListener("pointerover", (event) => {
  const target = interactive(event.target);
  if (!target || target === hovered) return;
  hovered = target;
  if (target.tagName !== "BUTTON" || target.id !== "sound-toggle") sfx.hover();
});

document.addEventListener("pointerout", (event) => {
  const target = interactive(event.target);
  if (target && target === hovered && !target.contains(event.relatedTarget)) hovered = null;
});

document.addEventListener("click", (event) => {
  const target = interactive(event.target);
  if (!target || target.id === "sound-toggle") return;
  sfx.click();
});

/* ------------------------------------------------------------------ *
 * Boot sequence
 * ------------------------------------------------------------------ */

const BOOT_LINES = [
  ["loading textures", "16x16"],
  ["mapping keybinds", "ok"],
  [`indexing ${CONTENT.projects.length} mods`, "ok"],
  ["fetching download counts", "live"],
  ["starting world", "…"],
];

let booted = false;
let bootTimer = 0;

// Resolved by finishBoot(), so the count-up is never spent behind the overlay.
let resolveBoot = null;
const bootDone = new Promise((resolve) => {
  resolveBoot = resolve;
});

function runBoot() {
  const duration = motionOn ? 2100 : 700;
  const lines = $("boot-lines");
  let index = 0;

  if (motionOn) {
    const step = setInterval(() => {
      if (index >= BOOT_LINES.length) {
        clearInterval(step);
        return;
      }
      const [label, status] = BOOT_LINES[index];
      const row = document.createElement("p");
      row.innerHTML = `${label} <b>${status}</b>`;
      lines.appendChild(row);
      index += 1;
    }, duration / (BOOT_LINES.length + 1));
  }

  const start = performance.now();
  const tick = (now) => {
    if (booted) return;
    const p = Math.min(1, (now - start) / duration);
    $("boot-fill").style.width = `${Math.round(p * 100)}%`;
    $("boot-pct").textContent = `${String(Math.round(p * 100)).padStart(3, "0")}%`;
    $("boot-stage").textContent = p < 0.4 ? "loading" : p < 0.85 ? "building" : "ready";
    if (p < 1) requestAnimationFrame(tick);
    else finishBoot();
  };
  requestAnimationFrame(tick);

  // rAF is throttled or paused in background tabs. Never trap the visitor.
  bootTimer = setTimeout(finishBoot, duration + 1400);
}

function finishBoot() {
  if (booted) return;
  booted = true;
  clearTimeout(bootTimer);
  resolveBoot();

  const boot = $("boot");
  boot.classList.add("is-done");
  boot.setAttribute("aria-hidden", "true");
  document.body.classList.remove("is-booting");
  setTimeout(() => boot.remove(), 800);

  reveal(document.querySelectorAll("[data-reveal]"));
  document.querySelectorAll(".hero__title .line").forEach((line) => line.classList.add("is-in"));
}

$("boot-skip").addEventListener("click", finishBoot);

/* Reveal on scroll. */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      revealObserver.unobserve(entry.target);
    });
  },
  { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
);

function reveal(nodes) {
  nodes.forEach((el) => {
    if (el.classList.contains("is-in")) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight) el.classList.add("is-in");
    else revealObserver.observe(el);
  });
}

/* ------------------------------------------------------------------ *
 * Content
 * ------------------------------------------------------------------ */

$("brand-mark").textContent = CONTENT.monogram;
$("foot-name").textContent = CONTENT.name;
$("year").textContent = CONTENT.year;
$("hero-eyebrow").innerHTML = CONTENT.hero.eyebrow;
$("hero-intro").textContent = CONTENT.hero.intro;
$("hero-cta").querySelector(".cta__label").textContent = CONTENT.hero.cta;
$("status-text").textContent = CONTENT.availability.toLowerCase();
$("fact-location").textContent = CONTENT.location;
$("fact-status").textContent = CONTENT.availability;
$("fact-count").textContent = `${CONTENT.projects.length} mods`;
$("work-lede").textContent = CONTENT.workLede;
$("contact-mail").textContent = CONTENT.email;
$("contact-mail").href = `mailto:${CONTENT.email}`;
$("splash").textContent = `${CONTENT.projects.length} mods and counting!`;

// Hero headline: each entry is one masked line of the reveal.
$("hero-title").innerHTML = CONTENT.hero.headline.map((line) => `<span class="line">${line}</span>`).join("");

// Ticker: two copies so the -50% slide loops without a seam.
const tickerTrack = $("ticker-track");
for (let pass = 0; pass < 2; pass += 1) {
  CONTENT.ticker.forEach((word) => {
    const span = document.createElement("span");
    span.textContent = word;
    tickerTrack.appendChild(span);
  });
}

/* Clock — the small proof that a human lives in a timezone. */
function tickClock() {
  $("clock").textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
tickClock();
setInterval(tickClock, 30_000);

/* ------------------------------------------------------------------ *
 * Stats band
 * ------------------------------------------------------------------ */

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

/* Counts 0 → target with an ease-out cubic. This is a one-shot readout, not
   ambient motion, so it runs unless the visitor has explicitly switched motion
   off — the OS preference alone does not suppress it. */
const countOn = stored !== "off";
let countRun = 0;

function countUp(el, target, duration = 1500) {
  if (!countOn) {
    el.textContent = fmt(target);
    return;
  }
  const run = countRun;
  const start = performance.now();
  const step = (now) => {
    if (run !== countRun) return;
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(Math.round(target * eased));
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = fmt(target);
  };
  requestAnimationFrame(step);
  // Frames do not run in a background tab. Land on the real figure regardless.
  setTimeout(() => {
    if (run === countRun) el.textContent = fmt(target);
  }, duration + 400);
}

/* Eases a displayed figure to a new one. Used by the live refresh, where the
   number is already on screen and should travel rather than jump. */
function tweenNumber(el, to, run, duration = 900) {
  const from = Number(el.textContent.replace(/[^\d]/g, "")) || 0;
  if (!countOn || from === to) {
    el.textContent = fmt(to);
    return;
  }
  const start = performance.now();
  const step = (now) => {
    if (run !== countRun) return;
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(Math.round(from + (to - from) * eased));
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = fmt(to);
  };
  requestAnimationFrame(step);
  setTimeout(() => {
    if (run === countRun) el.textContent = fmt(to);
  }, duration + 400);
}

function paintStats(animate) {
  const v = statsValues();
  [
    ["stat-mods", v.mods],
    ["stat-total", v.total],
    ["stat-modrinth", v.modrinth],
    ["stat-curseforge", v.curseforge],
  ].forEach(([id, value]) => {
    const el = $(id);
    if (animate) countUp(el, value);
    else el.textContent = fmt(value);
  });
  $("stats-live").textContent = `${v.mods} mods totalling ${fmt(v.total)} downloads.`;
  $("xp-level").textContent = String(v.mods);
  // A repaint supersedes any count still running: otherwise a stale frame or its
  // fallback timer would write the old target back over the fresher figures.
  if (!animate) countRun += 1;
}

/* Start the band at zero, otherwise the first count frame snaps the numbers
   back down from their final value — a visible jump rather than a count. */
function zeroStats() {
  const v = statsValues();
  ["stat-mods", "stat-total", "stat-modrinth", "stat-curseforge"].forEach((id) => {
    $(id).textContent = "0";
  });
  $("stats-live").textContent = `${v.mods} mods totalling ${fmt(v.total)} downloads.`;
  $("xp-level").textContent = "0";
}

$("stats-note").textContent = `recorded ${CONTENT.statsAsOf}`;
if (countOn) zeroStats();
else paintStats(false);

let statsCounted = false;
const statsObserver = new IntersectionObserver(
  (entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    runCount();
  },
  { threshold: 0.25 }
);
statsObserver.observe(document.querySelector(".stats__grid"));

/* The band sits just under the fold, so waiting for it to be visible would
   mean the count never happens "on open". It runs as the intro finishes. */
function runCount() {
  if (statsCounted) return;
  statsCounted = true;
  statsObserver.disconnect();
  paintStats(true);
}
bootDone.then(runCount);

/* ------------------------------------------------------------------ *
 * Live download counts
 * Both platforms are read straight from the browser and neither needs a key:
 * Modrinth's own project endpoint, and CFWidget's public mirror of the
 * CurseForge totals. A failed fetch changes nothing — the recorded figure
 * stands — and the note under the band says which side is actually live.
 * ------------------------------------------------------------------ */
const liveIds = CONTENT.projects.flatMap((p) => p.listings.filter((l) => l.mid).map((l) => l.mid));
const curseJobs = CONTENT.projects.flatMap((project) =>
  project.listings
    .filter((l) => l.platform === "CurseForge")
    .map((listing) => ({
      project,
      listing,
      // CurseForge's own slug lookup misses newly published projects, but the
      // numeric id always resolves.
      path: listing.cid ? String(listing.cid) : `minecraft/mc-mods/${listing.url.split("/").filter(Boolean).pop()}`,
    }))
);
const CF_API = "https://api.cfwidget.com/";
const LIVE_EVERY = 60_000;
const CURSE_EVERY = 300_000;
const live = { modrinth: false, curse: false };
let liveTimer = 0;
let lastLiveAt = 0;
let lastCurseAt = 0;

function stampNote() {
  const at = new Date(lastLiveAt || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const curse = live.curse ? "curseforge live" : `curseforge recorded ${CONTENT.statsAsOf}`;
  $("stats-note").textContent = `modrinth ${live.modrinth ? "live" : "recorded"} · ${curse} · checked ${at}`;
}

/* Repaints the row meta and eases the band to the new totals, once the
   count-up has already run. Before that the count lands on fresh figures. */
function applyCounts(changed) {
  changed.forEach((project) => {
    const meta = metaRefs.get(project);
    if (!meta) return;
    meta.textContent = compact(projectDownloads(project));
    meta.title = listingBreakdown(project);
  });
  if (!changed.length || !statsCounted) return;
  const v = statsValues();
  const run = (countRun += 1);
  tweenNumber($("stat-total"), v.total, run);
  tweenNumber($("stat-modrinth"), v.modrinth, run);
  tweenNumber($("stat-curseforge"), v.curseforge, run);
  $("stats-live").textContent = `${v.mods} mods totalling ${fmt(v.total)} downloads.`;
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
        if (listing.downloads === entry.downloads) return;
        listing.downloads = entry.downloads;
        changed.add(project);
      });
      live.modrinth = true;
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
      fetch(CF_API + job.path, { cache: "no-store" }).then((res) => (res.ok ? res.json() : null))
    )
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
    live.curse = true;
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

/* ------------------------------------------------------------------ *
 * Work list, hover preview, project dialog
 * ------------------------------------------------------------------ */

const workList = $("work-list");
const preview = $("hover-preview");
const previewArt = $("preview-art");
const previewLogo = $("preview-logo");
const previewLabel = $("preview-label");

let pointerX = 0;
let pointerY = 0;

function placePreview(x, y) {
  const width = preview.offsetWidth || 240;
  const height = preview.offsetHeight || 200;
  let left = x + 26;
  let top = y + 26;
  if (left + width > window.innerWidth - 12) left = x - width - 26;
  if (top + height > window.innerHeight - 12) top = window.innerHeight - height - 12;
  preview.style.transform = `translate(${Math.round(left)}px, ${Math.round(Math.max(12, top))}px)`;
}

function showPreview(project, index) {
  previewArt.style.backgroundImage = `linear-gradient(135deg, ${project.colours[0]}, ${project.colours[1]})`;
  previewLabel.textContent = `${String(index + 1).padStart(2, "0")} · ${project.title}`;
  if (project.icon) {
    previewLogo.src = project.icon;
    previewLogo.hidden = false;
  } else {
    previewLogo.hidden = true;
  }
  preview.classList.add("is-on");
  placePreview(pointerX, pointerY);
}

function hidePreview() {
  preview.classList.remove("is-on");
}

const dialog = $("project-dialog");

function openProject(index) {
  const project = CONTENT.projects[index];
  if (!project) return;

  const platforms = project.listings.map((listing) => listing.platform).join(" + ");
  $("dialog-meta").textContent = `${platforms} · ${fmt(projectDownloads(project))} downloads · ${project.year}`;
  $("dialog-title").textContent = project.title;
  $("dialog-blurb").textContent = project.blurb;
  $("dialog-detail").textContent = project.detail;
  $("dialog-zip").textContent = project.zip;
  $("dialog-art").style.backgroundImage = `linear-gradient(135deg, ${project.colours[0]}, ${project.colours[1]})`;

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
    a.setAttribute("aria-label", `${listing.platform} listing, ${fmt(listing.downloads)} downloads (opens in new tab)`);
    links.appendChild(a);
  });
  $("dialog-note").textContent = "opens in new tab";

  hidePreview();
  dialog.showModal();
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
    img.addEventListener("error", () => img.remove());
    icon.appendChild(img);
  }

  const num = document.createElement("span");
  num.className = "work__num mono";
  num.textContent = String(index + 1).padStart(2, "0");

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

  const arrow = document.createElement("span");
  arrow.className = "work__arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";

  btn.append(icon, num, title, tags, year, arrow);
  li.appendChild(btn);
  workList.appendChild(li);

  btn.addEventListener("click", () => openProject(index));

  if (finePointer && motionOn) {
    btn.addEventListener("pointerenter", () => showPreview(project, index));
    btn.addEventListener("pointerleave", hidePreview);
    btn.addEventListener("focus", () => showPreview(project, index));
    btn.addEventListener("blur", hidePreview);
  }

  revealObserver.observe(btn);
});

$("dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

// The close button, a backdrop click and Escape all end the same way. Watching
// the open attribute catches every one of them, including the paths that fire
// no close event.
new MutationObserver(() => {
  if (!dialog.open) sfx.close();
}).observe(dialog, { attributes: true, attributeFilter: ["open"] });

/* ------------------------------------------------------------------ *
 * About
 * ------------------------------------------------------------------ */

const aboutBody = $("about-body");
const aboutText = document.createElement("div");
aboutText.className = "about__text";
CONTENT.about.paragraphs.forEach((text) => {
  const p = document.createElement("p");
  p.textContent = text;
  aboutText.appendChild(p);
});

const skills = document.createElement("dl");
skills.className = "skills";
CONTENT.about.skills.forEach((group) => {
  const row = document.createElement("div");
  row.className = "skills__group";

  const dt = document.createElement("dt");
  dt.textContent = group.group;

  const dd = document.createElement("dd");
  dd.textContent = group.items.join(" · ");

  row.append(dt, dd);
  skills.appendChild(row);
});

aboutBody.append(aboutText, skills);

/* ------------------------------------------------------------------ *
 * Advancements — the section only exists once there are entries
 * ------------------------------------------------------------------ */

const advSection = document.getElementById("advancements");
const advList = $("adv-list");

if (!CONTENT.advancements || CONTENT.advancements.length === 0) {
  advSection.hidden = true;
} else {
  CONTENT.advancements.forEach((item) => {
    const li = document.createElement("li");
    li.className = "adv__item";

    const year = document.createElement("span");
    year.className = "adv__year";
    year.textContent = item.year;

    const title = document.createElement("span");
    title.className = "adv__title";
    title.textContent = item.title;

    const detail = document.createElement("span");
    detail.className = "adv__detail";
    detail.textContent = item.detail;

    li.append(year, title, detail);
    advList.appendChild(li);
  });
}

/* ------------------------------------------------------------------ *
 * Contact links
 * ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ *
 * Cursor, magnetic CTA, hero grid
 * ------------------------------------------------------------------ */

const cursor = $("cursor");

function onPointerMove(event) {
  pointerX = event.clientX;
  pointerY = event.clientY;
  if (cursor.classList.contains("is-live")) {
    cursor.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
  } else {
    cursor.classList.add("is-live");
    cursor.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
  }
  const over = event.target.closest?.("a, button");
  cursor.classList.toggle("is-over", Boolean(over));
  if (preview.classList.contains("is-on")) placePreview(pointerX, pointerY);
}

if (finePointer && motionOn) {
  document.documentElement.classList.add("has-cursor");
  window.addEventListener("pointermove", onPointerMove, { passive: true });
}

// Magnetic CTA: a few pixels of pull toward the pointer.
const cta = $("hero-cta");
if (finePointer && motionOn) {
  cta.addEventListener("pointermove", (event) => {
    const box = cta.getBoundingClientRect();
    const dx = (event.clientX - (box.left + box.width / 2)) / box.width;
    const dy = (event.clientY - (box.top + box.height / 2)) / box.height;
    cta.style.transform = `translate(${(dx * 8).toFixed(1)}px, ${(dy * 6).toFixed(1)}px)`;
  });
  cta.addEventListener("pointerleave", () => {
    cta.style.transform = "";
  });
}

/* Hero grid: a field of blocks that brightens toward the pointer. */
const canvas = $("hero-grid");
const ctx = canvas.getContext("2d");
let gridWidth = 0;
let gridHeight = 0;
let gridFrame = 0;
let loopId = 0;

function sizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  gridWidth = canvas.clientWidth;
  gridHeight = canvas.clientHeight;
  canvas.width = Math.round(gridWidth * ratio);
  canvas.height = Math.round(gridHeight * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function drawGrid(time) {
  if (!gridWidth || !gridHeight) return;
  ctx.clearRect(0, 0, gridWidth, gridHeight);

  const step = 34;
  const cols = Math.ceil(gridWidth / step) + 1;
  const rows = Math.ceil(gridHeight / step) + 1;
  const cx = pointerX || gridWidth * 0.6;
  const cy = pointerY || gridHeight * 0.4;

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const px = x * step;
      const py = y * step;
      const wobble = motionOn ? Math.sin(time / 900 + x * 0.6 + y * 0.4) * 3 : 0;
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy);
      const near = Math.max(0, 1 - dist / 260);
      const size = 2 + near * 3;

      if (near > 0.02) {
        ctx.fillStyle = `rgba(${124 + Math.round(near * 30)}, ${189 - Math.round(near * 20)}, ${75 + Math.round(near * 40)}, ${0.18 + near * 0.5})`;
      } else {
        ctx.fillStyle = "rgba(124, 189, 75, 0.14)";
      }
      ctx.fillRect(Math.round(px), Math.round(py + wobble), size, size);
    }
  }
}

function loop(time) {
  drawGrid(time);
  loopId = requestAnimationFrame(loop);
}

function startLoops() {
  if (!motionOn) {
    drawGrid(0);
    return;
  }
  cancelAnimationFrame(loopId);
  loopId = requestAnimationFrame(loop);
}

function stopLoops() {
  cancelAnimationFrame(loopId);
  drawGrid(0);
}

sizeCanvas();
window.addEventListener("resize", () => {
  sizeCanvas();
  if (!motionOn) drawGrid(0);
});

/* ------------------------------------------------------------------ *
 * Start
 * ------------------------------------------------------------------ */

runBoot();
startLoops();
