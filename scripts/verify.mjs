import fs from 'node:fs'
import http from 'node:http'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { initial, lessons } from '../src/lessons.ts'
import sharp from 'sharp'
const root = fs.readFileSync('tmp/archive.txt', 'utf8')
const files = fs.readdirSync(root, { recursive: true }).map((x) => x.replaceAll('\\', '/'))
const server = http.createServer((req, res) => {
  const name = req.url.startsWith('/lumina/') ? req.url.slice(8) || 'index.html' : ''
  if (!files.includes(name)) {
    res.writeHead(404)
    res.end()
    return
  }
  const mime = {
    webm:'video/webm', wav:'audio/wav', svg:'image/svg+xml', gif:'image/gif', css: 'text/css',
    js: 'text/javascript',
    woff2: 'font/woff2',
    webp: 'image/webp',
    html: 'text/html',
  }
  res.setHeader('Content-Type', mime[name.split('.').at(-1)] || 'text/plain')
  res.end(fs.readFileSync(root + '/' + name))
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const url = 'http://127.0.0.1:' + server.address().port + '/lumina/'
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const dir = 'docs/screens/'
fs.mkdirSync(dir, { recursive: true })
const report = { root, browser: b.version(), errors: [], cases: {}, reflow: [], checks: {} }
const save = () => fs.writeFileSync('docs/browser.json', JSON.stringify(report, null, 2))
const p = await b.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
p.setDefaultTimeout(5000)
p.on('pageerror', (e) => report.errors.push([p.url(), e.stack || e.message].join(' ')))
p.on('response', (r) => {
  if (r.status() >= 400) report.errors.push(r.url())
})
p.on('console', (m) => {
  if (m.type() === 'error' && !m.text().includes('ERR_FAILED'))
    report.errors.push(m.text().slice(0, 150))
})
const act = (k) =>
  p
    .locator('[data-act="' + k + '"]')
    .first()
    .click()
const read = async () => [await p.innerText('#result'), await p.innerText('#detail')].join(' · ')
const stable = async () => {
  await p.waitForSelector('canvas[data-version]')
  await p.waitForFunction(() => document.querySelector('#retry').hidden)
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(75)
}
const shot = async (name) => {
  await stable()
  await p.screenshot({ path: dir + name + '.jpg', quality: 92 })
}
const actions = {
  B1: 'normal',
  B2: 'mode',
  B3: 'align',
  B4: 'sun',
  B5: 'mask',
  B6: 'clear',
  C1: 'contact',
  C2: 'contact',
  C3: 'straight',
  C4: 'invert',
  C5: 'strength',
  C6: 'size',
  C7: 'dusk',
}
const expect = {
  B1: '0.0°',
  B2: 'One wavelength',
  B3: 'Directions aligned',
  B4: 'No bow',
  B5: 'No bow',
  B6: '0.2%',
  C1: '−50',
  C2: '−50',
  C3: 'meets the road',
  C4: '3 paths',
  C5: 'Steady',
  C6: 'Similar',
  C7: '39.0',
}
const result = report.checks
try {
  for (const id of Object.keys(lessons)) {
    await p.goto(url + '#' + id)
    await p.reload()
    await shot(id)
    if (id === 'C2') {
      // At the equator the centre at t=48 s has altitude +6 arcminutes after lift.
      result.solarProjection = await p.evaluate(() => {
        const canvas = document.querySelector('canvas'),
          { width: w, height: h } = canvas,
          ctx = canvas.getContext('2d')
        const col = ctx.getImageData(Math.floor(w / 2), 0, 1, h).data
        let y = 0
        for (let j = Math.floor(0.35 * h); j < 0.584 * h; j++)
          if (col[4 * j] === 255 && col[4 * j + 1] === 244 && col[4 * j + 2] === 193) {
            y = j
            break
          }
        return { observed: y, expected: h * (0.584 - (0.27 * 22) / 60) }
      })
    }
    if (id === 'B1') {
      await p.selectOption('#f-glass', '2')
      await stable()
      result.ideal = (await read()).includes('1.50000')
      await act('restart')
      await stable()
    }
    if (id === 'B5') {
      const box = await p.locator('canvas').boundingBox()
      const k = Math.min((box.height * 0.7) / 54, box.width / 116)
      await p.mouse.click(box.x + box.width / 2, box.y + box.height * 0.754 - k * (41.83 - 14))
      await stable()
      result.pickDrop = (await p.locator('[data-act=view1]').getAttribute('aria-pressed')) === 'true'
      await act('drop')
      await stable()
      result.primaryReturn = (await read()).includes('Primary')
      await p.selectOption('#f-mask', '3')
      await act('drop')
      await stable()
      result.maskPreserved = (await read()).includes('model drop only')
      await act('restart')
      await stable()
      await act('more')
      await p.press('#f-aim', 'Home')
      await p.keyboard.press('Escape')
      await stable()
      result.endOfBow = (await read()).includes('Below horizon')
      await act('drop')
      await stable()
      result.hiddenDrop = (await read()).includes('Below horizon')
      await act('restart')
      await stable()
    }
    const before = await read(),
      a = actions[id]
    if (a === 'mode' || a === 'mask') await p.selectOption('#f-' + a, a === 'mode' ? '1' : '3')
    else if (['sun', 'strength', 'size'].includes(a))
      await p.press('#f-' + a, a === 'sun' ? 'End' : 'Home')
    else await act(a)
    await stable()
    const after = await read()
    const expected = expect[id].replace('−', '-')
    const ok = after.includes(expected)
    await shot(id + '-change')
    await act('restart')
    await stable()
    const recovery = (await read()) === before
    await act('view1')
    await shot(id + '-trace')
    await act('step')
    await act('view2')
    await shot(id + '-compare')
    await act('notes')
    if (lessons[id].slide) {
      await p.locator('details summary').last().click()
      await p.locator('details img').evaluate((im) => im.decode())
    }
    await p.keyboard.press('Escape')
    if (id === 'B3') {
      await act('view0')
      await act('align')
      await stable()
      await act('more')
      await p.selectOption('#f-block', '1')
      await p.keyboard.press('Escape')
      await stable()
      result.block = (await read()).includes('missing')
      await act('restart')
    }
    if (id === 'B6') {
      await act('view0')
      await act('more')
      await p.selectOption('#f-remove', '1')
      await p.keyboard.press('Escape')
      await stable()
      result.removed = (await read()).includes('removed')
      await act('restart')
    }
    const entry = (report.cases[id] = {
      before,
      action: a,
      expected,
      after,
      recovery,
      ok: ok && recovery,
    })
    console.log(id, entry.ok, entry.ok ? '' : after)
    save()
  }
  await p.goto(url + '#B2')
  await p.reload()
  await stable()
  await p.press('#f-inc', 'ArrowRight')
  const saved = await p.inputValue('#f-inc')
  await p.press('[data-act=view1]', 'Enter')
  await p.press('[data-act=reset]', 'Enter')
  await stable()
  result.viewInvariant = saved === (await p.inputValue('#f-inc'))
  await p.press('[data-act=restart]', 'Enter')
  await stable()
  result.fonts = await p.evaluate(() => [...document.fonts].map((x) => [x.family, x.status]))
  await p.evaluate(() => (document.querySelector('#heading').style.visibility = 'hidden'))
  await shot('opening-no-heading')
  await p.evaluate(() => (document.querySelector('#heading').style.visibility = ''))
  let box = await p.locator('#handle').boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + 18
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + 45, y, { steps: 8 })
  await p.dispatchEvent('#handle', 'pointercancel', { pointerId: 1 })
  const moved = await p.inputValue('#f-inc')
  await p.mouse.move(x - 30, y)
  await p.mouse.up()
  result.dragCancel = moved !== '56' && moved === (await p.inputValue('#f-inc'))
  await p.press('#f-inc', 'ArrowRight')
  result.keyboard = +(await p.inputValue('#f-inc')) === +moved + 0.5
  await act('restart')
  await p.fill('[data-key=wave][type=number]', '660')
  await p.keyboard.press('Tab')
  await act('follow')
  await p.waitForURL('**/#B4')
  await stable()
  result.carry = (await p.inputValue('#f-wave')) === '660'
  await p.goBack()
  await stable()
  result.back = (await p.inputValue('#f-wave')) === '660'
  await p.click('#choose')
  await p.keyboard.press('Escape')
  result.focus = await p.evaluate(() => document.activeElement.id === 'choose')
  await act('full')
  await p.waitForTimeout(150)
  result.fullscreen = await p.evaluate(() => !!document.fullscreenElement)
  if (result.fullscreen) await p.evaluate(() => document.exitFullscreen())
  await act('restart')
  await stable()
  const v = await p.getAttribute('canvas', 'data-version')
  await p.waitForTimeout(480)
  result.idle = v === (await p.getAttribute('canvas', 'data-version'))
  result.memoryBefore = await p.evaluate(() => performance.memory?.usedJSHeapSize)
  for (let j = 0; j < 26; j++) {
    await p.evaluate((id) => (location.hash = id), Object.keys(lessons)[j % 13])
    await p.waitForTimeout(65)
  }
  result.memoryAfter = await p.evaluate(() => performance.memory?.usedJSHeapSize)
  for (let [w, h] of [
    [390, 844],
    [320, 740],
    [844, 390],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
    [683, 384],
  ]) {
    await p.setViewportSize({ width: w, height: h })
    for (let id of Object.keys(lessons)) {
      await p.goto(url + '#' + id)
      await act('restart')
      await stable()
      const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      if (overflow > 0) report.reflow.push({ w, id, overflow })
      if (w === 390 || w === 1440 || id === 'B2') await shot(id + '-' + w)
      if (id === 'B5' && [320, 390, 844, 1440].includes(w)) {
        await act('view1')
        await shot(id + '-trace-' + w)
        await act('restart')
      }
    }
    console.log('width', w, report.reflow.length)
    save()
  }
  await p.setViewportSize({ width: 1366, height: 768 })
  await p.route('**/shower.webp', (r) => r.abort())
  await p.goto(url + '#B4')
  await p.reload()
  await p.waitForSelector('#retry')
  result.failure = await read()
  await p.unroute('**/shower.webp')
  await p.click('#retry')
  await stable()
  result.retry = true
  await p.goto(url + '#B2')
  await stable()
  // Start a fresh page with a test-only listener for the WebGL canvas.
  await p.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...opts) {
      const x = orig.call(this, type, ...opts)
      if (type === 'webgl2' && x) window.gl = x
      return x
    }
  })
  await p.reload()
  await stable()
  const beforeLoss = await read()
  await p.evaluate(() => {
    window.loss = window.gl.getExtension('WEBGL_lose_context')
    window.loss.loseContext()
  })
  await p.waitForSelector('#fallback')
  await p.waitForTimeout(280)
  await p.evaluate(() => window.loss.restoreContext())
  await p.waitForSelector('#fallback',{state:'hidden'})
  await stable()
  result.contextRestored = beforeLoss === (await read())
  await p.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...opts) {
      if (type === 'webgl2') return null
      return orig.call(this, type, ...opts)
    }
  })
  const prevError = report.errors.length
  await p.reload()
  await p.waitForSelector('#fallback')
  result.fallback = (await read()).includes('Violet')
  result.expectedFallbackLog = report.errors.splice(prevError)
  await act('view1')
  await stable()
  result.reduced = await p.isHidden('#skip')
  await p.setViewportSize({ width: 683, height: 384 })
  await p.waitForTimeout(200)
  result.zoomEquivalentCSSOverflow = await p.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  )
  console.log(report.checks, report.errors)
} finally {
  save()
  await b.close()
  server.close()
}
assert.ok(
  !report.errors.length && !report.reflow.length && Object.values(report.cases).every((t) => t.ok),
)
assert.ok(Math.abs(result.solarProjection.observed - result.solarProjection.expected) < 1.5)
for (const test of [
  'pickDrop',
  'primaryReturn',
  'maskPreserved',
  'endOfBow',
  'hiddenDrop',
  'viewInvariant',
  'block',
  'removed',
  'contextRestored',
  'fallback',
  'ideal',
  'reduced',
  'retry',
  'dragCancel',
  'keyboard',
  'focus',
  'back',
  'carry',
  'idle',
  'fullscreen',
])
  assert.ok(result[test], test)
