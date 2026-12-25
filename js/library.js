import { CONTENT } from "./content.js";
import { galleries } from "./gallery.js";
import { versions } from "./versions.js";
import { notify } from "./world.js";
const $ = (id) => document.getElementById(id);
const projects = CONTENT.projects;
const loaders = ["Fabric", "Forge", "NeoForge"];
for (const project of projects) {
  project.slug = project.listings[0].url.split("/").pop();
  project.builds = versions[project.slug];
  project.tags = [
    ...Object.keys(project.builds),
    ...project.tags.filter((tag) => !loaders.includes(tag)),
  ];
}
const picker = $("version");
const sortVersions = (a, b) => b.localeCompare(a, "en", { numeric: true });
function updateOptions() {
  const all = new Set(projects.flatMap((p) => Object.values(p.builds).flat()));
  const selected = picker.value;
  picker.replaceChildren(
    new Option("All versions", ""),
    ...[...all].sort(sortVersions).map((v) => new Option("Minecraft " + v, v)),
  );
  if (all.has(selected)) picker.value = selected;
}
updateOptions();

export function showBuilds(project) {
  const details = $("compat");
  details.open = false;
  const rows = Object.entries(project.builds).map(([loader, versions]) => {
    const row = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = loader + " ";
    row.append(strong, versions.join(", "));
    return row;
  });
  details.querySelector("div").replaceChildren(...rows);
}

export function leaders(open, downloads) {
  const best = projects
    .slice()
    .sort((a, b) => downloads(b) - downloads(a))
    .slice(0, 3);
  const host = $("leaders");
  const buttons = best.map((p, i) => {
    let btn = host.children[i];
    if (!btn || btn.dataset.slug !== p.slug) {
      btn = document.createElement("button");
      btn.dataset.slug = p.slug;
      btn.setAttribute("aria-haspopup", "dialog");
      btn.style.backgroundImage = p.screenshot
        ? `url("${p.screenshot}"),url("assets/valley.png")`
        : 'url("assets/valley.png")';
      const rank = document.createElement("small");
      rank.textContent = "#0" + (i + 1);
      const title = document.createElement("strong");
      title.textContent = p.title;
      btn.append(rank, title, document.createElement("span"));
      btn.onclick = () => open(projects.indexOf(p), btn);
    }
    btn.lastChild.textContent =
      downloads(p).toLocaleString("en-US") + " downloads ↗";
    return btn;
  });
  if (buttons.some((b, i) => b !== host.children[i]))
    host.replaceChildren(...buttons);
}

// Keep personal totals independent of the studio's other developers.
const studioID = 120445330;
const otherListings = new Map([
  [1542211, "9cy57mJO"],
  [1531174, "aTVPwf6V"],
  [1603955, "zPQGYuE3"],
]);
async function json(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw Error(response.status);
  return response.json();
}
async function modrinthExtras() {
  const catalog = await json(
    "https://api.modrinth.com/v3/organization/afkz-studios/projects",
  );
  const known = new Set(projects.flatMap((p) => p.listings.map((l) => l.mid)));
  return catalog
    .filter((p) => p.project_types.includes("mod") && !known.has(p.id))
    .map((p) => ({
      key: p.id,
      title: p.name,
      icon: p.icon_url,
      date: p.published,
      url: "https://modrinth.com/mod/" + encodeURIComponent(p.slug),
    }));
}
async function curseExtras() {
  const author = await json("https://api.cfwidget.com/author/" + studioID);
  const known = new Set(projects.flatMap((p) => p.listings.map((l) => l.cid)));
  const extra = author.projects.filter(
    (p) => !known.has(p.id) && !/^project-\d+$/.test(p.name),
  );
  const results = [];
  for (const item of extra) {
    try {
      const p = await json("https://api.cfwidget.com/" + Number(item.id));
      if (
        !p.files?.length ||
        !p.members.some((m) => m.id === studioID) ||
        !p.urls.project.startsWith(
          "https://www.curseforge.com/minecraft/mc-mods/",
        )
      )
        continue;
      results.push({
        key: otherListings.get(item.id) || item.id,
        title: p.title,
        icon: p.thumbnail,
        date: p.created_at,
        url: p.urls.project,
      });
    } catch {
      /* One unavailable project shouldn't prevent discovery. */
    }
  }
  return results;
}
export function discover() {
  const entries = new Map();
  function add(items) {
    for (const item of items) {
      if (!entries.has(item.key) || item.url.includes("modrinth.com/"))
        entries.set(item.key, item);
    }
    const rows = Array.from(entries.values())
      .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
      .map((p) => {
        const li = document.createElement("li");
        const link = document.createElement("a");
        link.href = p.url;
        link.target = "_blank";
        link.rel = "noopener";
        if (p.icon) {
          const icon = new Image(38, 38);
          icon.alt = "";
          icon.loading = "lazy";
          icon.src = p.icon;
          icon.onerror = () => icon.remove();
          link.append(icon);
        }
        link.append(p.title + " ↗");
        li.append(link);
        return li;
      });
    $("studio-list").replaceChildren(...rows);
    $("studio").hidden = !rows.length;
  }
  return Promise.allSettled([
    modrinthExtras().then(add),
    curseExtras().then(add),
  ]);
}

