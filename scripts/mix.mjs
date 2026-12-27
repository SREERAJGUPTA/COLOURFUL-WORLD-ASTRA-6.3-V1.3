import fs from 'node:fs'
const rate = 24000
function down(seconds, start, duration) {
  const b = fs.readFileSync(
    'assets/sound/' +
      fs.readdirSync('assets/sound').find((x) => x.includes(seconds + 's-') && x.endsWith('wav')),
  )
  return Float64Array.from({ length: rate * duration }, (_, i) => {
    const k = 44 + 8 * (start * rate + i)
    return (b.readInt16LE(k) + b.readInt16LE(k + 2) + b.readInt16LE(k + 4) + b.readInt16LE(k + 6)) / 4
  })
}
function write(wav, x, stride = 1) {
  const n = Math.floor(x.length / stride),
    r = rate / stride
  const b = Buffer.alloc(44 + n * 2)
  b.write('RIFF')
  b.writeUInt32LE(36 + n * 2, 4)
  b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20)
  b.writeUInt16LE(1, 22)
  b.writeUInt32LE(r, 24)
  b.writeUInt32LE(2 * r, 28)
  b.writeUInt16LE(2, 32)
  b.writeUInt16LE(16, 34)
  b.write('data', 36)
  b.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++) b.writeInt16LE(x[i * stride], 44 + 2 * i)
  fs.writeFileSync(wav + '.wav', b)
}
const excerpts = []
function loop(name, x, fade) {
  const f = rate * fade,
    result = x.slice(f),
    n = result.length
  for (let i = 0; i < f; i++)
    result[n - f + i] =
      Math.cos(((i / f) * Math.PI) / 2) * x[n + i] + Math.sin(((i / f) * Math.PI) / 2) * x[i]
  const rms = Math.sqrt(result.reduce((a, b) => a + b * b, 0) / n),
    peak = result.reduce((a, b) => Math.max(a, Math.abs(b)), 0),
    k = Math.min(25100 / peak, 3100 / rms)
  const tuned = result.map((a) => Math.round(a * k))
  console.log(name, n / rate, k * rms, k * peak)
  write('public/' + name, tuned)
  excerpts.push(...tuned.slice(0, rate * 2))
}
loop('sakura', down(40, 0, 40), 1)
loop('shore', down(48, 0, 12), 1)
write('tmp/listen', excerpts, 3)
