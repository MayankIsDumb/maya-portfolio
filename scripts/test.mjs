import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { preview, browser } from "./browser.mjs";
import { CONTENT } from "../js/content.js";
import { versions } from "../js/versions.js";

const live = process.argv.includes("--live");
const out = ".qa";
await mkdir(out, { recursive: true });
const slugs = CONTENT.projects.map((p) => p.listings[0].url.split("/").at(-1));
const check = (ok, name) => {
  assert.ok(ok, name);
  console.log("PASS", name);
};
check(new Set(slugs).size === 15, "15 unique personal projects");
for (const [i, p] of CONTENT.projects.entries()) {
  const slug = slugs[i],
    html = await readFile("mods/" + slug + "/index.html", "utf8");
  const card = await readFile("assets/cards/" + slug + ".jpg");
  check(
    html.includes("assets/cards/" + slug + ".jpg") &&
      card[0] === 255 &&
      card[1] === 216 &&
      Object.keys(versions[slug]).length > 0,
    slug + " share card and compatible builds",
  );
}
const site = await preview();
const b = await browser();
const errors = [];
try {
  const widths = live ? [1360] : [1360, 390, 320, 768];
  for (const w of widths) {
    const ctx = await b.newContext({
      viewport: { width: w, height: w === 1360 ? 820 : 844 },
      deviceScaleFactor: 1,
      hasTouch: w < 700,
      isMobile: w < 700,
      permissions: ["clipboard-read", "clipboard-write"],
      reducedMotion: w < 400 ? "reduce" : "no-preference",
    });
    const page = await ctx.newPage();
    const requests = [];
    page.on("request", (request) => requests.push(request.url()));
    page.on("pageerror", (err) => errors.push(err.message));
    if (!live) await page.route(/^https:\/\//, (r) => r.abort());
    try {
      await page.goto(site.origin + "/", { waitUntil: "domcontentloaded" });
      await page.locator("#avatar.ready").waitFor({ timeout: 8000 });
      await page.evaluate(() => document.fonts.ready);
      check(
        (await page.locator(".body3d .part").count()) === 6 &&
          (await page.locator(".body3d .face").count()) === 36,
        w + " actual 64×64 skin cuboids",
      );
      check(
        (await page.locator(".work__row:visible").count()) === 15 &&
          (await page.locator("#leaders button").count()) === 3,
        w + " personal library and top 3",
      );
      check(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        w + " viewport fit",
      );
      check(
        (await page.locator("#activity, #chart, #activity-caption").count()) ===
          0 &&
          (await page.locator("#contact .eyebrow").textContent()).includes(
            "03 / Contact",
          ) &&
          (await page
            .locator('#contact-links a[href="https://github.com/MayankIsDumb"]')
            .count()) === 1,
        w +
          " no GitHub activity section; numbered contact and GitHub link preserved",
      );
      if (live) {
        await page.waitForFunction(
          () => document.querySelector("#studio-list").children.length > 0,
          null,
          { timeout: 30000 },
        );
        await page.waitForTimeout(3000);
        console.log(
          "LIVE",
          await page.locator("#stats-note").innerText(),
          await page.locator("#studio-list li").allTextContents(),
        );
        check(
          (await page.locator(".work__row").count()) === 15,
          "live studio discoveries excluded from personal totals",
        );
        await page
          .locator("body")
          .evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      }
      await page.waitForFunction(
        () => document.getElementById("stat-mods").textContent === "15",
      );
      if (w === 1360 || w === 390)
        await page.screenshot({
          path: out + "/home-" + w + (live ? "-live" : "") + ".png",
        });
      if (w === 1360) {
        const motion = await page.evaluate(() => {
          const sample = (selector, times) => {
            const el = document.querySelector(selector),
              animation = el.getAnimations()[0];
            animation.pause();
            const result = times.map((t) => {
              animation.currentTime = t;
              return [
                getComputedStyle(el).opacity,
                getComputedStyle(el).transform,
              ];
            });
            animation.play();
            return result;
          };
          return {
            dusk: sample(".sunset", [0, 37400]).map((s) => s[0]),
            eyes: sample(".lids", [0, 3551]).map((s) => s[1]),
            fly: sample(".firefly", [0, 1050]).map((s) => s[0]),
          };
        });
        for (const values of Object.values(motion))
          assert.notEqual(values[0], values[1]);
        check(true, "actual dusk, blink and firefly animation states change");
        await page.mouse.move(830, 250);
        const old = await page
          .locator(".body3d")
          .evaluate((e) => e.style.getPropertyValue("--yaw"));
        await page.mouse.move(1140, 360);
        await page.waitForTimeout(120);
        check(
          (await page
            .locator(".body3d")
            .evaluate((e) => e.style.getPropertyValue("--yaw"))) !== old,
          "head follows the cursor",
        );
        check(
          (await page
            .locator(".ridge")
            .evaluate((e) => getComputedStyle(e).translate)) !==
            (await page
              .locator(".moon")
              .evaluate((e) => getComputedStyle(e).translate)),
          "landscape depths move independently",
        );
        await page.locator("#avatar").click();
        check(
          (await page.locator("#toast").innerText()).includes(
            "Secret handshake",
          ),
          "character easter egg",
        );
      }
      await page.getByRole("link", { name: /Explore mods/ }).click();
      const expectTop = await page.evaluate(async () => {
        const { CONTENT } = await import("/js/content.js");
        return [...CONTENT.projects]
          .sort(
            (a, b) =>
              b.listings.reduce((n, l) => n + l.downloads, 0) -
              a.listings.reduce((n, l) => n + l.downloads, 0),
          )
          .slice(0, 3)
          .map((p) => p.title);
      });
      assert.deepEqual(
        await page.locator("#leaders strong").allTextContents(),
        expectTop,
      );
      if (w === 1360 || w === 390)
        await page.screenshot({
          path: out + "/library-" + w + (live ? "-live" : "") + ".png",
        });
      await page.locator("#search").fill("Saturation Enhanced");
      await page
        .locator(".filters")
        .getByRole("button", { name: "Forge", exact: true })
        .click();
      check(
        (await page.locator(".work__row:visible").count()) === 0,
        w + " real excluded loader combination",
      );
      await page
        .locator(".filters")
        .getByRole("button", { name: "Fabric", exact: true })
        .click();
      await page
        .locator("#version")
        .selectOption(versions["saturation-enhanced"].Fabric[0]);
      check(
        (await page.locator(".work__row:visible").count()) === 1,
        w + " search + loader + version",
      );
      await page.locator("#version").selectOption("");
      await page.locator("#search").fill("");
      await page.getByRole("button", { name: "All", exact: true }).click();
      await page
        .locator(".work__btn")
        .filter({ hasText: "Better Hitbox" })
        .click();
      check(
        (await page.locator("dialog[open] #dialog-title").innerText()) ===
          "Better Hitbox",
        w + " real dialog opens",
      );
      await page.locator("#next").click();
      check(
        (await page.locator("#zoom").innerText()).includes("2 /"),
        w + " gallery next",
      );
      await page.locator("#zoom").click();
      check(
        (await page.locator(".viewing").count()) === 1,
        w + " expanded gallery",
      );
      if (live) {
        await page.waitForFunction(
          () => document.getElementById("gallery-photo").naturalWidth > 0,
        );
        console.log(
          "Live gallery:",
          await page
            .locator("#gallery-photo")
            .evaluate((e) => [e.naturalWidth, e.naturalHeight]),
        );
      }
      if (w === 390) {
        const touch = await ctx.newCDPSession(page),
          box = await page.locator("#dialog-art").boundingBox();
        const y = box.y + box.height * 0.55,
          x = box.x + box.width * 0.75;
        for (const [type, points] of [
          ["touchStart", [{ x, y }]],
          ["touchMove", [{ x: x - 75, y }]],
          ["touchMove", [{ x: x - 125, y }]],
          ["touchEnd", []],
        ]) {
          await touch.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: points,
          });
        }
        await touch.detach();
        check(
          (await page.locator("#zoom").innerText()).includes("3 /"),
          "touch swipe moves one image",
        );
      }
      await page.keyboard.press("Escape");
      check(
        (await page.locator("dialog[open]").count()) === 1,
        w + " Escape exits expanded image before closing dialog",
      );
      await page.locator("#share").click();
      check(
        (await page.evaluate(() => navigator.clipboard.readText())).endsWith(
          "/mods/better-hitbox/",
        ),
        w + " canonical share link",
      );
      await page.keyboard.press("Escape");
      await page.waitForURL((u) => !u.searchParams.has("mod"));
      await page.waitForFunction(() => !document.querySelector("dialog").open);
      await page
        .locator(".work__btn")
        .filter({ hasText: "Saturation Enhanced" })
        .click();
      check(
        await page.locator("#gallery-nav").isHidden(),
        w + " no unrelated screenshots for missing gallery",
      );
      await page.goBack();
      check(
        !(await page.locator("dialog").evaluate((e) => e.open)),
        w + " browser back closes dialog",
      );
      await page.goForward();
      await page.locator("dialog[open]").waitFor();
      await page.locator("#dialog-close").click();
      await page.waitForURL((u) => !u.searchParams.has("mod"));
      await page.locator("#copy-mail").click();
      check(
        (await page.evaluate(() => navigator.clipboard.readText())) ===
          (await page
            .locator(".contact__mail")
            .evaluate((a) => a.href.slice(7))),
        w + " email copy",
      );
      for (const slot of await page.locator(".slots button").all())
        await slot.click();
      check(
        (await page.locator("#toast").innerText()).includes("Full inventory") &&
          (await page.locator(".slots .collected").count()) === 7,
        w + " skill inspection and collection achievement",
      );
      const clip = page.locator("#launch");
      await clip.scrollIntoViewIfNeeded();
      await clip.evaluate((v) => {
        v.muted = true;
        return v.play();
      });
      await page.locator("h2").first().focus();
      await page.mouse.move(0, 0);
      await page.waitForTimeout(1700);
      check(
        (await page.locator(".about__figure.cinematic").count()) === 1,
        w + " cinematic controls hide while playing",
      );
      await clip.dispatchEvent("pointermove");
      check(
        (await page.locator(".about__figure.cinematic").count()) === 0,
        w + " cinematic controls return on interaction",
      );
      await clip.evaluate((v) => v.pause());
      await page.goto(site.origin + "/mods/fullbright-plus/", {
        waitUntil: "domcontentloaded",
      });
      await page.locator("dialog[open]").waitFor();
      check(
        (await page.locator("#dialog-title").innerText()) === "Full Bright +",
        w + " direct share route",
      );
      await page.locator("#dialog-close").click();
      await page.waitForURL((u) => !u.searchParams.has("mod"));
      check(
        !requests.some((url) => url.includes("/assets/activity.svg")),
        w + " no GitHub activity chart requests",
      );
      await page.locator("#work").scrollIntoViewIfNeeded();
      await page
        .getByRole("heading", { name: "Mod library" })
        .scrollIntoViewIfNeeded();
      await page.waitForFunction(
        () => document.querySelectorAll("#achievement-entries li").length >= 1,
      );
      await page.locator("#achievement-log summary").click();
      check(
        await page.locator("#achievement-log").evaluate((e) => e.open),
        w + " real achievement log opens",
      );
      const entries = await page
        .locator("#achievement-entries li")
        .allTextContents();
      check(
        entries.length === new Set(entries).size &&
          entries.some((s) => s.includes("Library explorer")),
        w + " genuine distinct achievement records",
      );
      check(
        await page
          .locator("#achievement-log")
          .evaluate((e) => e.scrollWidth <= e.clientWidth),
        w + " achievement log viewport fit",
      );
      if (w === 1360 || w === 390) {
        await page.locator("#avatar").scrollIntoViewIfNeeded();
        await page.locator("#avatar").click();
        await page.waitForFunction(
          () =>
            document.querySelector("#toast").classList.contains("visible") &&
            document.querySelector("#toast-title").textContent ===
              "Secret handshake!",
        );
        await page.screenshot({
          path:
            out + "/achievement-toast-" + w + (live ? "-live" : "") + ".png",
        });
        await page.locator("#achievement-log summary").scrollIntoViewIfNeeded();
        await page.screenshot({
          path: out + "/achievement-log-" + w + (live ? "-live" : "") + ".png",
        });
      }
    } finally {
      await ctx.close();
    }
  }
  assert.deepEqual(errors, []);
  console.log("All portfolio checks passed.");
} finally {
  await b.close();
  site.close();
}
