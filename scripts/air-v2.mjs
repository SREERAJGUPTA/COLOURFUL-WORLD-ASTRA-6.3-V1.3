import { createServer, preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { initial } from '../src/lessons.ts'
import { airPath, fan, profile, solar, flux, series, discOffsets, sky } from '../src/air.ts'
import { patches } from '../src/skymodel.ts'
import { dayFraction, scrubDay, advanceDay } from '../src/atmosphereControls.ts'
const includes = (option) => process.argv.includes('--' + option)
const close = (observed, reference, tolerance = 1e-9) =>
  assert.ok(Math.abs(observed - reference) <= tolerance, [observed, reference, tolerance].join(' / '))
const results = {}
for (const set of [false, true]) {
  const s = initial(set ? 'C2' : 'C1')
  for (const gradient of [20, 34, 46]) {
    const a = solar({ ...s, gradient, clock: (set ? 1 : -1) * gradient * 4 }, set)
    close(a.shift, gradient * 4)
    close(a.apparent * 60, -16)
    close(a.altitude * 60, -16 - gradient)
    assert.ok(a.visible)
  }
  for (const lat of [-65, -36, -5, 0, 40, 65]) {
    for (const dec of [-23, 0, 23]) {
      const b = solar({ ...s, dec, lat }, set)
      if (isFinite(b.shift)) {
        const value = solar({ ...s, lat, dec, clock: (set ? 1 : -1) * b.shift }, set)
        close(value.apparent * 60, -16)
      }
    }
  }
}
results.solarSeconds = solar(initial('C1'), false).shift
const road = initial('C3'),
  water = initial('C4')
const g = profile(road, false, 0.25)
close(g.g, (profile(road, false, 0.25001).n - profile(road, false, 0.24999).n) / 0.00002, 1e-10)
const heated = airPath(road, false, -0.005)
const cold = airPath({ ...road, heat: 0 }, false, -0.005)
assert.ok(heated.turn && !heated.ground && !cold.turn && cold.ground)
assert.ok(profile({ ...road, ambient: 10 }, false, 0).n > profile(road, false, 0).n)
close(heated.m, airPath(road, false, -0.005, false, 0.25).m, 1e-5)
close(airPath({ ...road, advance: 500 }, false, -0.005).x, 600)
results.road = { temperature: g.temp, index: g.n, gradient: g.g, exitSlope: heated.m }
results.inversion = [0, 1, 2].map((profile) => {
  const s = { ...water, profile }
  const roots = fan(s, true).roots,
    refined = fan(s, true, 0.5).roots
  assert.equal(roots.length, profile === 2 ? 3 : 1)
  const slopes = roots.map((root, i) => {
    close(root, refined[i], 1e-5)
    close(airPath(s, true, root).z, 12, 0.002)
    return Math.sign(airPath(s, true, root + 1e-6).z - airPath(s, true, root - 1e-6).z)
  })
  assert.deepEqual(slopes, profile === 2 ? [1, -1, 1] : [1])
  return { profile, roots, slopes }
})
close(
  fan({ ...water, profile: 2, jump: 0 }, true).roots[0],
  Math.atan((12 - water.eye - (water.km * 1000) ** 2 / 12742000) / (water.km * 1000)),
  1e-8,
)
let worst = 0
for (const eye of [3, 6, 10])
  for (const km of [6, 10, 12])
    for (const inversionDepth of [0.5, 1.7, 5])
      for (const jump of [6, 12, 18]) {
        const s = { ...water, profile: 2, eye, km, inversionDepth, jump }
        const a = fan(s, true).roots,
          b = fan(s, true, 0.5).roots
        assert.equal(a.length, b.length)
        a.forEach((angle, i) => {
          worst = Math.max(worst, Math.abs(angle - b[i]))
        })
      }
assert.ok(worst < 5e-6)
results.stress = { profiles: 81, maxDifferenceMrad: worst * 1000 }
for (const { inner, outer, da } of patches) close((da / 2) * (outer ** 2 - inner ** 2), Math.PI / 64)
let maxDiscDifference = 0
const star = initial('C6')
for (let seed = 1; seed <= 20; seed++)
  for (const size of [0, 2, 12, 36, 48, 60]) {
    const s = { ...star, seed, size, elevation: seed * 4, aperture: 1 + (seed % 9) }
    const t = seed * 0.25
    const mean = discOffsets.reduce((a, offset) => a + flux(t, s, size, offset), 0) / 64
    const signal = flux(t, s, size)
    close(mean, signal, 1e-12)
    maxDiscDifference = Math.max(maxDiscDifference, Math.abs(mean - signal))
    close(signal, series(s, t, size).y[120])
    assert.equal(flux(t, { ...s, vacuum: 1 }, size), 1)
    close(flux(t, { ...s, correlation: 1 }, size), flux(t, s, 0))
    if (size === 36) assert.ok(series(s, t, 0).sd > series(s, t, size).sd)
  }
results.twinkle = { maxDiscDifference, point: series(star, 6, 0).sd, extended: series(star, 6, 36).sd }
const noon = sky({ air: 1, sun: 75 })
close(noon.power[10].rayleigh / noon.power[50].rayleigh, (650 / 450) ** 4)
const dusk = sky({ air: 1, sun: 0 })
assert.ok(dusk.power[10].direct < dusk.power[50].direct)
const air = initial('C7')
for (const sun of [-14, -5, 0, 2, 45, 75]) {
  assert.ok(sky({ ...air, sun, air: 0 }).power.every((x) => x.direct === 1 && !x.scattered))
  for (const p of sky({ ...air, sun, air: 2 }).power)
    assert.ok(p.direct >= 0 && p.direct <= 1 && p.scattered >= 0)
}
// Independent quadrature of the single-scatter source through the shell.
const p = dusk.power[10]
const steps = 10000
const integral = Array.from({ length: steps }, (_, i) => {
  const h = (i + 0.5) / steps
  return (Math.exp(-p.rayleigh * (dusk.mass * (1 - h) + 1.4 * h)) * 1.4 * 0.75 * p.rayleigh) / steps
}).reduce((a, b) => a + b)
close(integral, p.scattered)
for (let i = 0; i <= 100; i++) {
  scrubDay(air, 0.07 + (0.86 * i) / 100)
  close(dayFraction(air), i / 100, 0.0003)
}
scrubDay(air, 0.5)
advanceDay(air, 0.1)
assert.ok(air.west === 1 && air.sun < 75)
results.sky = {
  horizonMass: dusk.mass,
  ratio: noon.power[10].rayleigh / noon.power[50].rayleigh,
  integral,
  direct450: p.direct,
  direct650: dusk.power[50].direct,
}
fs.mkdirSync('tmp', { recursive: true })
fs.writeFileSync('docs/air-models.json', JSON.stringify(results, null, 2))
console.log(results)
if (includes('models')) process.exit(0)

const cfg = { port: 4212, host: '127.0.0.1' }
const app = includes('preview')
  ? await preview({ preview: cfg })
  : await createServer({ server: { ...cfg, hmr: false }, cacheDir: 'tmp/air-vite' })
if (!includes('preview')) await app.listen()
let browser
const errors = [],
  timings = []
try {
  browser = await chromium.launch({
    channel: 'chrome',
    args: [includes('fallback') ? '--disable-webgl' : '--enable-unsafe-swiftshader'],
  })
  const mobile = includes('mobile')
  const w = mobile ? 390 : 1440,
    h = mobile ? 844 : 900
  const page = await browser.newPage({
    viewport: { width: w, height: h },
    reducedMotion: includes('motion') ? 'no-preference' : 'reduce',
  })
  page.setDefaultTimeout(10000)
  page.on('pageerror', (e) => errors.push(e.stack))
  page.on('console', (e) => {
    if (e.type() === 'error' || e.text().includes('fallback')) errors.push(e.text().slice(0, 260))
  })
  const wait = async () => {
    await page.waitForSelector('canvas[data-version]')
    await page.waitForFunction(() => document.querySelector('#retry').hidden)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(125)
  }
  const click = (key) =>
    page
      .locator('[data-act=' + key + ']')
      .first()
      .click()
  const set = async (key, value) => {
    const element = page.locator('[data-key=' + key + ']:not([type=number])').first()
    const popup = (await element.count()) === 0
    if (popup) {
      await click('more')
      if (!(await element.count())) await click('more')
    }
    await element.evaluate((el, val) => {
      el.value = val
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, String(value))
    if (popup) await page.keyboard.press('Escape')
  }
  const shot = async (suffix) => {
    await wait()
    const path = 'tmp/air-' + (mobile ? 'm-' : '') + (includes('fallback') ? 'f-' : '') + suffix + '.png'
    await (includes('full') ? page : page.locator('canvas').first()).screenshot({ path })
    console.log(suffix, await page.innerText('#result'), await page.innerText('#detail'))
  }
  for (const i of [1, 2, 3, 4, 5, 6, 7]) {
    const id = 'C' + i
    if (process.argv.some((a) => /^C[1-7]$/.test(a)) && !process.argv.includes(id)) continue
    await page.goto(app.resolvedUrls.local[0] + '#' + id)
    await page.reload()
    if (includes('motion')) {
      await wait()
      if (i === 1) await set('clock', 0)
      if ([1, 2, 7].includes(i)) await click('pause')
      if (includes('trace')) await click('view1')
      await page.waitForTimeout(750)
      const timing = await page.evaluate(
        () =>
          new Promise((done) => {
            const canvas = document.querySelector('canvas')
            const gl = document.createElement('canvas').getContext('webgl2')
            const renderer = gl?.getParameter(
              gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
            )
            let start, last, stamp
            const times = []
            function frame(now) {
              if (!start) start = now
              if (stamp !== canvas.dataset.version) {
                if (last) times.push(now - last)
                last = now
                stamp = canvas.dataset.version
              }
              if (now - start < 2500) requestAnimationFrame(frame)
              else {
                times.sort((a, b) => a - b)
                done({
                  renderer,
                  fps: +((times.length * 1000) / (now - start)).toFixed(1),
                  medianMs: +times[Math.floor(times.length * 0.5)]?.toFixed(2),
                  p95Ms: +times[Math.floor(times.length * 0.95)]?.toFixed(2),
                })
              }
            }
            requestAnimationFrame(frame)
          }),
      )
      timings.push({ id, ...timing })
      console.log(id, timing)
      continue
    }
    await shot(id)
    if (i === 2) {
      const delta = await page.evaluate(() => {
        const canvas = document.querySelector('canvas'),
          { width: w, height: h } = canvas
        const col = canvas.getContext('2d').getImageData(Math.floor(w / 2), 0, 1, h).data
        for (let y = Math.floor(0.35 * h); y < 0.584 * h; y++) {
          if (col[y * 4] === 255 && col[y * 4 + 1] === 244 && col[y * 4 + 2] === 193)
            return y - h * (0.584 - (0.27 * 22) / 60)
        }
        return Infinity
      })
      console.log('C2 rim error in px', delta)
      assert.ok(Math.abs(delta) < 2)
    }
    if (i === 4) {
      await click('invert')
      await shot(id + '-inversion')
    }
    await click('view1')
    await shot(id + '-trace')
    await click('view0')
    if (includes('short')) continue
    if (i < 3) {
      await click('contact')
      await shot(id + '-contact')
      await set('clock', i === 2 ? -172 : 172)
      await shot(id + '-visible')
    }
    if (i === 2) {
      await set('clock', 180)
      await set('moon', 1)
      await shot(id + '-moon')
    }
    if (i === 3) {
      await set('terrain', 1)
      await shot(id + '-desert')
      await set('wipe', 50)
      await shot(id + '-wipe')
      await set('advance', 850)
      await shot(id + '-near')
    }
    if (i === 6) {
      await set('disc', 1)
      await shot(id + '-disc')
    }
    if (i === 7) {
      await set('west', 1)
      for (const angle of [75, 14, 4, 0, -4, -14]) {
        await set('sun', angle)
        await shot(id + '-at' + angle)
      }
      await set('sun', 48)
      await set('air', 0)
      await shot(id + '-vacuum')
    }
  }
} finally {
  console.log({ errors })
  if (browser) await browser.close()
  await app.close()
}
if (timings.length) fs.writeFileSync('tmp/air-timings.json', JSON.stringify(timings, null, 2))
assert.deepEqual(errors, [])
