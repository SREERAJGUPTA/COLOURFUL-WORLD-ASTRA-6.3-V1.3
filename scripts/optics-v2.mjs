import { initial, lessons } from '../src/lessons.ts'
import {
  index,
  glassIndex,
  trace,
  apparatus,
  bow,
  drop,
  rad,
  dot,
  sub,
  cross,
  unit,
  benchAngle,
} from '../src/light.ts'
import { contributingDrop } from '../src/rain.ts'
import { chamber } from '../src/air.ts'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const report = {
  angularError: 0,
  powerError: 0,
  prisms: 0,
  dropPaths: 0,
  snellError: 0,
  stationary: [],
  chamber: [],
  controls: 0,
}
for (const id in lessons) {
  const s = initial(id)
  for (const [key, name, lo, hi] of lessons[id].controls) {
    assert.ok(s[key] >= lo && s[key] <= hi, id + ' ' + name)
    report.controls++
  }
}
// Independent trig forms of Fresnel coefficients, unpolarised input.
for (let w = 400; w <= 700; w += 5)
  for (let order of [1, 2]) {
    const n = index(w, 2),
      a = bow(n, order)
    for (const impact of [0.01, 0.18, 0.5, 0.77, 0.96, 0.998, a.impact]) {
      const r = drop(n, order, impact)
      const i = Math.asin(impact),
        t = Math.asin(impact / n)
      const rs = (Math.sin(i - t) / Math.sin(i + t)) ** 2,
        rp = (Math.tan(i - t) / Math.tan(i + t)) ** 2
      const expected = ((1 - rs) ** 2 * rs ** order + (1 - rp) ** 2 * rp ** order) / 2
      report.powerError = Math.max(report.powerError, Math.abs(expected - r.power))
      const deviation = order * Math.PI + 2 * i - 2 * (order + 1) * t
      report.angularError = Math.max(report.angularError, Math.abs(r.d[0] - Math.cos(deviation)))
      for (const p of r.points.slice(1, -1)) assert.ok(Math.abs(Math.hypot(...p) - 1) < 1e-12)
      assert.equal(r.points.length, order + 4)
      report.dropPaths++
    }
    if ([410, 550, 660].includes(w)) {
      const r = drop(n, order, a.impact)
      report.stationary.push({ w, order, radius: a.radius / rad, power: r.power })
    }
    for (const sun of [0, 10, 20, 30, 40, 50]) {
      const s = { ...initial('B5'), order, wave: w, sun }
      const d = contributingDrop(s, a.radius)
      assert.ok(Math.abs(d.alt / rad - (a.radius / rad - sun)) < 1e-10)
      for (let j = -180; j <= 180; j += 15) {
        const ray = contributingDrop({ ...s, airborne: 1 }, a.radius, j)
        assert.ok(ray.visible && ray.z >= 1000 && ray.z <= 3000)
        const projection = ray.forward * Math.cos(sun * rad) - ray.up * Math.sin(sun * rad)
        assert.ok(Math.abs(projection - Math.cos(a.radius)) < 1e-9)
      }
    }
  }
assert.ok(report.angularError < 1e-11 && report.powerError < 1e-11)
for (let rotation = -180; rotation <= 180; rotation += 5)
  for (const apex of [35, 60, 72])
    for (const shift of [-40, 0, 40])
      for (const flip of [0, 1]) {
        const s = { ...initial('B3'), rotation, orientation: 3, apex, flip, shift }
        const b = apparatus(s, true)
        assert.equal(benchAngle(s), rotation)
        assert.ok(b.first.every((q) => q.every(Number.isFinite)))
        // Find a separating axis. Distinct glass bodies may never intersect.
        const separated = b.first.some((a, i) => {
          const edge = sub(b.first[(i + 1) % 3], a)
          return b.second.every((x) => cross(edge, sub(x, a)) < -1e-8)
        })
        assert.ok(separated)
        const n = glassIndex(550, 0),
          r = trace(b, n)
        for (let j = 0; j < r.hits.length; j++) {
          const hit = r.hits[j]
          const before = unit(sub(r.points[j + 1], r.points[j]))
          const st = Math.abs(cross(before, hit.n)),
            et = Math.abs(cross(hit.d, hit.n))
          const err = hit.tir
            ? Math.abs(st - et)
            : Math.min(Math.abs(st - n * et), Math.abs(n * st - et))
          report.snellError = Math.max(report.snellError, err)
          assert.ok(Math.abs(dot(hit.d, hit.d) - 1) < 1e-10)
        }
        report.prisms++
      }
assert.ok(report.snellError < 1e-9)
for (let medium = 0; medium < 6; medium++) {
  const s = { ...initial('B6'), medium }
  const a = chamber(s)
  assert.ok(Math.abs(a.T - Math.exp(-a.tau)) < 1e-14)
  for (const angle of [5, 42, 90, 175])
    for (const path of [5, 20, 25])
      for (const particle of [0, 1]) {
        const base = chamber({ ...s, angle, path, particle })
        assert.ok(base.side >= 0 && base.side + base.T <= 1 + 1e-12)
        const half = chamber({ ...s, angle, path, particle, intensity: 50 })
        assert.equal(half.T, 0.5 * base.T)
        assert.equal(half.side, 0.5 * base.side)
      }
  report.chamber.push(a)
}
assert.ok(report.chamber[1].T < report.chamber[0].T && report.chamber[1].side < report.chamber[3].side)
writeFileSync('docs/optics-v2.json', JSON.stringify(report, null, 2))
console.log(report)
