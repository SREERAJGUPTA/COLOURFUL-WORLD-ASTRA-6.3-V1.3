import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  add,
  sub,
  dir,
  dot,
  unit,
  index,
  rad,
  hit,
  bend,
  apparatus,
  trace,
  solveBench,
  detector,
  bow,
  drop,
} from '../src/light.ts'
import { cell, sky, solar, fan, airPath, series, flux } from '../src/air.ts'
import { initial, lessons } from '../src/lessons.ts'
import { trials, conditions } from '../src/trials.ts'
const evidence = {}
const approx = (x, y, t = 1e-6) => assert.ok(Math.abs(x - y) < t, x + ' vs ' + y)
const f = bend([Math.cos(Math.PI / 6), 0.5], [-1, 0], 2 / 3)
approx(f.e / rad, 19.4712, 0.001)
approx(bend([1, 0], [-1, 0], 2 / 3).e, 0)
const min = (2 * Math.asin(0.75)) / rad - 60
approx(min, 37.1808, 0.001)
const fixture = { ...initial('B1'), inc: Math.asin(0.75) / rad }
let a = trace(apparatus(fixture, false), 1.5)
approx(a.angle / rad, min)
approx(a.hits[0].e + a.hits[1].i, Math.PI / 3)
assert.throws(() => unit([0, 0]))
assert.throws(() => unit([Infinity, 1]))
assert.throws(() => index(NaN))
assert.equal(
  hit(
    [0, 0],
    [-1, 0],
    [
      [1, 1],
      [1, -1],
      [2, 0],
    ],
  ),
  undefined,
)
assert.ok(
  hit(
    [0, 0],
    [1, 0],
    [
      [1, 0],
      [2, 1],
      [2, -1],
    ],
  ).edge,
)
assert.ok(bend(dir(55 * rad), [-1, 0], 1.5).tir)
for (let q of [0, 1, 35, 60, 89.999, 90]) {
  let d = dir(q * rad),
    l = bend(d, [-1, 0], 0.7)
  approx(l.r + l.t, 1)
  approx(dot(bend(d, [-1, 0], 1).d, d), 1)
  approx(
    dot(
      bend(
        l.d.map((x) => -x),
        [1, 0],
        1 / 0.7,
      ).d,
      d,
    ),
    -1,
  )
}
const normal = solveBench({ ...initial('B1'), inc: 0, apex: 41, glass: 2, distance: 270 }, false)
approx(normal.probe.hits[0].e, 0)
assert.ok(Number.isFinite(normal.probe.pos))
evidence.B1 = { refraction: f.e / rad, min, apex: 60 }
approx(index(587.56), 1.5168, 0.00001)
approx(index(587.56, 1), 1.62004, 0.00001)
const b2 = solveBench(initial('B2'), false)
assert.ok(b2.spectrum[0].central.angle > b2.spectrum.at(-1).central.angle)
assert.equal(solveBench({ ...initial('B2'), mode: 1 }, false).spectrum.length, 1)
evidence.B2 = {
  bk7: index(587.56),
  f2: index(587.56, 1),
  red: b2.spectrum.at(-1).central.angle / rad,
  violet: b2.spectrum[0].central.angle / rad,
}
const pair = { ...initial('B3'), twist: 0, gap: 1 }
const guided = solveBench(pair, true)
assert.ok(guided.overlap)
approx(guided.spread, 0)
assert.ok(solveBench({ ...pair, twist: 13 }, true).spread > 0.1)
for (let changes of [{ twist: -15 }, { gap: 48 }, { remove: 1 }, { block: 1 }, { height: 75 }])
  assert.ok(!solveBench({ ...pair, ...changes }, true).overlap, JSON.stringify(changes))
