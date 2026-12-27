import fs from "node:fs";
import assert from "node:assert/strict";
const load = (k) =>
  JSON.parse(fs.readFileSync("docs/v3/" + k + ".json", "utf8"));
const sample = load("high"),
  baseline = load("sustained-rc3");
const redo = load("high-repeat"),
  automatic = load("auto-quick");
const fresh = fs.existsSync("docs/v3/auto-repeat.json")
  ? load("auto-repeat")
  : undefined;
const release = JSON.parse(
  fs.readFileSync("docs/integrity.json", "utf8"),
).files.find((x) => /^assets\/index-.*\.js$/.test(x));
const work = {
  B1: "Trace propagation",
  B2: "Incidence drag",
  B3: "Second prism drag",
  B4: "Repeated drop inspection",
  B5: "Two-reflection trace",
  B6: "Moving suspension",
  C1: "Sunrise clock",
  C2: "Sunset clock",
  C3: "Thermal contrast drag",
  C4: "Ship over moving water",
  C5: "Star and plot",
  C6: "Point and disc",
  C7: "Solar playback",
};
assert.equal(redo.entry, release);
assert.equal(sample.runs.length, 13);
assert.equal(baseline.runs.length, 13);
assert.equal(automatic.runs.length, 5);
assert.ok(
  redo.runs.some((x) => x.name === "B2") &&
    redo.runs.some((x) => x.name === "B3"),
);
if (fresh) assert.equal(fresh.entry, release);
const report = [];
const write = (...t) => report.push(...t);
const f = (x) => x.toFixed(2);
const range = (xs) => f(Math.min(...xs)) + "–" + f(Math.max(...xs));
function tab(title, key, source, scope) {
  const rows = source.runs,
    full = !!rows[0].submissions.roll120;
  const data = rows.map((r) => r.submissions);
  const slowest = rows.reduce((p, r) =>
    p.submissions.drawFPS < r.submissions.drawFPS ? p : r,
  );
  const num = data.filter((r) => r.drawFPS >= 58).length;
  write(
    "## " + title,
    "",
    scope,
    "",
    "The renderer was " +
      source.renderer +
      ". Entry file was `" +
      source.entry +
      "`. [Raw measurements](docs/v3/" +
      key +
      ".json).",
    "",
    "The " +
      data[0].seconds +
      "-second averages span " +
      range(data.map((r) => r.drawFPS)) +
      " compositor submissions per second. " +
      num +
      " of " +
      rows.length +
      " runs averaged at least 58. The lowest average was " +
      slowest.name +
      ".",
    "",
    "| Experiment | Activity | Draw FPS | rAF FPS | p50 ms | p95 ms | p99 ms | Gaps over 50 ms |" +
      (full
        ? " 120-frame minimum FPS | 120-frame p5 FPS | Windows ≥58 FPS |"
        : ""),
    "|---|---|---:|---:|---:|---:|---:|---:|" + (full ? "---:|---:|---:|" : ""),
  );
  for (const row of rows) {
    const { name, callbackFPS, submissions: s } = row;
    const r = s.roll120;
    assert.ok(s.draws > 0 && s.medianMs <= s.p95Ms && s.p95Ms <= s.p99Ms);
    write(
      "| " +
        [
          name,
          name === "B4" && s.seconds === 10 ? "Storm coast" : work[name],
          f(s.drawFPS),
          f(callbackFPS),
          f(s.medianMs),
          f(s.p95Ms),
          f(s.p99Ms),
          s.stalls50,
          ...(r ? [f(r.min), f(r.p5), r.atLeast58Pct.toFixed(1) + "%"] : []),
        ].join(" | ") +
        " |",
    );
  }
  write("");
}
write(
  "# Lumina Atelier 3.0 · motion measurements",
  "",
  "## Test conditions",
  "",
  sample.system +
    " · " +
    sample.cpu +
    " · " +
    sample.logical +
    " logical processors · headless Chrome " +
    sample.browser +
    " · " +
    sample.viewport.join(" × ") +
    " CSS pixels · device scale 1. Windows reported a 60 Hz display on the Intel adapter. The discrete adapter was selected explicitly in a separate Chrome process and checked through ANGLE. No system graphics setting was changed.",
  "",
  "Chrome tracing counted Display::DrawAndSwap starts over fixed windows following 2.5 seconds of warm-up. Draw FPS divides the submission count by elapsed seconds, including quiet periods. The percentiles are gaps between submissions. The rolling calculation divides 120 by the seconds occupied by 120 successive gaps and advances one gap at a time. The p5 column is the fifth percentile of these rolling rates. Small readings over 60 can result from the sampling boundary and actual timing cadence.",
  "",
  "rAF measures the browser callback clock separately. The classroom FPS panel times recent render callbacks and reports idle when drawing stops. Its memory value is used JS heap when Chrome exposes it. GPU memory, panel scanout and input-to-photon delay were not measured. The 24 fps films are independent of this test.",
  "",
  "The target is approximately 60 FPS with rolling averages of at least 58. A 30-second mean above 58 can coexist with slower two-second windows. Read the last three columns before evaluating that target. These are single-machine trials. Browser scheduling, thermals, other processes, display resolution and power policy can change the result. Physical mobile performance remains unverified.",
  "",
);
tab(
  "High · after reusing geometry",
  "high-repeat",
  redo,
  "Retest on the packaged build. The ray solver is unchanged. Rigid transforms reuse bevelled glass and the two edge meshes, camera and light rig. A three-entry cache shares spectra across repeated optical inputs. A view change keeps the original detector samples.",
);
if (fs.existsSync("docs/v3/auto-drag.json")) {
  const drag = load("auto-drag");
  assert.equal(drag.entry,release);
  assert.equal(drag.runs.length,2);
  tab("Automatic · sustained prism drags", "auto-drag", drag, "The packaged build ran on the default Intel adapter for the same duration and input pattern as the High retest. Shorter samples are retained below.");
}
if (fresh)
  tab(
    "Automatic · packaged build",
    "auto-repeat",
    fresh,
    "Short follow-up on the default adapter. The coast exercise keeps the full weather scene in view.",
  );
