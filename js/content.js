// Real content for maya-portfolio.
// Every project carries a `listings` array: a mod can be published on Modrinth,
// CurseForge, or both, and the totals on the page are summed across all of them.
// Entries carry the id each platform needs: `mid` for Modrinth, `cid` for
// CurseForge. Both are refreshed live in the browser; the stored counts are
// only a fallback for when a fetch fails.

export const CONTENT = {
  name: "Maya Da Goat",
  monogram: "MG",
  role: "Minecraft mod & plugin developer",
  year: "2026",
  email: "negi61122@gmail.com",
  // PENDING: still no city from you. "Remote" is a safe stand-in.
  location: "Remote",
  availability: "Open to work",
  statsAsOf: "04 Dec 2026",

  hero: {
    eyebrow: "Minecraft mod & plugin developer",
    headline: ["I build Minecraft", "mods &amp; plugins for", "<em>every</em> loader."],
    intro:
      "Client-side mods for Fabric, Forge and NeoForge; plugins for Paper and Spigot. Fourteen mods published across Modrinth and CurseForge.",
    cta: "Get in touch",
  },

  ticker: ["fabric", "forge", "neoforge", "paper", "spigot", "java", "mods", "plugins"],

  workLede: "Fourteen mods on Modrinth and CurseForge. Open one for the short version.",

  projects: [
    {
      title: "Full Bright +",
      year: "2026",
      zip: "fullbright-plus.jar",
      blurb: "Fullbright and no-fog with in-game keybinds, shipping for three loaders at once.",
      detail:
        "Removes darkness and distance fog on the client — G toggles fullbright, H clears fog, J opens the config menu. One codebase covers Minecraft 1.21 through 26.3 across Fabric, Forge and NeoForge. MIT licensed.",
      tags: ["Fabric", "Forge", "NeoForge"],
      icon: "https://cdn.modrinth.com/data/xf0fHoGZ/4046db10830df54bc7c92f8ee779d20d87197c2f.png",
      colours: ["#7ce038", "#12240d"],
      listings: [
        { platform: "Modrinth", downloads: 40812, url: "https://modrinth.com/mod/fullbright-plus", mid: "xf0fHoGZ" },
        { platform: "CurseForge", downloads: 4751, cid: 1567838, url: "https://www.curseforge.com/minecraft/mc-mods/fullbright-plus" },
      ],
    },
    {
      title: "Better Hitbox",
      year: "2026",
      zip: "better-hitbox.jar",
      blurb: "Colour-coded hitboxes for combat practice, replacing the vanilla F3+B view.",
      detail:
        "Custom colours for both regular and crosshair-targeted entities, per-entity targeting, adjustable opacity and line width, and a config GUI via ModMenu. Supports 1.21.6 through 26.3 on Fabric, Forge and NeoForge. Listed on CurseForge as Hitbox-Enhanced.",
      tags: ["Fabric", "Forge", "NeoForge"],
      icon: "https://cdn.modrinth.com/data/cL7A0I0X/73832c4c6d8dc1e2907890de755f052d437f4ce3.jpeg",
      colours: ["#58a6ff", "#101f36"],
      listings: [
        { platform: "Modrinth", downloads: 22323, url: "https://modrinth.com/mod/better-hitbox", mid: "cL7A0I0X" },
        { platform: "CurseForge", downloads: 10360, cid: 1618778, url: "https://www.curseforge.com/minecraft/mc-mods/hitbox-enhanced" },
      ],
    },
    {
      title: "Health Indicator +",
      year: "2026",
      zip: "health-indicator.jar",
      blurb: "Health, armour and absorption above every entity's head.",
      detail:
        "Pixel-art hearts or plain numbers, armour icons, percentage mode, per-entity filtering and offset controls — all from a config screen opened with I. Supports 1.21.1 through 26.3 on three loaders.",
      tags: ["Fabric", "Forge", "NeoForge"],
      icon: "https://cdn.modrinth.com/data/yGD0NG7s/4ab6bbb55f27c72293f47f6e070150449f4fab43.jpeg",
      colours: ["#d93870", "#3a0f22"],
      listings: [
        { platform: "Modrinth", downloads: 3288, url: "https://modrinth.com/mod/health-indicator-ygd0ng7s", mid: "yGD0NG7s" },
        { platform: "CurseForge", downloads: 2185, cid: 1607266, url: "https://www.curseforge.com/minecraft/mc-mods/health-indicator-plus" },
      ],
    },
    {
      title: "Shield Indicator",
      year: "2026",
      zip: "shield-indicator.jar",
      blurb: "The shield changes colour with its state: idle, blocking, windup, cooling down.",
      detail:
        "Each state's colour can be toggled independently, with built-in presets and a single-page config screen. Client-side only, so it works on any server. Fabric, Forge and NeoForge.",
      tags: ["Fabric", "Forge", "NeoForge"],
      icon: "https://media.forgecdn.net/avatars/thumbnails/2030/9/256/256/639242647557921822.png",
      colours: ["#f5b82e", "#3d2a05"],
      listings: [
        { platform: "CurseForge", downloads: 4882, cid: 1683966, url: "https://www.curseforge.com/minecraft/mc-mods/shield-indicator" },
      ],
    },
    {
      title: "Client Kits",
      year: "2026",
      zip: "client-kits.jar",
      blurb: "Save your whole inventory as named kits, restore it with one command.",
      detail:
        "/kit save stores hotbar, armour and offhand under a name; /kit load brings it back. Built for 1.21.11 and the 26.x line.",
      tags: ["Fabric", "Commands"],
      icon: "https://media.forgecdn.net/avatars/thumbnails/1956/733/256/256/639211733535210545.png",
      colours: ["#9df06a", "#17300f"],
      listings: [
        { platform: "CurseForge", downloads: 2635, cid: 1634566, url: "https://www.curseforge.com/minecraft/mc-mods/client-kits" },
      ],
    },
    {
      title: "Fake FPS Plus",
      year: "2026",
      zip: "fake-fps-plus.jar",
      blurb: "Set the FPS display to a fixed number or a random range.",
      detail:
        "F6 opens the config GUI, where the counter can be pinned to a value or randomised. Fabric, Forge and NeoForge, client-side.",
      tags: ["Fabric", "Forge", "NeoForge"],
      icon: "https://media.forgecdn.net/avatars/thumbnails/1950/28/256/256/639208991035516042.png",
      colours: ["#7ce038", "#1b1206"],
      listings: [
        { platform: "CurseForge", downloads: 1672, cid: 1630038, url: "https://www.curseforge.com/minecraft/mc-mods/fake-fps-plus" },
      ],
    },
    {
      title: "Zooom",
      year: "2026",
      zip: "zooom.jar",
      blurb: "Smooth, configurable zoom with scroll-while-zooming and a secondary key.",
      detail:
        "Hold C to zoom, scroll while holding to fine-tune, F6 for a second zoom level. Instant, linear or eased transitions, spyglass integration and a dark settings screen.",
      tags: ["Fabric", "Forge", "NeoForge"],
      icon: "https://media.forgecdn.net/avatars/thumbnails/2050/326/256/256/639251420297642302.png",
      colours: ["#58a6ff", "#0d1a2b"],
      listings: [
        { platform: "CurseForge", downloads: 1421, cid: 1698087, url: "https://www.curseforge.com/minecraft/mc-mods/zooom" },
      ],
    },
    {
      title: "Sit Plus",
      year: "2026",
      zip: "sit-plus.jar",
      blurb: "Right-click a slab or stair to sit; /lay to lie down anywhere.",
      detail:
        "Configurable reach distance, auto-ejection when the block underneath is broken, ModMenu integration. Covers seven Minecraft versions from 1.21.1 through 26.2.",
      tags: ["Fabric", "Forge", "NeoForge"],
      icon: "https://media.forgecdn.net/avatars/thumbnails/1954/333/256/256/639210762475591290.png",
      colours: ["#f5b82e", "#2b1d08"],
      listings: [
        { platform: "CurseForge", downloads: 1342, cid: 1632884, url: "https://www.curseforge.com/minecraft/mc-mods/sit-plus" },
      ],
    },
    {
      title: "Hit Color",
      year: "2026",
      zip: "hit-colour.jar",
      blurb: "Replaces the red damage flash with a colour and opacity you pick.",
      detail:
        "Swaps the vanilla entity hit-flash for a configurable tint, client-side on Fabric. Works from 1.21.11 through 26.2.",
      tags: ["Fabric", "Client-side"],
      icon: "https://media.forgecdn.net/avatars/thumbnails/2030/335/256/256/639242802968207858.png",
      colours: ["#ff5c93", "#2c0a16"],
      listings: [
        { platform: "CurseForge", downloads: 1074, cid: 1683957, url: "https://www.curseforge.com/minecraft/mc-mods/hit-color" },
      ],
    },
    {
      title: "Keyboard Mouse Overlay",
      year: "2026",
      zip: "keyboard-mouse-overlay.jar",
      blurb: "A keystrokes display for your own screen, built for everyday play.",
      detail:
        "Shows the keys and mouse buttons you are pressing without touching gameplay, world rendering or networking. Fabric, MIT licensed, 1.21.11 through 26.3.",
      tags: ["Fabric", "HUD"],
      icon: "https://media.forgecdn.net/avatars/thumbnails/2154/653/256/256/639287556272648152.png",
      colours: ["#a8ff52", "#152a0d"],
      listings: [
        { platform: "CurseForge", downloads: 1199, cid: 1770079, url: "https://www.curseforge.com/minecraft/mc-mods/keyboard-mouse-overlay" },
      ],
    },
    {
      title: "Armor HUD",
      year: "2026",
      zip: "armor-hud.jar",
      blurb: "What you are wearing, and how close each piece is to breaking.",
      detail:
        "A client-side HUD showing worn armour with durability, styled to sit alongside the hotbar. Fabric, Forge and NeoForge on 26.1 through 26.3.",
      tags: ["Fabric", "Forge", "NeoForge"],
      icon: "https://media.forgecdn.net/avatars/thumbnails/2192/630/256/256/639299093652658061.png",
      colours: ["#c9ff74", "#1d2c08"],
      listings: [
        { platform: "CurseForge", downloads: 2556, cid: 1796152, url: "https://www.curseforge.com/minecraft/mc-mods/armor-hud-hotbar-style" },
      ],
    },
    {
      title: "Ping Display +",
      year: "2026",
      zip: "ping-display.jar",
      blurb: "Everyone's ping as a readable number in the tab list.",
      detail:
        "Colour can follow latency automatically or stay fixed, with selectable formats like 120ms or Ping 120. Fabric, 26.1 through 26.3.",
      tags: ["Fabric", "HUD"],
      icon: "https://media.forgecdn.net/avatars/thumbnails/2154/791/256/256/639287636033414564.jpg",
      colours: ["#7ce038", "#101a0a"],
      listings: [
        { platform: "CurseForge", downloads: 167, cid: 1770167, url: "https://www.curseforge.com/minecraft/mc-mods/ping-display-2" },
      ],
    },
    {
      title: "Multi Keybinds",
      year: "2026",
      zip: "multikeybind.jar",
      blurb: "Point several keys at one action — the thing vanilla keybinds refuse to do.",
      detail:
        "Minecraft binds one action to one key; this adds aliases so any number of keys fire the same action. Bind the extras in an in-game editor (F7) or by hand in config/keyalias.json. Fabric, Forge and NeoForge on 1.21.11 and 26.1 through 26.3.",
      tags: ["Fabric", "Forge", "NeoForge"],
      icon: "https://media.forgecdn.net/avatars/thumbnails/2199/385/256/256/639300968660128228.jpg",
      colours: ["#a78bfa", "#1a1230"],
      listings: [
        { platform: "CurseForge", downloads: 470, cid: 1800731, url: "https://www.curseforge.com/minecraft/mc-mods/multi-keybinds" },
      ],
    },
    {
      title: "In-Game Skin Changer",
      year: "2026",
      zip: "skin-changer.jar",
      blurb: "Change your skin without leaving the game, with a live 3D preview.",
      detail:
        "Type a player name to pull that account's official skin from Mojang, or load a 64x64 PNG from disk. K opens the screen; the change is client-side, so servers still see your real skin.",
      tags: ["Fabric", "Client-side"],
      icon: "https://media.forgecdn.net/avatars/thumbnails/2195/809/256/256/639299973280577164.jpg",
      colours: ["#58a6ff", "#101f36"],
      listings: [
        { platform: "CurseForge", downloads: 182, cid: 1798274, url: "https://www.curseforge.com/minecraft/mc-mods/ingame-skin-changer" },
      ],
    },
  ],

  about: {
    paragraphs: [
      "I make Minecraft mods and plugins as AFKZ Studios — client-side mods on Fabric, Forge and NeoForge, and server-side work on Paper and Spigot. Fourteen mods are public across Modrinth and CurseForge, and every download count on this page is summed from the real listings.",
      "The work I like is the unglamorous kind: something that should be configurable, a behaviour that should be switchable, a setting that should not require editing a file to change. Full Bright + is the clearest example — brightness and fog as two keybinds and a menu, ported across three loaders and every recent Minecraft version.",
    ],
    skills: [
      { group: "Client", items: ["Fabric", "Forge", "NeoForge"] },
      { group: "Server", items: ["Paper", "Spigot"] },
      { group: "Ships on", items: ["Modrinth", "CurseForge"] },
    ],
  },

  // PENDING: no entries supplied, so the section hides itself.
  advancements: [],

  links: {
    github: { label: "GitHub", handle: "MayankIsDumb", url: "https://github.com/MayankIsDumb" },
    modrinth: { label: "Modrinth", handle: "afkz-studios", url: "https://modrinth.com/organization/afkz-studios" },
    curseforge: { label: "CurseForge", handle: "afkzstudios", url: "https://www.curseforge.com/members/afkzstudios" },
  },
};
