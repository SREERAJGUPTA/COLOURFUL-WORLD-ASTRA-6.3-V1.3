import fs from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { lessons } from "../src/lessons.ts";
const root = "docs/v3/features/";
fs.mkdirSync(root, { recursive: true });
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const base = process.env.LUMINA_URL || "http://127.0.0.1:4173/";
const p = await b.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "reduce",
});
p.setDefaultTimeout(9000);
const report = {
  errors: [],
  styles: {},
  media: [],
  fallback: {},
  tiers: [],
  discoveries: [],
  fallbackLogs: [],
  readings: [],
};
let fallback = false;
p.on("pageerror", (e) => report.errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error")
    (fallback ? report.fallbackLogs : report.errors).push(
      m.text().slice(0, 110),
    );
});
p.on("response", (r) => {
  if (r.status() >= 400) report.errors.push(r.url());
  if (r.url().includes(".wav")) report.media.push(r.url());
});
const tick = async () =>
  p.evaluate(
    () =>
      new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(() => r(true))),
      ),
  );
const click = async (k) => {
  await p.click("[data-act=" + k + "]");
  await tick();
};
const visit = async (id) => {
  await p.goto(base + "#" + id);
  await p.waitForFunction(
    (id) =>
      document.title.startsWith(id) &&
      document.querySelector("canvas").dataset.version,
    id,
  );
  await click("restart");
  await p.waitForFunction(() => document.querySelector("#retry").hidden);
};
const snap = async (k) => {
  await tick();
  await p.screenshot({ path: root + k + ".jpg", quality: 90 });
};
const field = async (key, value) =>
  p
    .locator("dialog[open] [data-key=" + key + "]:not([type=number])")
    .evaluate((el, v) => {
      el.value = String(v);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }, value);
const read = () => p.innerText("#feedback>div");
const close = async () => {
  await p.keyboard.press("Escape");
  await tick();
};
const valid = async () => {
  const ok = await p.evaluate(() => {
    const cv = document.querySelector("#area canvas");
    const c = document.createElement("canvas");
    c.width = 48;
    c.height = 32;
    const ctx = c.getContext("2d");
    ctx.drawImage(cv, 0, 0, 48, 32);
    return new Set(new Uint32Array(ctx.getImageData(0, 0, 48, 32).data.buffer))
      .size;
  });
  assert.ok(ok > 12, "blank or missing frame " + ok);
  assert.ok(await p.isHidden("#retry"));
  assert.doesNotMatch(await read(), /Infinity|NaN|undefined/);
  return ok;
};
try {
  for (const id in lessons) {
    await visit(id);
    await click("why");
    assert.equal(await p.locator('article a[target="_blank"]').count(), 1);
    await close();
    await click("view1");
    const list = (report.styles[id] = []);
    for (const i of [0, 1, 2, 3, 4]) {
      await click("study");
      await click("study-" + i);
      list.push(await valid());
      if (i === 2 || (i === 1 && id === "B2")) await snap(id + "-style-" + i);
    }
    await click("restart");
    console.log("Trace styles", id, list);
  }
  await visit("B1");
  await click("more");
  await field("inc", 60);
  await tick();
  assert.match(await read(), /Edge contact.*No resolved exit/s);
  await field("inc", 66);
  await tick();
  assert.match(await read(), /CA · i 54.0°/);
  await close();
  await snap("B1-next-face");
  await visit("B2");
  await p.click(".logo");
  assert.equal(await p.innerText("#sheet-title"), "Inside the Atelier");
  await snap("signature");
  await close();
  report.discoveries.push("Signature");
  for (const k of [1, 2]) {
    await p.click('[data-position="' + k + '"]');
    await tick();
    report.readings.push(await read());
    await snap("B2-position-" + k);
  }
  assert.match(report.readings[0], /Deviation 48.6/);
  assert.match(report.readings[1], /Deviation -48.6/);
  await click("macro");
  await snap("B2-close");
  await click("restart");
  const initial = await read();
  for (const quality of [0, 1, 3, 4, 2, 0]) {
    await click("settings");
    await p.selectOption("[data-mix=quality]", String(quality));
    await close();
    assert.equal(await read(), initial);
    report.tiers.push(quality);
  }
  await visit("B3");
  await click("align");
  await click("orient");
  await field("magnify", 1);
  await close();
  assert.match(await read(), /near-white/i);
  await snap("B3-recovered");
  report.discoveries.push("Three samples");
  await visit("B4");
  await click("rainOptions");
  await field("airborne", 1);
  await close();
  await snap("B4-circle");
  assert.match(await read(), /circle|aircraft/i);
  report.discoveries.push("Airborne");
  await visit("B5");
  await click("rainOptions");
  await field("intensities", 1);
  await close();
  await snap("B5-power");
  await click("view1");
  await click("rainOptions");
  await field("paired", 1);
  await close();
  await snap("B5-pair");
  await visit("B6");
  for (let i = 1; i < 5; i++) {
    await click("camera");
    await snap("B6-camera-" + i);
  }
  for (let i = 1; i <= 3; i++) {
    await click("forest");
    await snap("B6-place-" + i);
  }
  await visit("C4");
  await click("invert");
  await click("more");
  await field("split", 50);
  await close();
  await snap("C4-wipe");
  await click("lens");
  await snap("C4-lens");
  await visit("C5");
  await click("vacuum");
  await snap("C5-airless");
  assert.match(await read(), /0.00%/);
  report.discoveries.push("Airless sky");
  await visit("C6");
  await click("scope");
  await snap("C6-scope");
  await click("fps");
  await click("pause");
  await p.waitForTimeout(1300);
  report.fps = await p.innerText("#meters");
  assert.match(report.fps, /FPS.*avg.*ms/);
  await snap("meters");
  assert.equal(report.media.length, 0);
  await click("sound");
  await click("mute");
  await p.waitForTimeout(640);
  await close();
  await click("scope");
  await p.waitForTimeout(350);
  assert.ok(report.media.some((url) => url.endsWith("detent.wav")));
  await visit("B4");
  await p.waitForTimeout(500);
  assert.ok(report.media.some((url) => url.endsWith("rain.wav")));
  await click("sound");
  await click("silent");
  await close();
  fallback = true;
  await p.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (id, ...args) {
      return id.startsWith("webgl") ? null : original.call(this, id, ...args);
    };
  });
  await p.reload();
  for (const id in lessons) {
    await visit(id);
    const a = await valid();
    await snap(id + "-cpu");
    const control = p.locator("#controls input[type=range]").first();
    const previous = await read();
    await control.press(id === "C3" ? "Home" : "End");
    await tick();
    const change = await read();
    await click("view1");
    assert.notEqual(previous, change, "control failed " + id);
    report.fallback[id] = {
      scene: a,
      trace: await valid(),
      changed: previous !== change,
    };
    await click("step");
    await valid();
  }
  assert.deepEqual(report.errors, []);
  report.ok = true;
} finally {
  fs.writeFileSync("docs/v3/features.json", JSON.stringify(report, null, 2));
  await b.close();
}