tab(
  "High · complete pre-cache pass",
  "high",
  sample,
  "One sustained window per scene. This build includes the final horizon, chamber shader, audio and incidence readouts. The prism drag results prompted the renderer revision. Solar, thermal and astronomy lessons do not call the revised prism renderer.",
);
tab(
  "Automatic · complete earlier candidate",
  "sustained-rc3",
  baseline,
  "This pass preceded the new ship background, final chamber material, revised incidence readout, audio changes and geometry reuse. Rolling 120-frame statistics were added afterwards. Treat these figures as a baseline.",
);
tab(
  "Automatic · pre-cache follow-up",
  "auto-quick",
  automatic,
  "Short measurements after the chamber and ship updates, before the cache change. The B4 run observes the animated coast.",
);
write(
  "## Reproduction",
  "",
  "Use the Node and Chrome setup in [README](README.md). Close browser tests and other GPU loads first. The test runs its own Vite preview on loopback. The program records after every route so partial traces remain available. Back up existing JSON before replacing it.",
  "",
  "- `node scripts/measure.mjs --high` runs all 13 sustained windows with the High setting and discrete GPU request. Check the recorded renderer on a hybrid laptop.",
  "- `node scripts/measure.mjs --high --repeat " +
    redo.runs.map((x) => x.name).join(" ") +
    "` runs the targeted 30-second windows.",
  "- `node scripts/measure.mjs --quick B1 B2 B4 B6 C4` runs the short Automatic exercise. Use `node scripts/measure.mjs --quick --repeat B1 B2 B3 B4 B6 C4` for the final set and `node scripts/measure.mjs --repeat B2 B3` for 30-second Automatic drags.",
  "- `npm run measure` records the full Automatic set in docs/sustained.json.",
  "- `node scripts/performance-v3.mjs` writes this report from the recorded files.",
  "",
  "Graphics tiers change resolution and sampling for rendering. Numerical regression checks compare physical values independently. The Vite client includes Three.js. Its bundle size advisory concerns initial loading and is separate from the warm motion measurements.",
  "",
);
fs.writeFileSync("PERFORMANCE_REPORT.md", report.join("\n"));
console.log("Report written for", release);