assert.ok(solveBench({ ...pair, distance: 330 }, true).overlap)
evidence.B3 = { spread: guided.spread, patches: guided.patches }
import { contributingDrop, bowProfile } from '../src/rain.ts'
for (let order of [1, 2]) {
  const ref = bow(4 / 3, order),
    vector = drop(4 / 3, order, ref.impact)
  approx(ref.radius / rad, order === 1 ? 42.03 : 50.978, 0.02)
  approx(Math.acos(-vector.d[0]), ref.radius)
  const red = bow(index(660, 2), order).radius / rad,
    violet = bow(index(410, 2), order).radius / rad
  assert.equal(red > violet, order === 1)
  if (order === 1) {
    approx(red - 10, 32, 0.5)
    assert.ok(red < 50)
  }
  const s = initial(order === 1 ? 'B4' : 'B5')
  const point = contributingDrop(s, red * rad)
  approx(point.alt / rad, red - s.sun)
  approx(point.z, 1500 * Math.tan((red - s.sun) * rad))
  approx(point.x, 0)
  assert.ok(point.visible)
  const offAxis = contributingDrop(s, red * rad, 32)
  approx(Math.hypot(offAxis.forward, offAxis.east, offAxis.up), 1)
  approx(
    offAxis.forward * Math.cos(s.sun * rad) - offAxis.up * Math.sin(s.sun * rad),
    Math.cos(red * rad),
  )
  approx(contributingDrop({ ...s, observer: 350 }, red * rad, 32).x - offAxis.x, 350)
  assert.equal(contributingDrop({ ...s, mask: 1 }, red * rad, 32).visible, false)
  assert.equal(contributingDrop({ ...s, mask: 2 }, red * rad, 32).visible, true)
  assert.equal(contributingDrop({ ...s, mask: 3 }, red * rad).visible, false)
  assert.equal(contributingDrop({ ...s, sun: 55 }, red * rad).visible, false)
  const profile = bowProfile(order)
  assert.ok(profile.every((b) => Number.isFinite(b.strength) && b.strength >= 0))
  evidence['B' + (order + 3)] = {
    red,
    violet,
    constant: ref.radius / rad,
    power: vector.power,
    point,
    offAxis,
  }
}
assert.equal(cell(0, 0).T, 1)
assert.equal(cell(0, 0).side, 0)
assert.equal(cell(0, 5).side, 0)
approx(cell(5, 0).T, 0.36787944)
evidence.B6 = { absorption: cell(0, 5), scatter: cell(5, 0) }
for (const set of [false, true]) {
  const id = set ? 'C2' : 'C1',
    s = initial(id)
  const a = solar(s, set)
  approx(a.shift, 136)
  approx(solar({ ...s, clock: set ? 136 : -136 }, set).altitude * 60, -50)
  approx(solar({ ...s, clock: 0 }, set).altitude * 60, -16)
  assert.ok(Number.isNaN(solar({ ...s, lat: 80, dec: 23 }, set).shift))
  evidence[id] = a
}
let road = initial('C3')
const straight = airPath({ ...road, heat: 0 }, false, 0.001)
approx(straight.y, road.roadEye + 1100 * Math.tan(0.001))
let lower = airPath(road, false, -0.005),
  fine = airPath(road, false, -0.005, false, 0.5)
