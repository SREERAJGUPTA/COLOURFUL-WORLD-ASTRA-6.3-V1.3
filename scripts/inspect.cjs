const fs = require('fs'),
  sharp = require('sharp'),
  crypto = require('crypto')
async function inspect() {
  const root = 'assets/source/',
    files = fs
      .readdirSync(root, { recursive: true })
      .filter((f) => /\.(png|gif|svg|jpeg|webp|jpg)$/i.test(f))
      .sort()
  const cells = [],
    rows = []
  for (const [i, f] of files.entries()) {
    const b = fs.readFileSync(root + f),
      s = sharp(b, { unlimited: true }),
      m = await s.metadata()
    const thumb = await s.resize(300, 168).flatten({ background: 'white' }).png().toBuffer()
    const left = (i % 5) * 300,
      top = Math.floor(i / 5) * 170
    cells.push(
      { input: thumb, left, top },
      {
        input: Buffer.from(
          '<svg width="30" height="22"><rect width="30" height="22" fill="black"/><text x="4" y="18" font-size="15" fill="white">' +
            (i + 1) +
            '</text></svg>',
        ),
        left,
        top,
      },
    )
    rows.push([
      i + 1,
      root + f,
      m.width + '×' + m.height,
      m.hasAlpha,
      m.pages || 1,
      m.space,
      m.orientation || 1,
      crypto.createHash('sha256').update(b).digest('hex'),
      crypto.createHash('sha256').update(thumb).digest('hex'),
    ])
  }
  fs.writeFileSync('docs/sources.json', JSON.stringify(rows, null, 2))
  await sharp({
    create: { width: 1500, height: Math.ceil(files.length / 5) * 170, channels: 3, background: 'black' },
  })
    .composite(cells)
    .jpeg({ quality: 92 })
    .toFile('docs/contact.jpg')
}
inspect()
