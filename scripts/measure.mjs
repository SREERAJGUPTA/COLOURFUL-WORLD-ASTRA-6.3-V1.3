import { chromium } from "playwright";
import os from "node:os";
import fs from "node:fs";
import { preview } from "vite";
const compositor = true;
const ids = process.argv.filter((n) => /^[BC][1-7]$/.test(n));
const quick = process.argv.includes("--quick");
const high = process.argv.includes("--high");
const repeat = process.argv.includes("--repeat");
const report = repeat
  ? high
    ? "docs/v3/high-repeat.json"
    : quick ? "docs/v3/auto-repeat.json" : "docs/v3/auto-drag.json"
  : high
    ? quick
      ? "docs/v3/high-quick.json"
      : "docs/v3/high.json"
    : quick
      ? "docs/v3/auto-quick.json"
      : "docs/sustained.json";
const server = await preview({ preview: { host: "127.0.0.1", port: 4197 } });
const b = await chromium.launch({
  channel: "chrome",
  args: high
    ? [
        "--force-high-performance-gpu",
        "--force_high_performance_gpu",
        "--use-angle=d3d11",
      ]
    : ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
if (high)
  await p.addInitScript(() =>
    localStorage.setItem("lumina.1", JSON.stringify({ quality: 4 })),
  );
const data = {
  cpu: os.cpus()[0].model,
  logical: os.cpus().length,
  system: os.version(),
  browser: b.version(),
  viewport: [1366, 768],
  mode: "headless Chrome, adaptive 980px WebGL while moving, native overlay, callback timing only",
  runs: [],
  entry: fs
    .readFileSync("dist/index.html", "utf8")
    .match(/assets\/index-[\w-]+\.js/)?.[0],
  refresh: "Headless, nominal 60 Hz cadence. Physical display refresh unknown.",
};
p.on("pageerror", (error) => {
  throw error;
});
const session = await p.context().newCDPSession(p);
let stamps = [];
if (compositor) {
  data.quality =
    (high
      ? "High, D3D11 requested on discrete adapter. "
      : "Automatic quality. ") +
    "Full-resolution overlay. " +
    (quick
      ? "B4 shows the coast."
      : "B4 switches into the drop view at intervals of at least 625 ms.");
  data.mode =
    "Headless Chrome. Display::DrawAndSwap submission starts from viz tracing and simultaneous requestAnimationFrame timing. Includes any idle periods. No physical display measurement.";
  session.on("Tracing.dataCollected", ({ value }) => {
    for (const event of value)
      if (event.name === "Display::DrawAndSwap" && event.ph === "X")
        stamps.push(event.ts);
  });
}
async function submissionStats() {
  const ready = new Promise((resolve) =>
    session.once("Tracing.tracingComplete", resolve),
  );
  await session.send("Tracing.end");
  const event = await ready;
  if (event.dataLossOccurred) throw Error("Compositor trace overflow");
  stamps.sort((a, b) => a - b);
  if (stamps.length < 2) throw Error("Missing Display::DrawAndSwap trace");
  const seconds = quick ? 10 : 30;
  if (stamps.at(-1) - stamps[0] < (seconds + 2) * 1e6)
    throw Error("Incomplete compositor trace");
  // Use the first draw as time origin. Include quiet periods in the denominator.
  const start = stamps[0] + 2500000;
  const active = stamps.filter((t) => t >= start && t < start + seconds * 1e6);
  const gaps = active
    .slice(1)
    .map((t, i) => (t - active[i]) / 1000)
    .sort((a, b) => a - b);
  const percentile = (q) => +gaps[Math.floor(q * gaps.length)].toFixed(2);
  // 120 consecutive gaps, matching the in-app average window.
  const rolling = active
    .slice(120)
    .map((t, i) => 120e6 / (t - active[i]))
    .sort((x, y) => x - y);
  return {
    roll120: {
      min: +rolling[0].toFixed(2),
      p5: +rolling[Math.floor(0.05 * rolling.length)].toFixed(2),
      atLeast58Pct: +(
        (100 * rolling.filter((x) => x >= 58).length) /
        rolling.length
      ).toFixed(1),
    },
    seconds,
    draws: active.length,
    drawFPS: +(active.length / seconds).toFixed(2),
    medianMs: percentile(0.5),
    p95Ms: percentile(0.95),
    p99Ms: percentile(0.99),
    stalls50: gaps.filter((t) => t > 50).length,
  };
}
for (const name of ids.length
  ? ids
  : [
      "B1",
      "B2",
      "B3",
      "B4",
      "B5",
      "B6",
      "C1",
      "C2",
      "C3",
      "C4",
      "C5",
      "C6",
      "C7",
    ]) {
  await p.goto(server.resolvedUrls.local[0] + "#" + name);
  await p.waitForSelector("canvas[data-version]");
  await p.waitForTimeout(600);
  await p.click("[data-act=restart]");
  if (high) {
    await p.click("[data-act=settings]");
    if ((await p.locator("[data-mix=quality]").inputValue()) !== "4")
      throw Error("Missing High preset");
    await p.keyboard.press("Escape");
  }
  if (name === "B5" || name === "B1") await p.click("[data-act=view1]");
  if (name === "C1")
    await p.evaluate(() => {
      let el = document.querySelector("#f-clock");
      el.value = "0";
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  if (name === "C2")
    await p.evaluate(() => {
      let el = document.querySelector("#f-clock");
      el.value = "-40";
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  if (["C1", "C2", "C7"].includes(name)) await p.click("[data-act=pause]");
  await p.waitForTimeout(850);
  const drag = ["B2", "B3", "C3"].includes(name);
  data.renderer = await p.evaluate(() => {
    const c = document.createElement("canvas").getContext("webgl2");
    return c?.getParameter(
      c.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
    );
  });
  if (await p.locator("#retry").isVisible()) throw Error("No graphics");
  for (let trial = 1; trial <= 1; trial++) {
    if (drag) {
      const bounds = await p.locator("canvas").boundingBox();
      await p.mouse.move(bounds.x + 300, bounds.y + 120);
      await p.mouse.down();
    }
    if (compositor) {
      stamps = [];
      await session.send("Tracing.start", {
        traceConfig: {
          includedCategories: ["viz", "benchmark"],
          traceBufferSizeInKb: 131072,
        },
      });
    }
    const sample = await p.evaluate(
      async ({ name, quick, compositor }) => {
        const canvas = document.querySelector("canvas"),
          r = canvas.getBoundingClientRect();
        let durations = [],
          previous,
          start,
          clock = 0,
          count = 0,
          version = canvas.dataset.version;
        function move(type, x) {
          canvas.dispatchEvent(
            new PointerEvent(type, {
              pointerId: 1,
              isPrimary: true,
              bubbles: true,
              clientX: x,
              clientY: r.y + 120,
            }),
          );
        }
        return await new Promise((resolve) => {
          const tick = (t) => {
            start ??= t;
            let elapsed = t - start;
            if (elapsed >= 2500) {
              durations.push(t - previous);
              if (version !== canvas.dataset.version) count++;
            }
            previous = t;
            version = canvas.dataset.version;
            if (name === "B4" && !quick) {
              if (t > clock) {
                document.querySelector("[data-act=view1]").click();
                clock = t + (compositor ? 625 : 740);
              }
            } else if (["B2", "B3", "C3"].includes(name))
              move(
                "pointermove",
                r.x +
                  300 +
                  (name === "C3" ? 110 : 38) * Math.sin(elapsed / 620),
              );
            if (elapsed < (quick ? 12500 : 32500)) {
              requestAnimationFrame(tick);
              return;
            }
            durations.sort((a, b) => a - b);
            const q = (k) =>
              +durations[Math.floor(k * durations.length)].toFixed(2);
            resolve({
              callbackFPS: +(
                (durations.length * 1000) /
                durations.reduce((a, b) => a + b)
              ).toFixed(2),
              updatedFrames: count,
              median: q(0.5),
              p95: q(0.95),
              p99: q(0.99),
              stalls50: durations.filter((x) => x > 50).length,
            });
          };
          requestAnimationFrame(tick);
        });
      },
      { name, quick, compositor },
    );
    if (drag) await p.mouse.up();
    if (compositor) sample.submissions = await submissionStats();
    data.runs.push({ name, trial, ...sample });
    console.log(name, trial, sample);
    fs.writeFileSync(report, JSON.stringify(data, null, 2));
  }
}
await b.close();
server.httpServer.close();
