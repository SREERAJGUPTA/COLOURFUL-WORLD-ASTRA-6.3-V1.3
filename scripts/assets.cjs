const sharp = require('sharp'),
  fs = require('fs')
;(async () => {
  for (const name of fs.readdirSync('assets/generated')) {
    let s = sharp('assets/generated/' + name)
    const m = await s.metadata()
    console.log(name, m.width, m.height, m.hasAlpha)
    if (name === 'ship.png') continue
    if (name === 'vessel.png') {
      const data = await s.ensureAlpha().raw().toBuffer()
      for (let i = 0; i < data.length; i += 4) {
        const mx = Math.max(data[i], data[i + 2]),
          g = data[i + 1]
        data[i + 3] = Math.max(0, 255 - Math.max(0, g - mx - 14) * 1.5)
        data[i + 1] = Math.min(g, mx + 6)
      }
      s = sharp(data, { raw: { width: m.width, height: m.height, channels: 4 } })
        .trim({ threshold: 20 })
        .resize(1200)
    }
    await s.webp({ quality: 92 }).toFile('public/' + name.replace('.png', '.webp'))
  }
  for (let i of [1, 2, 8, 17, 21, 24, 25]) {
    const f = require('../docs/sources.json')[i - 1][1]
    await sharp(f, { unlimited: true })
      .resize(1450, null, { withoutEnlargement: true })
      .webp({ quality: 92 })
      .toFile('public/study-' + i + '.webp')
  }
})()
