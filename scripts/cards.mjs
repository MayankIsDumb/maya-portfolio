import { mkdir, readFile } from "node:fs/promises";
import { CONTENT } from "../js/content.js";
import { versions } from "../js/versions.js";
import { browser, preview } from "./browser.mjs";

const embed = async (p, t) =>
  "data:" + t + ";base64," + (await readFile(p)).toString("base64");
const [land, head, pixel, space] = await Promise.all([
  embed("assets/valley.png", "image/png"),
  embed("assets/character/head.png", "image/png"),
  embed("assets/fonts/pixel.woff2", "font/woff2"),
  embed("assets/fonts/space.woff2", "font/woff2"),
]);
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
await mkdir("assets/cards", { recursive: true });
const client = await browser();
try {
  const page = await client.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });
  for (const [index, p] of CONTENT.projects.entries()) {
    const slug = p.listings[0].url.split("/").at(-1);
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    @font-face{font-family:Pixel;src:url("${pixel}")}@font-face{font-family:Space;src:url("${space}");font-weight:300 700}
    *{box-sizing:border-box}html,body{margin:0;width:1200px;height:630px;overflow:hidden}body{background:#090e1f;color:#f4f7ff;font:28px Space,sans-serif}
    main{position:relative;width:100%;height:100%;isolation:isolate;display:flex;flex-direction:column;align-items:flex-start;padding:54px 68px}
    main::before,main::after{content:"";position:absolute;inset:0;z-index:-1}main::before{background:url("${land}") center/cover;image-rendering:pixelated}
    main::after{background:linear-gradient(90deg,#080e24fa,#0a132de8 58%,#10244366),linear-gradient(0deg,#080e24ed,transparent 70%)}
    header,footer{display:flex;align-items:center;gap:18px}header{font:16px Pixel;color:#67f5c1}header img{width:48px;height:48px;object-fit:contain;image-rendering:pixelated}
    small{font:14px Pixel;letter-spacing:2px;color:#a8bade;margin-top:60px}h1{font:700 76px/1.05 Space;margin:14px 0 16px;letter-spacing:-4px;max-width:1060px}
    p{font:28px/1.3 Space;color:#c8d6e7;max-width:930px;margin:0}footer{margin-top:auto;font:18px Space;color:#b9c9e4}footer b{color:#67f5c1}footer i{border:1px solid #67f5c1;width:32px}
    </style><main><header><img src="${head}">MAYA DA GOAT</header><small>MOD LIBRARY / ${String(index + 1).padStart(2, "0")}</small><h1>${escape(p.title)}</h1><p>${escape(p.blurb)}</p><footer><b>${Object.keys(versions[slug]).join(" · ")}</b><i></i> mayagoated</footer></main>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "assets/cards/" + slug + ".jpg",
      type: "jpeg",
      quality: 86,
    });
  }
  const server = await preview();
  try {
    await page.route(/^https:\/\//, (r) => r.abort());
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(server.origin + "/", { waitUntil: "domcontentloaded" });
    await page.locator("#avatar.ready").waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "assets/site-preview.jpg",
      type: "jpeg",
      quality: 90,
    });
  } finally {
    server.close();
  }
} finally {
  await client.close();
}
console.log("Rendered the homepage preview and all 15 individual mod cards.");
