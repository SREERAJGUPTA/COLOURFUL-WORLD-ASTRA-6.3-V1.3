// Deterministic WebCodecs VP8 stream and single-track WebM. Cluster at each keyframe.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import fs from 'node:fs'
import { lessons } from '../src/lessons.ts'
const uint = (n, b = Math.max(1, Math.ceil(Math.log2(n + 1) / 8))) => {
  const a = Buffer.alloc(b)
  a.writeUIntBE(n, 0, b)
  return a
}
const cat = (...a) => Buffer.concat(a)
const eb = (id, ...d) => {
  const val = cat(...d)
  const width = val.length < 127 ? 1 : val.length < 16383 ? 2 : 4
  return cat(Buffer.from(id, 'hex'), uint(val.length + 2 ** (width * 7), width), val)
}
const str = (s) => Buffer.from(s)
const width = 1280,
  height = 640,
  fps = 24,
  n = 144
function mux(frames) {
  if (frames.length !== n) throw Error('incomplete film')
  const header = eb(
    '1a45dfa3',
    eb('4286', uint(1)),
    eb('42f7', uint(1)),
    eb('42f2', uint(4)),
    eb('42f3', uint(8)),
    eb('4282', str('webm')),
    eb('4287', uint(2)),
    eb('4285', uint(2)),
  )
  const duration = Buffer.alloc(8)
  duration.writeDoubleBE((n * 1000) / fps)
  const info = eb(
    '1549a966',
    eb('2ad7b1', uint(1000000)),
    eb('4489', duration),
    eb('4d80', str('Lumina')),
    eb('5741', str('WebCodecs')),
  )
  const tracks = eb(
    '1654ae6b',
    eb(
      'ae',
      eb('d7', uint(1)),
      eb('73c5', uint(1)),
      eb('83', uint(1)),
      eb('86', str('V_VP8')),
      eb('23e383', uint(Math.round(1e9 / fps))),
      eb('e0', eb('b0', uint(width)), eb('ba', uint(height))),
    ),
  )
  const groups = []
  frames.forEach(({ data, time, key }) => {
    if (key) groups.push({ time, blocks: [] })
    const g = groups.at(-1)
    g.blocks.push(
      eb('a3', uint(129), uint(time - g.time, 2), uint(key ? 128 : 0), Buffer.from(data, 'base64')),
    )
  })
  const clusters = groups.map((g) => eb('1f43b675', eb('e7', uint(g.time)), ...g.blocks))
  function cues(pos) {
    return eb(
      '1c53bb6b',
      ...groups.map((g, i) => {
        const a = eb('bb', eb('b3', uint(g.time)), eb('b7', eb('f7', uint(1)), eb('f1', uint(pos, 4))))
        pos += clusters[i].length
        return a
      }),
    )
  }
  return cat(
    header,
    eb('18538067', info, tracks, cues(info.length + tracks.length + cues(0).length), ...clusters),
  )
}
const server = await createServer({
  server: { port: 4228, host: '127.0.0.1', hmr: false },
  cacheDir: 'tmp/vite-film-cache',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ reducedMotion: 'reduce' })
page.on('pageerror', console.error)
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 300))
})
const ids = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(lessons)
try {
  await page.goto(server.resolvedUrls.local[0] + '#B2')
  await page.evaluate(async () => {
    const { pictures } = await import('/src/draw.ts')
    for (const name of [
      'coast',
      'vessel',
      'sea',
      'strait',
      'night',
      'atelier','optics','shower','library','motor','summit','belts','gyre',
      'dawn',
      'evening',
      'road',
      'desert',
      'forest',
      'table',
    ]) {
      const img = new Image()
      img.src = './' + name + '.webp'
      await img.decode()
      pictures.set(name, img)
    }
    await document.fonts.ready
  })
  for (const id of ids) {
    const { frames, poster } = await page.evaluate(
      async ({ id, width, height, fps, n }) => {
        const { Pad, prism } = await import('/src/draw.ts')
        const { initial } = await import('/src/lessons.ts')
        const { scene } = await import('/src/scenes.ts')
        const { index, bow } = await import('/src/light.ts')
        const { scrubDay } = await import('/src/atmosphereControls.ts')
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const c = canvas.getContext('2d')
        c.scale(1.25, 1.25)
        const frames = []
        let poster
        const encoder = new VideoEncoder({
          error: (e) => {
            throw e
          },
          output: (chunk) => {
            const b = new Uint8Array(chunk.byteLength)
            chunk.copyTo(b)
            let str = ''
            for (let j = 0; j < b.length; j += 20000)
              str += String.fromCharCode(...b.subarray(j, j + 20000))
            frames.push({
              time: Math.round(chunk.timestamp / 1000),
              key: chunk.type === 'key',
              data: btoa(str),
            })
          },
        })
        encoder.configure({
          codec: 'vp8',
          width,
          height,
          framerate: fps,
          bitrate: 3200000,
          latencyMode: 'quality',
        })
        const s = initial(id)
        for (let j = 0; j < n; j++) {
          let u = j / (n - 1),
            t = 0.5 - 0.5 * Math.cos(Math.PI * u)
          s.time = 6 + u * 6
          s.motion = u * 6
          const trace = ['B1', 'B4', 'B5'].includes(id)
          switch (id) {
            case 'B1':
              s.inc = 39 + 20 * t
              break
            case 'B2':
              s.wave = Math.round(410 + 250 * t)
              s.mode = 1
              break
            case 'B3':
              s.twist = 16 * (1 - t)
              s.gap = 3 - 2 * t
              break
            case 'B4':
            case 'B5':
              s.impact = bow(index(s.wave, 2), s.order).impact
              s.motion = ((s.order + 3) * u) / 0.78
              s.step = Math.min(s.order + 3, 1 + Math.floor(u * (s.order + 3)))
              break
            case 'B6':
              s.concentration = t * 100
              break
            case 'C1':
              s.clock = -225 + 300 * t
              break
            case 'C2':
              s.clock = -75 + 300 * t
              break
            case 'C3':
              s.heat = 52 * t
              break
            case 'C4':
              s.profile = 2
              s.jump = 12 * t
              break
            case 'C7':
              scrubDay(s, 0.07 + 0.86 * t)
              break
          }
          c.save()
          const p = new Pad(c, 1024, 512, s, id, trace, true)
          if (/^B[123]$/.test(id)) prism(p)
          else scene(p)
          if (p.missing || !p.gpu)
            throw Error(id + ' frame ' + j + ' missing ' + p.missing + ' gpu ' + p.gpu)
          c.restore()
          if (j === Math.floor(n * 0.74)) poster = canvas.toDataURL('image/webp', 0.85).split(',')[1]
          const frame = new VideoFrame(canvas, {
            timestamp: Math.round((j * 1e6) / fps),
            duration: Math.round(1e6 / fps),
          })
          encoder.encode(frame, { keyFrame: j % fps === 0 })
          frame.close()
          if (encoder.encodeQueueSize > 6)
            await new Promise((r) => encoder.addEventListener('dequeue', r, { once: true }))
        }
        await encoder.flush()
        encoder.close()
        return { frames, poster }
      },
      { id, width, height, n, fps },
    )
    fs.writeFileSync('tmp/motion-' + id + '.webm', mux(frames))
    fs.writeFileSync('tmp/motion-' + id + '.webp', Buffer.from(poster, 'base64'))
    console.log(id, frames.length)
  }
} finally {
  await browser.close()
  await server.close()
}
for (const id of ids)
  for (const ext of ['webp', 'webm'])
    fs.copyFileSync('tmp/motion-' + id + '.' + ext, 'public/motion-' + id + '.' + ext)