async function copy(button, value) {
  try {
    await navigator.clipboard.writeText(value);
    const label = (button.dataset.label ||= button.textContent);
    button.textContent = "Copied ✓";
    clearTimeout(button.reset);
    button.reset = setTimeout(() => (button.textContent = label), 1700);
  } catch {
    window.prompt("Copy this text", value);
  }
}
$("copy-mail").onclick = () =>
  copy($("copy-mail"), document.querySelector(".contact__mail").href.slice(7));

const dialog = $("project-dialog");
const art = $("dialog-art");
const nav = $("gallery-nav");
let slides = [],
  slide = 0,
  start,
  active;
const photo = $("gallery-photo"),
  note = $("gallery-note");
function draw() {
  const url = slides[slide];
  const expanded = dialog.classList.contains("viewing");
  $("zoom").textContent =
    (expanded ? "Back to details" : "View screenshot") +
    " · " +
    (slide + 1) +
    " / " +
    slides.length;
  nav.hidden = !url;
  $("previous").disabled = $("next").disabled = slides.length < 2;
  note.textContent = "";
  note.hidden = true;
  photo.hidden = true;
  photo.onload = null;
  photo.onerror = null;
  if (!url) {
    photo.removeAttribute("src");
    photo.alt = "";
    return;
  }
  photo.alt =
    active.title + " — screenshot " + (slide + 1) + " of " + slides.length;
  photo.onload = () => {
    photo.hidden = false;
    note.hidden = true;
  };
  photo.onerror = () => {
    photo.hidden = true;
    note.textContent =
      "Screenshot unavailable. Open the project listing below to view its gallery.";
    note.hidden = false;
  };
  photo.src = url;
}
function move(n) {
  if (slides.length < 2) return;
  slide = (slide + n + slides.length) % slides.length;
  draw();
}
$("previous").onclick = () => move(-1);
$("next").onclick = () => move(1);
$("zoom").onclick = () => {
  dialog.classList.toggle("viewing");
  dialog.scrollTop = 0;
  draw();
};
dialog.addEventListener("keydown", (e) => {
  if (nav.hidden) return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    move(e.key === "ArrowLeft" ? -1 : 1);
  }
  if (e.key === "Escape" && dialog.classList.contains("viewing")) {
    e.preventDefault();
    $("zoom").click();
  }
});
art.addEventListener("touchstart", (e) => (start = e.touches[0]), {
  passive: true,
});
art.addEventListener(
  "touchcancel",
  () => {
    start = null;
  },
  { passive: true },
);
art.addEventListener(
  "touchend",
  (e) => {
    if (!start || nav.hidden) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    if (
      Math.abs(dx) > 45 &&
      Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - start.clientY)
    )
      move(dx < 0 ? 1 : -1);
    start = null;
  },
  { passive: true },
);
export function setupGallery(p) {
  active = p;
  dialog.classList.remove("viewing");
  const key = p.listings[0].mid || p.slug;
  slides = [
    ...new Set([p.screenshot, ...(galleries[key] || [])].filter(Boolean)),
  ];
  slide = 0;
  draw();
  const href = new URL("mods/" + p.slug + "/", location.href);
  $("share").onclick = () => copy($("share"), href.href);
}

