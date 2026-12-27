import { zipSync, unzipSync } from 'fflate'
import fs from 'node:fs'
import path from 'node:path'
const files = {}
for (const f of fs.readdirSync('dist', { recursive: true })) {
  const key = f.replaceAll('\\', '/')
  if (fs.statSync(path.join('dist', f)).isFile()) files[key] = fs.readFileSync(path.join('dist', f))
}
if (!files['index.html'] || Object.keys(files).some((x) => /source|\.pdf|\.md|\.png|\.ts$/i.test(x)))
  throw Error('Release content')
const zip = zipSync(files, { level: 6 })
fs.writeFileSync('Lumina-Atelier.zip', zip)
const folder = fs.mkdtempSync('tmp/archive-')
for (const [name, bytes] of Object.entries(unzipSync(zip))) {
  fs.mkdirSync(path.dirname(path.join(folder, name)), { recursive: true })
  fs.writeFileSync(path.join(folder, name), bytes)
}
fs.writeFileSync('tmp/archive.txt', folder)
console.log(folder, zip.length)
