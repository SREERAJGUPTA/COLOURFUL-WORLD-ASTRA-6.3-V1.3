import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
const page=await b.newPage({viewport:{width:1366,height:768}})
const base='http://127.0.0.1:4173/'
const samples=[],errors=[]
page.on('pageerror',e=>errors.push(e.message))
const cdp=await page.context().newCDPSession(page)
await cdp.send('Performance.enable')
await page.goto(base)
await page.click('#skip',{timeout:4000})
await page.waitForTimeout(300)
const intro=await page.isHidden('#skip')
const keys='B1 B2 B3 B4 B5 B6 C1 C2 C3 C4 C5 C6 C7'.split(' ')
for(let k=0;k<5;k++){
  for(const id of keys){
    await page.evaluate(id=>{location.hash=id},id)
    await page.waitForTimeout(95)
  }
  await page.waitForTimeout(150)
  await cdp.send('HeapProfiler.collectGarbage')
  const result=await cdp.send('Performance.getMetrics')
  samples.push(Object.fromEntries(result.metrics.filter(m=>['JSHeapUsedSize','Nodes','JSEventListeners','Documents'].includes(m.name)).map(m=>[m.name,m.value])))
}
const mobile=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true})
await mobile.goto(base+'#B4')
await mobile.tap('[data-act=drop]')
await mobile.waitForTimeout(800)
const drop=await mobile.innerText('#result')
await mobile.tap('[data-act=more]')
await mobile.tap('[data-act=more]')
await mobile.tap('[data-act=pick-660]')
await mobile.waitForTimeout(180)
const red=await mobile.inputValue('#f-wave')
await mobile.tap('[data-act=restart]')
await mobile.waitForTimeout(200)
const reset=await mobile.inputValue('#f-sun')
const data={samples,errors,intro,drop,red,reset}
fs.writeFileSync('docs/endurance.json',JSON.stringify(data,null,2))
console.log(data)
await b.close()
assert.ok(intro&&drop.includes('reaches')&&red==='660'&&reset==='10'&&!errors.length)
