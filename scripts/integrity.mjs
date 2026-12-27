import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { unzipSync } from 'fflate'
import assert from 'node:assert/strict'
const sha = data => createHash('sha256').update(data).digest('hex')
const original = JSON.parse(readFileSync('docs/sources.json'))
for (const [,file,,,,,,hash] of original) assert.equal(sha(readFileSync(file)),hash,file)
const archive = readFileSync('Lumina-Atelier.zip')
const files = unzipSync(archive)
const extracted = readFileSync('tmp/archive.txt','utf8')
for (const [name,bytes] of Object.entries(files)) {
  assert.ok(name==='star-cycle.gif'||!/source|\.pdf|\.gif|\.png|\.md|\.ts$/i.test(name))
  assert.equal(sha(bytes),sha(readFileSync('dist/'+name)))
  assert.equal(sha(bytes),sha(readFileSync(extracted+'/'+name)))
}
const local=await fetch('http://127.0.0.1:4173/')
assert.equal(await local.text(),readFileSync('dist/index.html','utf8'))
const results={sha256:sha(archive),bytes:archive.length,unchangedOriginals:original.length,files:Object.keys(files),extracted,served:true}
console.log(results)
writeFileSync('docs/integrity.json',JSON.stringify(results,null,2))