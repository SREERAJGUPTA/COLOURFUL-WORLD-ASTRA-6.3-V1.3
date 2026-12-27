import fs from 'node:fs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { lessons } from '../src/lessons.ts'
const base = process.env.LUMINA_URL || 'http://127.0.0.1:4173/'
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
p.setDefaultTimeout(7500)
const errors = [],
  report = { films: {}, controlChecks: {}, audio: [], errors }
const dir = 'docs/v2/'
fs.mkdirSync(dir, { recursive: true })
p.on('pageerror', (e) => errors.push(e.message))
p.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url())
  if (r.url().includes('.wav')) report.audio.push(r.url())
})
const act = (name) => p.click('[data-act=' + name + ']'),
  ink = (k) => p.click('[data-do=' + k + ']'),
  wait = () => p.waitForTimeout(180)
const save = () => fs.writeFileSync('docs/v2.json', JSON.stringify(report, null, 2))
const shot = async (name) => {
  await wait()
  await p.screenshot({ path: dir + name + '.jpg', quality: 90 })
}
const change = async (key, x) => {
  await p
    .locator('dialog[open] [data-key="' + key + '"]:not([type=number])')
    .first()
    .evaluate((el, x) => {
      el.value = x
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, String(x))
}
const input = async (key, x) => {
  await p
    .locator('#controls [data-key="' + key + '"]:not([type=number])')
    .first()
    .evaluate((el, x) => {
      el.value = x
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, String(x))
  await wait()
}
const visit = async (id) => {
  await p.goto(base + '#' + id)
  await p.waitForFunction(
    (id) => document.title.startsWith(id) && document.querySelector('canvas').dataset.version,
    id,
  )
  await wait()
}
const feedback = () => p.innerText('#feedback>div:first-child')
try {
  for (const id in lessons) {
    await visit(id)
    const before = await feedback()
    await act('slides')
    await p.waitForFunction(() => document.querySelector('#viewer .ink')?.width === 2560)
    await ink('go1')
    await p.waitForFunction(() => document.querySelector('#viewer .media img')?.naturalWidth === 2560)
    if (id === 'B2') {
      await ink('actual')
      await ink('laser')
      await ink('pen')
      await p.mouse.move(500, 350)
      await p.mouse.down()
      await p.mouse.move(620, 400, { steps: 10 })
      await p.mouse.up()
      await ink('undo')
      await ink('clear')
      await ink('quiet')
      await ink('exit')
      await ink('fit')
      await ink('full')
      await p.waitForFunction(() => !!document.fullscreenElement)
      await ink('full')
    }
    if (await p.locator('[data-do][aria-label="Class slide"]').count()) {
      await ink('go2')
      await p.waitForFunction(() => document.querySelector('#viewer .media img')?.naturalWidth > 0)
      await shot(id + '-source')
    }
    if (id === 'C5') {
      await ink('go3')
      await p.waitForFunction(() =>
        document.querySelector('#viewer output')?.textContent.includes('/ 520'),
      )
      await ink('forward')
      await p.waitForFunction(() => document.querySelector('#viewer output').textContent === '2 / 520')
      await ink('restart')
      await p.waitForTimeout(440)
      await ink('play')
      report.gif = await p.innerText('#viewer output')
      await shot('gif')
    }
    await p.click('#viewer [aria-label="Film"]')
    await p.waitForFunction(() => document.querySelector('video')?.readyState >= 2)
    await ink('play')
    await p.waitForFunction(() => document.querySelector('video').currentTime > 0.13)
    await ink('play')
    await ink('forward')
    await p.selectOption('#viewer select', '0.5')
    await p.locator('#viewer [aria-label=Seek]').evaluate((el) => {
      el.value = 85
      el.dispatchEvent(new Event('input'))
    })
    await p.waitForFunction(() => {
      let v = document.querySelector('video')
      return !v.seeking && v.currentTime > 3.5
    })
    report.films[id] = await p
      .locator('video')
      .evaluate((v) => [v.duration, v.videoWidth, v.videoHeight, v.playbackRate])
    assert.deepEqual(report.films[id], [6, 1280, 640, 0.5])
    await shot(id + '-film')
    await ink('restart')
    await ink('close')
    await wait()
    assert.equal(await feedback(), before)
    console.log('slides', id)
    save()
  }
  await visit('B4')
  for (const t of [0, 10, 20, 30, 40, 50]) {
    await input('sun', t)
    await shot('sun-' + t)
    report.controlChecks['sun' + t] = await feedback()
  }
  assert.match(report.controlChecks.sun50, /No bow/)
  await act('rainOptions')
  await change('airborne', 1)
  await p.keyboard.press('Escape')
  await shot('aerial')
  await act('restart')
  await act('rainOptions')
  await change('construction', 1)
  await p.keyboard.press('Escape')
  await shot('construction')
  await act('drop')
  for (let j = 0; j < 6; j++) {
    await input('rays', j)
    await shot('paths-' + j)
  }
  await input('rays', 2)
  const data = await feedback()
  await act('rainOptions')
  await change('boost', 7)
  await p.keyboard.press('Escape')
  await shot('teaching')
  assert.equal(await feedback(), data)
  await visit('B5')
  await act('drop')
  await act('rainOptions')
  await change('paired', 1)
  await p.keyboard.press('Escape')
  await shot('paired')
  await visit('B2')
  for (const pos of [1, 2, 3]) {
    await act('orient')
    await change('orientation', pos)
    if (pos === 3) {
      await change('rotation', 18)
      await change('tilt', 20)
      await change('magnify', 1)
    }
    await p.keyboard.press('Escape')
    await shot('orientation-' + pos)
  }
  await visit('B6')
  await act('forest')
  await shot('forest')
  await visit('C1')
  await act('next')
  await act('flip')
  await wait()
  assert.equal(await p.inputValue('#f-clock'), '147')
  await visit('C3')
  await act('terrain')
  await shot('desert')
  await visit('C4')
  await act('invert')
  await act('ghost')
  await shot('inversion')
  await visit('C6')
  await act('more')
  await change('disc', 1)
  await p.keyboard.press('Escape')
  await shot('disc')
  await visit('C7')
  await act('red')
  await shot('red')
  assert.equal(report.audio.length, 0)
  await act('sound')
  await act('mute')
  await p.waitForTimeout(800)
  assert.ok(report.audio.length >= 2)
  await act('silent')
  await p.keyboard.press('Escape')
  await p.reload()
  await wait()
  assert.equal(await p.getAttribute('header [data-act=sound]', 'title'), 'Sound · muted')
  for (let [width, height] of [
    [1920, 1080],
    [1024, 768],
    [390, 844],
    [844, 390],
    [320, 568],
  ]) {
    await p.setViewportSize({ width, height })
    await visit('B5')
    await act('restart')
    await act('slides')
    await shot('viewer-' + width)
    await p.click('[aria-label="Film"]')
    await shot('player-' + width)
    await ink('close')
  }
  assert.deepEqual(errors, [])
  report.ok = true
} finally {
  save()
  await b.close()
}
