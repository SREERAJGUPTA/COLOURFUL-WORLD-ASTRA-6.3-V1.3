import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'
import { lessons } from '../src/lessons.ts'

// Let Chrome allocate and remove its own temporary profile. Never use a user's profile.
const browser = await chromium.launchPersistentContext('', {
  channel: 'chrome',
  headless: true,
  viewport: null,
  reducedMotion: 'reduce',
  args: ['--window-size=1384,864', '--force-device-scale-factor=1'],
})
const p = browser.pages()[0]
const session = await browser.newCDPSession(p)
const dir = 'docs/zoom/'
fs.mkdirSync(dir, { recursive: true })
const record = { browser: browser.browser()?.version(), errors: [], checks: [] }
const measure = () =>
  p.evaluate(() => ({
    dpr: devicePixelRatio,
    width: innerWidth,
    height: innerHeight,
    pinch: visualViewport.scale,
  }))
p.on('pageerror', (error) => record.errors.push(error.message))
p.setDefaultTimeout(6000)
try {
  await p.goto('chrome://settings/appearance')
  record.normal = await measure()
  await p.selectOption('select#zoomLevel', '2')
  await p.waitForTimeout(500)
  record.setting = await p.locator('select#zoomLevel option:checked').innerText()
  const url = 'http://127.0.0.1:4173/'
  await p.goto(url + '#B1')
  await p.waitForSelector('canvas[data-version]')
  record.zoom = await measure()
  record.setting = record.setting.trim()
  assert.equal(record.setting, '200%')
  assert.equal(record.zoom.dpr, record.normal.dpr * 2)
  assert.equal(record.zoom.pinch, 1)
  assert.ok(Math.abs(record.normal.width / 2 - record.zoom.width) <= 1)
  for (const id of Object.keys(lessons)) {
    await p.goto(url + '#' + id)
    await p.waitForFunction((id) => document.querySelector('#choose b')?.textContent === id, id)
    await p.evaluate(() => document.fonts.ready)
    for (let view = 0; view < 3; view++) {
      await p.locator('[data-act=view' + view + ']').click()
      await p.waitForFunction(() => document.querySelector('#retry').hidden)
      await p.waitForTimeout(100)
      const check = await p.evaluate(() => {
        const controls = document.querySelector('#controls')
        const stage = document.querySelector('#area').getBoundingClientRect()
        const first = controls.querySelector('input[type=range],select')?.getBoundingClientRect()
        const overflow = [...document.querySelectorAll('#bar button, #controls .field,header button')]
          .filter((x) => x.clientWidth && x.scrollWidth > x.clientWidth + 2)
          .map((x) => x.innerText)
        return {
          horizontalScroll: document.documentElement.scrollWidth - innerWidth,
          stageBottom: stage.bottom,
          firstControlBottom: first?.bottom,
          overflow,
        }
      })
      record.checks.push({ id, view, ...check })
      const image = await session.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 90,
        fromSurface: true,
        captureBeyondViewport: false,
      })
      fs.writeFileSync(dir + id + '-' + view + '.jpg', Buffer.from(image.data, 'base64'))
    }
  }
} finally {
  fs.writeFileSync('docs/zoom.json', JSON.stringify(record, null, 2))
  await browser.close()
}
const failures = record.checks.filter(
  (x) =>
    x.horizontalScroll ||
    x.overflow.length ||
    x.firstControlBottom > record.zoom.height ||
    x.stageBottom > record.zoom.height,
)
console.log(record.normal, record.setting, record.zoom, record.checks.length, record.errors, failures)
assert.equal(failures.length + record.errors.length, 0)
assert.equal(record.checks.length, 39)
for (const wing of ['B', 'C']) {
  const cells = []
  for (const { id, view } of record.checks.filter((x) => x.id[0] === wing)) {
    const im = sharp(dir + id + '-' + view + '.jpg')
    const { width, height } = await im.metadata()
    assert.equal(width, record.normal.width)
    assert.equal(height, record.normal.height)
    cells.push({
      input: await im.resize(400, 225).toBuffer(),
      left: view * 404,
      top: (Number(id[1]) - 1) * 229,
    })
  }
  await sharp({
    create: { width: 1212, height: (229 * cells.length) / 3, channels: 3, background: '#aaa' },
  })
    .composite(cells)
    .jpeg({ quality: 94 })
    .toFile(dir + wing + '.jpg')
}
