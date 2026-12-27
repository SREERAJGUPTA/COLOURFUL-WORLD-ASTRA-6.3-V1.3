import { initial, lessons } from "../src/lessons.ts";
import {
  solveBench,
  detector,
  sampleBench,
  prismPose,
  rad,
  sub,
  cross,
  dot,
  unit,
  bow,
  drop,
  index,
  waves,
} from "../src/light.ts";
import { sky, solar, series, fan, airPath, chamber } from "../src/air.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const report = {
  maxVertexError: 0,
  bench: {},
  rays: 0,
  snell: 0,
  stationary: [],
  controls: 0,
};
for (const id in lessons)
  for (const [key, name, lo, hi] of lessons[id].controls) {
    const v = initial(id)[key];
    assert.ok(v >= lo && v <= hi, id + " " + key);
    report.controls++;
  }
for (const id of ["B1", "B2", "B3"]) {
  const base = initial(id),
    pair = id === "B3";
  const a = solveBench({ ...base, orientation: 1 }, pair),
    b = solveBench({ ...base, orientation: 2 }, pair);
  assert.ok(
    a.b.first[1][1] < a.b.first[0][1] && b.b.first[1][1] > b.b.first[0][1],
  );
  assert.ok(Math.abs(a.probe.angle + b.probe.angle) < 1e-10);
  assert.ok(Math.abs(a.probe.pos + b.probe.pos) < 1e-10);
  if (!pair) assert.ok(a.probe.angle > 0);
  report.bench[id] = [a.probe.angle / rad, b.probe.angle / rad];
  for (const orientation of [1, 2])
    for (const inc of [0, 23, 36, 48, 50, 56, 70, 83])
      for (const apex of [39, 60, 70]) {
        const r = solveBench({ ...base, orientation, inc, apex }, pair);
        for (const triangle of pair ? [r.b.first, r.b.second] : [r.b.first]) {
          const { x, y, heading, flip, half, rise } = prismPose(triangle);
          const vertices = [
            [-half, 0],
            [0, rise],
            [half, 0],
          ];
          for (const [j, [u, v]] of vertices.entries()) {
            const i = x + u * Math.cos(heading) - v * flip * Math.sin(heading);
            const k = y + u * Math.sin(heading) + v * flip * Math.cos(heading);
            report.maxVertexError = Math.max(
              report.maxVertexError,
              Math.hypot(i - triangle[j][0], -k - triangle[j][1]),
            );
          }
        }
        for (const t of r.spectrum) {
          const k = t.central;
          let inside = false;
          for (let j = 0; j < k.hits.length; j++) {
            const hit = k.hits[j],
              u = unit(sub(k.points[j + 1], k.points[j]));
            assert.ok(dot(u, hit.n) < 1e-10);
            const angle = Math.acos(Math.min(1, -dot(u, hit.n)));
            assert.ok(
              Math.abs(Math.cos(angle) - Math.cos(hit.i)) < 1e-10,
              "unstable incidence " + [angle, hit.i],
            );
            const m = index(t.w, base.glass),
              x = Math.abs(cross(u, hit.n)),
              y = Math.abs(cross(hit.d, hit.n));
            if (hit.tir) {
              assert.ok(inside && m * x >= 1 - 1e-10);
              assert.ok(Math.abs(x - y) < 1e-10);
            } else {
              report.snell = Math.max(
                report.snell,
                Math.abs(inside ? x * m - y : x - y * m),
              );
              inside = !inside;
            }
            report.rays++;
          }
        }
      }
}
assert.ok(report.snell < 1e-9);
assert.ok(report.maxVertexError < 1e-12);
// Verify that cached samples follow every model input and that no camera change
// invalidates a spectrum. Compare against the uncached model on each change.
for (const id of ["B1", "B2", "B3"]) {
  const state = initial(id),
    pair = id === "B3";
  const baseline = sampleBench(state, pair);
  assert.equal(
    baseline,
    sampleBench({ ...state, zoom: 2, motion: 4, camera: 3 }, pair),
  );
  for (const [k, , low, high] of lessons[id].controls) {
    const changed = { ...state, [k]: state[k] === low ? high : low };
    const fresh = solveBench(changed, pair);
    const cached = sampleBench(changed, pair);
    assert.deepEqual(cached.rays.probe, fresh.probe);
    assert.deepEqual(cached.strip, detector(fresh, changed));
    assert.deepEqual(cached.rays.patches, fresh.patches);
  }
}
const corner = (inc) =>
  solveBench({ ...initial("B1"), orientation: 1, inc }, false).probe;