export function routes(open) {
  function sync() {
    const slug = new URL(location.href).searchParams.get("mod");
    const i = projects.findIndex((p) => p.slug === slug);
    if (i === -1) {
      if (dialog.open) dialog.close();
      return;
    }
    if (!dialog.open) open(i, null, false);
  }
  dialog.addEventListener("close", () => {
    if (dialog.open) return; // Ignore a queued close after a rapid history reopen.
    const url = new URL(location.href);
    if (!url.searchParams.has("mod")) return;
    if (history.state?.mod) history.back();
    else {
      url.searchParams.delete("mod");
      history.replaceState(null, "", url);
      $("work").scrollIntoView({ behavior: "instant" });
    }
  });
  window.addEventListener("popstate", sync);
  sync();
}

export function inventory(host) {
  const descriptions = {
    Fabric: "Lightweight client mods, keybinds and HUD overlays.",
    Forge: "Configurable client mods for Forge installations.",
    NeoForge: "Multi-loader ports and compatibility updates.",
    Paper: "Server plugins and custom gameplay for Paper.",
    Spigot: "Server commands and events using the Spigot API.",
    Modrinth: "Browse AFKZ Studios releases on Modrinth.",
    CurseForge: "Find builds and version histories on CurseForge.",
  };
  const colors = [
    "#f6d6a0",
    "#8da2be",
    "#ff9660",
    "#f2f1fe",
    "#f9cd55",
    "#62f0a4",
    "#ff8065",
  ];
  const icons = [
    "M2 3h12v3H2zM3 7h10v3H3zM2 11h12v2H2z",
    "M1 3h14v3h-2v2H5V6H3V5H1zM7 9h4v2h2v2H5v-2h2z",
    "M1 2h3v2h8V2h3v8h-2v2h-3v2H6v-2H3v-2H1zM4 7v2h2V7zm6 0v2h2V7z",
    "M3 1h7v4h3v10H3zM5 7v1h6V7zm0 3v1h5v-1z",
    "M2 4h6V2h3v2h3v3h-4v2H7V7H2zm0 5h2v3H2zm8 1h2v4h-2z",
    "M5 1h6v2h2v2h2v6h-2v2h-2v2H5v-2H3v-2H1V5h2V3h2zM6 5v6h4V5z",
    "M2 3h12v2h-2v3h-2v3h2v2H4v-2h2V8H4V6H2z",
  ];
  host.innerHTML =
    '<h3>Skill inventory</h3><div class="slots"></div><p class="item-info" aria-live="polite"></p>';
  const slots = host.querySelector(".slots"),
    info = host.querySelector("p");
  const found = new Set();
  CONTENT.about.skills
    .flatMap((g) => g.items)
    .forEach((key, i) => {
      const btn = document.createElement("button");
      btn.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" fill="${colors[i]}" d="${icons[i]}"/></svg>${key}`;
      btn.onclick = () => {
        for (const item of slots.children)
          item.setAttribute("aria-pressed", String(item === btn));
        info.textContent = descriptions[key];
        if (CONTENT.links[key.toLowerCase()]) {
          const link = document.createElement("a");
          link.href = CONTENT.links[key.toLowerCase()].url;
          link.textContent = " Open ↗";
          info.append(link);
        }
        if (!found.has(key)) {
          found.add(key);
          btn.classList.add("collected");
          if (found.size === icons.length) notify("Full inventory!");
        }
      };
      btn.setAttribute("aria-pressed", "false");
      slots.append(btn);
    });
  info.textContent =
    "Pick an item to inspect it. Collect all seven to unlock an achievement.";
}
