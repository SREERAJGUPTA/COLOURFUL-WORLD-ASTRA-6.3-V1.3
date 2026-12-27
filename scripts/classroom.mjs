import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { trials, conditions } from '../src/trials.ts'
import { lessons } from '../src/lessons.ts'
import sharp from 'sharp'
import { teacherCopy } from './teacher.mjs'
const images = {}
import { preview } from 'vite'
const server = await preview({ preview: { host: '127.0.0.1', port: 4192 } })
const url = server.resolvedUrls.local[0]
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const dir = 'docs/trials/'
fs.mkdirSync(dir, { recursive: true })
const report = { entry: '', errors: [], cases: {}, compact: [] }
const p = await b.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
p.on('pageerror', (e) => report.errors.push(e.message))
p.setDefaultTimeout(4500)
const act = (k) => p.locator('[data-act=' + k + ']').first()
const trial = (k) => p.locator('[data-trial=' + k + ']')
const go = async (id) => {
  await p.goto(url + '#' + id)
  await p.waitForFunction(
    (id) =>
      document.querySelector('#choose b')?.textContent === id &&
      document.querySelector('canvas[data-version]') &&
      document.querySelector('#retry').hidden,
    id,
  )
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(100)
}
const shot = async (name) => p.screenshot({ path: dir + name + '.jpg', quality: 94 })
const snap = () =>
  p.evaluate(() =>
    [...document.querySelectorAll('#controls [data-key]')].map((e) => [e.dataset.key, e.value]),
  )
try {
  await go('B2')
  report.entry = await p.locator('script[type=module]').getAttribute('src')
  const box = await p.locator('#area canvas').boundingBox()
  const pixel = (x) => p.mouse.click(box.x + box.width - 275 + x, box.y + 73)
  await pixel(4)
  assert.equal(await act('view0').getAttribute('aria-pressed'), 'true')
  await pixel(80)
  assert.equal(await act('view1').getAttribute('aria-pressed'), 'true')
  report.red = Number(await p.inputValue('#f-wave'))
  assert.ok(report.red >= 600)
  await act('restart').click()
  for (const [id, test] of Object.entries(trials)) {
    await go(id)
    const field = p.locator('#controls input[type=range]').first()
    await field.press('ArrowRight')
    const saved = await snap()
    await act('guide').press('Enter')
    const radio = p.locator('input[name=guess]')
    await radio.nth(1 - test.correct).press('Space')
    assert.ok(await radio.nth(1 - test.correct).isChecked())
    if (id === 'B2') await shot('predict')
    await trial('test').press('Enter')
    const checks = await p.locator('.trial strong').allTextContents()
    assert.deepEqual(
      checks,
      conditions(id).map((t) => t.measurement),
    )
    assert.ok(await p.locator('summary').isVisible())
    await p.locator('summary').press('Enter')
    assert.ok((await p.innerText('details')).includes(test.hint))
    await trial('reveal').press('Enter')
    assert.match(await p.innerText('.explanation'), /Look again/)
    const frames = await p
      .locator('.trial canvas')
      .evaluateAll((list) => list.map((cv) => cv.toDataURL()))
    assert.ok(frames[0] !== frames[1], id + ' frames identical')
    images[id] = frames
    await shot(id)
    if (id === 'B2')
      await p.pdf({
        format: 'A4',
        path: 'tmp/guide-check.pdf',
        printBackground: true,
        margin: { top: '12mm', bottom: '12mm', left: '10mm', right: '10mm' },
      })
    await trial('again').press('Enter')
    assert.equal(await p.locator('input[name=guess]:checked').count(), 0)
    await radio.nth(test.correct).check()
    await trial('reveal').click()
    assert.match(await p.innerText('.explanation'), /supports/)
    await p.keyboard.press('Escape')
    assert.deepEqual(await snap(), saved)
    assert.ok(await act('guide').evaluate((x) => x === document.activeElement))
    await act('guide').click()
    await trial('test').click()
    await trial('explore1').click()
    await p.waitForFunction(() => !document.querySelector('dialog').open)
    const control = p.locator('#controls [data-key=' + test.key + ']').first()
    if (await control.count()) assert.equal(Number(await control.inputValue()), test.values[1])
    else {
      await act('more').click()
      assert.equal(
        Number(
          await p
            .locator('article [data-key=' + test.key + ']')
            .first()
            .inputValue(),
        ),
        test.values[1],
      )
      await p.keyboard.press('Escape')
    }
    await act('restart').click()
    report.cases[id] = checks
    console.log(id, checks)
  }
  for (const [width, height] of [
    [320, 740],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height })
    for (const id of Object.keys(lessons)) {
      await go(id)
      await act('guide').click()
      await trial('reveal').click()
      const overflow = await p.locator('dialog').evaluate((el) => el.scrollWidth - el.clientWidth)
      report.compact.push({ id, width, overflow })
      if (id === 'B5' || id === 'C7') await shot(id + '-' + width)
      await p.keyboard.press('Escape')
    }
  }
  await teacherCopy(b, url, images)
  assert.equal(report.errors.length, 0)
  assert.ok(report.compact.every((x) => x.overflow === 0))
} finally {
  fs.writeFileSync('docs/classroom.json', JSON.stringify(report, null, 2))
  await b.close()
  server.httpServer.close()
}
const tiles = await Promise.all(
  Object.keys(trials).map(async (id, i) => ({
    input: await sharp(dir + id + '.jpg')
      .resize(500, 281)
      .toBuffer(),
    left: (i % 2) * 503,
    top: Math.floor(i / 2) * 284,
  })),
)
await sharp({ create: { width: 1006, height: 7 * 284, channels: 3, background: '#fff' } })
  .composite(tiles)
  .jpeg({ quality: 93 })
  .toFile(dir + 'overview.jpg')
