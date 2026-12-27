import fs from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { lessons } from "../src/lessons.ts";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const base = process.env.LUMINA_URL || "http://127.0.0.1:4173/";
const bench = process.argv.includes("--bench");
const dir = "docs/v3/mobile/";
fs.mkdirSync(dir, { recursive: true });
const report = {
  layouts: [],
  errors: [],
  gestures: [],
  engine: b.version(),
  device: "Playwright touch emulation",
};
const save = () =>
  fs.writeFileSync(
    bench ? "docs/v3/touch-bench.json" : "docs/v3/touch.json",
    JSON.stringify(report, null, 2),
  );
const p = await b.newPage({
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 1.5,
  reducedMotion: "reduce",
});
p.setDefaultTimeout(6500);
p.on("pageerror", (e) => report.errors.push(e.message));
p.on("response", (res) => {
  if (res.status() >= 400) report.errors.push(res.url());
});
p.on("console", (m) => {
  if (m.type() === "error") report.errors.push(m.text().slice(0, 150));
});
const click = (k) => p.tap("[data-act=" + k + "]");
const tick = async () =>
  p.evaluate(
    () =>
      new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(() => r(true))),
      ),
  );
const session = await p.context().newCDPSession(p);
const stroke = async (from, to, count = 1) => {
  const send = (type, a) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: a.map(([x, y], id) => ({ x, y, id })),
    });
  const points = (t) =>
    Array.from({ length: count }, (_, k) => [
      from[0] +
        (k ? -1 : 1) * (count === 2 ? 26 : 0) +
        (k ? -1 : 1) * (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t,
    ]);
  await send("touchStart", points(0));
  for (let i = 1; i <= 6; i++) await send("touchMove", points(i / 6));
  await send("touchEnd", []);
  await tick();
};
const shot = (name) =>
  p.screenshot({ path: dir + name + ".jpg", quality: 84, scale: "css" });
try {
  for (const [width, height] of [
    [360, 800],
    [390, 844],
    [412, 915],
    [768, 1024],
    [844, 390],
    [1440, 900],
    [1920, 1080],
  ]) {
    await p.setViewportSize({ width, height });
    await p.goto(base + "#B1");
    await p.waitForSelector("#area canvas[data-version]");
    for (const id in lessons) {
      if (bench && !["B1", "B2", "B3"].includes(id)) continue;
      await p.tap("#choose");
      await p.tap('.rooms [href="#' + id + '"]');
      await p.waitForFunction((id) => document.title.startsWith(id), id);
      await click("restart");
      await p.waitForFunction(() => document.querySelector("#retry").hidden);
      await tick();
      const before = await p.innerText("#result");
      const slider = p.locator("#controls .field input[type=range]").first();
      if (await slider.isVisible()) {
        await slider.scrollIntoViewIfNeeded();
        const r = await slider.boundingBox(),
          v = await slider.inputValue();
        await stroke(
          [r.x + r.width * 0.5, r.y + r.height * 0.5],
          [r.x + r.width * (id === "C3" ? 0.2 : 0.73), r.y + r.height * 0.5],
        );
        if (v === (await slider.inputValue()))
          report.errors.push([width, id, "slider"]);
      }
      await p.evaluate(() => scrollTo(0, 0));
      for (const m of [0, 1, 2]) {
        if (m) await click("view" + m);
        await tick();
        const result = await p.evaluate(() => {
          const rects = [
            ...document.querySelectorAll(
              "header button,#bar button,#stage button,#actions button,.bottom button",
            ),
          ]
            .map((b) => [
              b.dataset.act || b.id || b.innerText,
              b.getBoundingClientRect(),
            ])
            .filter(([, r]) => r.width && r.height);
          const covered = rects
            .filter(([, r], i) =>
              rects.some(
                ([, q], j) =>
                  j !== i &&
                  Math.min(r.right, q.right) - Math.max(r.left, q.left) > 3 &&
                  Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 3,
              ),
            )
            .map(([k]) => k);
          const tiny = rects
            .filter(([, r]) => r.height < 38 || r.width < 36)
            .map(([k]) => k);
          return {
            overflow: document.documentElement.scrollWidth - innerWidth,
            covered,
            tiny,
            version: document.querySelector("canvas").dataset.version,
          };
        });
        report.layouts.push({ width, height, id, m, ...result });
        if (result.overflow > 0 || result.covered.length || result.tiny.length)
          report.errors.push([width, id, m, result]);
        if (
          (m < 2 && width === 360) ||
          (m === 0 && [390, 412, 768, 844].includes(width))
        )
          await shot(id + "-" + width + "-" + m);
      }
      await click("view0");
      await tick();
      if (width === 390 || id === "B5") {
        const feedback = await p.innerText("#feedback");
        await click("slides");
        await p.waitForFunction(
          () =>
            document.querySelector("#viewer .media img")?.naturalWidth === 2560,
        );
        const r = await p.locator("#viewer .port").boundingBox(),
          x = r.x + r.width * 0.5,
          y = r.y + r.height * 0.5;
        await stroke([x + 62, y], [x - 62, y]);
        await p.waitForFunction(
          () => document.querySelector("[data-do=go1]").ariaPressed === "true",
        );
        await p.waitForFunction(
          () =>
            document.querySelector("#viewer .media img")?.naturalWidth === 2560,
        );
        const start = await p.locator("#viewer .plane").boundingBox();
        await stroke([x, y], [x + 45, y], 2);
        const zoom = await p.locator("#viewer .plane").boundingBox();
        report.gestures.push({
          id,
          width,
          swipe: true,
          scale: zoom.width / start.width,
        });
        if (zoom.width < start.width * 1.2)
          report.errors.push([id, width, "pinch"]);
        await p.tap("[data-do=fit]");
        if (id === "B5") await shot("atlas-" + width);
        await p.tap("[data-do=close]");
        await p.waitForSelector("#viewer", { state: "detached" });
        await tick();
        if ((await p.innerText("#feedback")) !== feedback)
          report.errors.push([width, id, "return"]);
      }
      if (!before) report.errors.push([width, id, "empty"]);
      save();
    }
    console.log(width, report.layouts.length, report.errors.length);
  }
} finally {
  save();
  await b.close();
}
assert.deepEqual(report.errors, []);
