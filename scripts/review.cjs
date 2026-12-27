const sharp = require('sharp')
const fs = require('fs')
const sources = require('../docs/sources.json')
async function review() {
  const parts = []
  for (const [i, j] of [1, 2, 8, 17, 21, 24, 25, 25, 25].entries()) {
    const [, path, size] = sources[j - 1]
    const [width, height] = size.split('×').map(Number)
    const input = await sharp(path, { page: j === 25 ? (i - 6) * 230 : 0 })
      .extract({
        left: Math.floor(width * (j === 1 ? 0.32 : 0.5)) - 210,
        top: Math.floor(height * 0.5) - 130,
        width: 420,
        height: 260,
      })
      .png()
      .toBuffer()
    parts.push({ input, left: (i % 3) * 420, top: Math.floor(i / 3) * 260 })
  }
  await sharp({ create: { width: 1260, height: 780, channels: 3, background: 'white' } })
    .composite(parts)
    .png()
    .toFile('tmp/native-crops.png')
  for (const [i, name] of ['', '-trace', '-390'].entries()) {
    const layers = []
    for (const [j, id] of [
      'B1',
      'B2',
      'B3',
      'B4',
      'B5',
      'B6',
      'C1',
      'C2',
      'C3',
      'C4',
      'C5',
      'C6',
      'C7',
    ].entries()) {
      const w = i === 2 ? 178 : 410,
        h = i === 2 ? 385 : 230,
        cols = i === 2 ? 7 : 4
      layers.push({
        input: await sharp('docs/screens/' + id + name + '.jpg')
          .resize(w, h)
          .toBuffer(),
        left: (j % cols) * w,
        top: Math.floor(j / cols) * h,
      })
    }
    await sharp({
      create: {
        width: i === 2 ? 1246 : 1640,
        height: i === 2 ? 770 : 920,
        channels: 3,
        background: '#fbf9f5',
      },
    })
      .composite(layers)
      .jpeg({ quality: 92 })
      .toFile('docs/review' + name + '.jpg')
  }
}
review()