assert.ok(lower.turn && !lower.ground && lower.m > 0)
approx(lower.m, fine.m, 0.00001)
assert.ok(airPath({ ...road, heat: 0 }, false, -0.005).ground)
evidence.C3 = { lower, fine, straight }
const sea = initial('C4')
evidence.C4 = [0, 1, 2].map((profile) => {
  const s = { ...sea, profile },
    r = fan(s, true),
    fine = fan(s, true, 0.5)
  assert.equal(r.roots.length, profile === 2 ? 3 : 1)
  r.roots.forEach((x, i) => approx(x, fine.roots[i], 0.00001))
  const slopes = r.roots.map((a) => airPath(s, true, a + 0.000001).z - airPath(s, true, a - 0.000001).z)
  assert.ok(slopes[0] > 0)
  if (profile === 2) assert.ok(slopes[1] < 0 && slopes[2] > 0)
  return { profile, angles: r.roots, fine: fine.roots, slopes }
})
approx(evidence.C4[0].angles[0], Math.atan((12 - 6 - 8000 ** 2 / (2 * 6371000)) / 8000), 1e-8)
assert.ok(evidence.C4[1].angles[0] > evidence.C4[0].angles[0])
evidence.C5 = []
evidence.C6 = []
for (let seed = 1; seed <= 8; seed++) {
  const s = { ...initial('C6'), seed },
    point = series(s, 6, 0),
    disc = series(s, 6, 36)
  assert.ok(point.sd > disc.sd)
  assert.deepEqual(point.y, series(s, 6, 0).y)
  assert.deepEqual(series({ ...s, correlation: 1 }, 6, 0).y, series({ ...s, correlation: 1 }, 6, 38).y)
  approx(series({ ...s, strength: 0 }, 6, 36).sd, 0)
  approx(flux(180 / 30, s, 0), flux(720 / 120, s, 0))
  evidence.C5.push(point.sd)
  evidence.C6.push(disc.sd)
}
const airless = sky({ air: 0, sun: 0 }),
  dusk = sky({ air: 1, sun: 0 }),
  noon = sky({ air: 1, sun: 70 })
assert.ok(airless.power.every((x) => !x.scattered && x.direct === 1))
const ratio = Math.log(noon.power[10].direct) / Math.log(noon.power[50].direct)
approx(ratio, 4.35, 0.01)
assert.ok(isFinite(dusk.mass) && dusk.mass > noon.mass)
assert.equal(
  solar({ ...initial('C1'), air: 0 }, false).shift,
  solar({ ...initial('C1'), air: 1 }, false).shift,
)
evidence.C7 = { ratio, airMass: dusk.mass }
fs.writeFileSync('docs/models.json', JSON.stringify(evidence, null, 2))
console.log(Object.keys(evidence).join(', ') + ' model assertions passed')

assert.deepEqual(Object.keys(trials), Object.keys(lessons))
for (const [id, t] of Object.entries(trials)) {
  const [a, b] = conditions(id)
  const changed = Object.keys(a.s).filter((k) => a.s[k] !== b.s[k])
  // The selected caustic in B5 determines its own normalised impact.
  assert.deepEqual(changed, id === 'B5' ? ['order', 'impact'] : [t.key])
  assert.notEqual(a.measurement, b.measurement, id)
  assert.doesNotMatch(a.measurement + b.measurement, /NaN|Infinity|undefined/)
}
const [one, two] = conditions('B5')
assert.ok(parseFloat(one.measurement) > parseFloat(two.measurement))
for (const id of ['C1', 'C2']) {
  const [a, b] = conditions(id)
  assert.equal(solar(a.s, id === 'C2').visible, false)
  assert.equal(solar(b.s, id === 'C2').visible, true)
}
for (const mode of [0, 1, 2]) {
  const setup = { ...initial('B2'), mode }
  const r = solveBench(setup, false)
  const strip = detector(r, setup)
  assert.equal(strip.length, 240)
  assert.equal(strip[0].wave, 0)
  assert.ok(strip.some((k) => k.wave > 0))
  assert.ok(
    strip.every(
      (k) =>
        !k.wave || r.spectrum.some((t) => t.w === k.wave && t.flux && Number.isFinite(t.central.pos)),
    ),
  )
  if (mode === 1) assert.ok(strip.every((k) => !k.wave || k.wave === setup.wave))
}
const blocked = conditions('B3')[1].s
assert.ok(detector(solveBench(blocked, true), blocked).every((k) => !k.wave || k.wave >= 490))

for (const { s } of conditions('B1')) {
  const path = solveBench(s, false).probe
  assert.equal(path.status, 'Transmitted')
  assert.ok(Number.isFinite(path.pos))
  approx(path.hits[0].i, 0)
}
console.log('Guided trials and detector selections passed')