assert.equal(corner(59).hits[0].face, 0);
assert.equal(corner(60).status, "Edge contact");
assert.equal(corner(60).count, 0);
assert.equal(corner(66).hits[0].face, 2);
assert.ok(Math.abs(corner(66).hits[0].i / rad - 54) < 1e-8);
const aligned = solveBench({ ...initial("B3"), twist: 0, gap: 1 }, true);
assert.ok(aligned.overlap && aligned.spread < 0.01);
assert.ok(
  !solveBench({ ...initial("B3"), twist: 0, gap: 1, block: 1 }, true).overlap,
);
for (const w of waves) {
  const pair = [1, 2].map((j) => {
    const n = index(w, 2),
      a = bow(n, j),
      r = drop(n, j, a.impact);
    assert.equal(r.points.length - 4, j);
    assert.ok(Math.abs(a.radius - Math.acos(-r.d[0])) < 1e-10);
    return { radius: a.radius / rad, power: r.power };
  });
  assert.ok(pair[0].power > pair[1].power);
  if ([400, 550, 700].includes(w)) report.stationary.push({ w, pair });
}
for (const j of [1, 2]) {
  const a = report.stationary[0].pair[j - 1].radius,
    b = report.stationary[2].pair[j - 1].radius;
  assert.ok(j === 1 ? a < b : a > b);
}
const shift = solar(initial("C1"), false).shift;
assert.ok(Math.abs(shift - 136) < 0.1);
report.horizonSeconds = shift;
const powers = Array.from(
  { length: 891 },
  (_, i) => sky({ ...initial("C7"), sun: -14 + i * 0.1 }).power,
);
const changes = powers
  .slice(1)
  .map((p, i) =>
    Math.max(...p.map((x, k) => Math.abs(x.direct - powers[i][k].direct))),
  );
report.maxTransmissionChangePerTenthDegree = Math.max(...changes);
assert.ok(report.maxTransmissionChangePerTenthDegree < 0.025);
const air = initial("C3");
assert.ok(airPath(air, false, -0.005, true).turn);
assert.ok(airPath({ ...air, heat: 0 }, false, -0.005, true).ground);
assert.deepEqual(
  airPath({ ...air, gust: 0 }, false, -0.005, true),
  airPath({ ...air, gust: 100 }, false, -0.005, true),
);
report.flicker = {};
for (const size of [0, 10, 36, 60]) {
  const s = { ...initial("C6"), size };
  report.flicker[size] = series(s, 6, size).sd;
  assert.equal(series({ ...s, vacuum: 1 }, 6, size).sd, 0);
  assert.equal(
    series({ ...s, correlation: 1 }, 6, size).sd,
    series(s, 6, 0).sd,
  );
}
assert.ok(report.flicker[0] > report.flicker[36]);
const a = initial("B6");
assert.ok(chamber(a).side > chamber({ ...a, concentration: 0 }).side);
for (const quality of [1, 2, 3, 4]) {
  assert.deepEqual(
    solveBench({ ...initial("B2"), quality }, false).probe,
    solveBench(initial("B2"), false).probe,
  );
  assert.deepEqual(sky({ ...initial("C7"), quality }), sky(initial("C7")));
}
fs.writeFileSync("docs/v3/science.json", JSON.stringify(report, null, 2));
console.log(report);
