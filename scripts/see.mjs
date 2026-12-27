import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const p = await b.newPage()
p.on('pageerror', console.error)
p.on('console', (m) => {
  if (m.type() !== 'debug') console.log(m.text().slice(0, 200))
})
for (let id of process.argv.slice(2)) {
  const [exp, w, h, act] = id.split('-')
  await p.setViewportSize({ width: +w || 1366, height: +h || 768 })
  await p.goto((process.env.LUMINA_URL || 'http://localhost:5174/') + '#' + exp)
  await p.waitForTimeout(900)
  if (act)
    await p
      .locator('[data-act=' + act + ']')
      .first()
      .click({ timeout: 3000 })
  await p.waitForTimeout(act ? 900 : 180)
  await p.screenshot({ path: 'tmp/' + id + '.jpg', quality: 92 })
}
await b.close()
