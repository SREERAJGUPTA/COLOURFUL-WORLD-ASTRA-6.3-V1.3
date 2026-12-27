import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import sharp from "sharp";
import { lessons } from "../src/lessons.ts";

const ids = Object.keys(lessons);
const report = (name) =>
  JSON.parse(fs.readFileSync("docs/" + name + ".json", "utf8"));
const meta = report("integrity"),
  browser = report("browser"),
  controls = report("cold");
const classes = report("classroom"),
  details = report("v3/features"),
  atlas = report("v2");
const motion = report("v3/recordings"),
  films = report("v3/films"),
  plates = report("v3/images");
const mobile = report("v3/touch"),
  bench = report("v3/touch-bench"),
  zoom = report("zoom");
const science = report("v3/science"),
  navigation = report("endurance");
for (const d of [
  browser,
  controls,
  classes,
  details,
  atlas,
  films,
  mobile,
  bench,
  zoom,
  navigation,
])
  assert.deepEqual(d.errors, []);
assert.deepEqual(browser.reflow, []);
assert.deepEqual(controls.issues, []);
assert.deepEqual(details.fallbackLogs, []);
assert.equal(meta.unchangedOriginals, 25);
assert.equal(meta.bytes, fs.statSync("Lumina-Atelier.zip").size);
assert.ok(meta.served);
assert.equal(browser.root, meta.extracted);
assert.ok(meta.files.includes(classes.entry.slice(2)));
assert.ok(details.ok && atlas.ok && navigation.intro);
assert.equal(details.discoveries.length, 4);
assert.equal(new Set(details.tiers).size, 5);
assert.equal(mobile.layouts.length, 273);
assert.equal(mobile.gestures.length, 19);
assert.equal(bench.layouts.length, 63);
assert.equal(zoom.checks.length, 39);
assert.equal(films.comparisonPairs, 52);
assert.equal(films.portable, 78);
assert.equal(films.details, 13);
assert.equal(Object.keys(plates).length, 8);
assert.equal(
  Object.values(controls.controls).reduce((a, b) => a + b, 0),
  science.controls,
);
assert.ok(science.maxVertexError < 1e-12);
for (const d of Object.values(plates)) {
  const original = await sharp(d.source).metadata();
  const production = await sharp(d.derivative).metadata();
  assert.deepEqual(
    [original.width, original.height],
    [production.width, production.height],
  );
  assert.equal(fs.statSync(d.derivative).size, d.size);
  assert.ok(meta.files.includes(path.basename(d.derivative)));
}
const result = {
  entry: classes.entry,
  releaseBytes: meta.bytes,
  releaseHash: meta.sha256,
  originals: meta.unchangedOriginals,
  generatedImages: Object.keys(plates).length,
  quizzes: Object.keys(classes.cases).length,
  controls: science.controls,
  touchLayouts: mobile.layouts.length,
  additionalBenchLayouts: bench.layouts.length,
  gestures: mobile.gestures.length,
  zoomChecks: zoom.checks.length,
  comparisonPairs: films.comparisonPairs,
  offlineViewerChecks: films.portable,
  packagedFilmFrames: 0,
  recordings: {},
  meanScreenshotDifference: {},
  localDocuments: [],
};
for (const id of ids) {
  assert.ok(browser.cases[id].ok && classes.cases[id]);
  assert.ok(details.fallback[id].changed);
  assert.equal(details.styles[id].length, 5);
  assert.equal(motion[id].result[0], 5);
  assert.ok(motion[id].distinct > 1);
  assert.equal(films.clips[id].seen, 144);
  assert.ok(fs.statSync("docs/v3/" + id + ".webm").size > 10000);
  result.packagedFilmFrames += films.clips[id].seen;
  result.recordings[id] = motion[id].distinct;
}
// Guard against changes in glass alignment or shader errors after mesh reuse.
// This is a regression comparison against a fixed camera, not a realism score.
for (const file of fs.readdirSync("docs/v3/before-cache")) {
  const [old, fresh] = await Promise.all(
    ["docs/v3/before-cache/", "docs/screens/"].map(async (dir) =>
      sharp(dir + file)
        .raw()
        .toBuffer(),
    ),
  );
  assert.equal(old.length, fresh.length);
  let sum = 0;
  for (let i = 0; i < old.length; i++) sum += Math.abs(old[i] - fresh[i]);
  result.meanScreenshotDifference[file] = +(sum / old.length).toFixed(7);
  assert.ok(
    sum / old.length < 5,
    "Review " + file + " for a possible geometry regression",
  );
}
for (const file of [
  "README.md",
  "RELEASE.md",
  "SCIENTIFIC_REFERENCES.md",
  "ACCEPTANCE_MATRIX.md",
  "ASSET_MANIFEST.md",
  "PERFORMANCE_REPORT.md",
  "RESUME.md",
  "DESIGN_DECISIONS.md",
  "docs/imagen.md",
]) {
  const body = fs.readFileSync(file, "utf8");
  for (const match of body.matchAll(/\]\(([^)]+)\)/g)) {
    const link = match[1].split("#")[0];
    if (!link || link.includes("://") || link === "docs/v3/evidence.json") continue;
    assert.ok(
      fs.existsSync(path.resolve(path.dirname(file), link)),
      file + " → " + link,
    );
  }
  result.localDocuments.push(file);
}
console.log(result);
fs.writeFileSync(
  "docs/v3/evidence.json",
  JSON.stringify(result, null, 2) + "\n",
);
