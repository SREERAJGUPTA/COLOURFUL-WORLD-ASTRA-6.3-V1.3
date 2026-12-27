import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {lessons} from '../src/lessons.ts'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'})
page.setDefaultTimeout(5500)
const report={issues:[],scores:[],controls:{},errors:[]}
page.on('pageerror',err=>report.errors.push(err.message))
page.on('console',m=>{if(m.type()==='error'||m.text().includes('fallback'))report.errors.push(m.text().slice(0,110))})
const click=k=>page.locator('[data-act='+k+']').first().click()
const goto=async id=>{
 await page.goto('http://127.0.0.1:4173/#'+id)
 await page.waitForFunction(id=>document.title.startsWith(id)&&document.querySelector('#area canvas').dataset.version&&document.getElementById('retry').hidden,id)
}
const save=()=>fs.writeFileSync('docs/cold.json',JSON.stringify(report,null,2))
try{
 for(const id in lessons){
  await goto(id);await click('more')
  await page.waitForSelector('dialog[open] input')
  const fields=page.locator('dialog[open] [data-key]:not([type=number])')
  const count=await fields.count()
  assert.equal(count,lessons[id].controls.length,id)
  report.controls[id]=count
  if(['B5','C1','B2'].includes(id))await page.screenshot({path:'docs/v2/'+id+'-drawer.jpg'})
  const issues=await page.evaluate(async()=>{
   const issues=[]
   const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))
   const controls=[...document.querySelectorAll('dialog[open] [data-key]:not([type=number])')]
   if(new Set(controls.map(el=>el.dataset.key)).size!==controls.length)issues.push('duplicates')
   for(const el of controls){
    const initial=el.value
    for(const value of [el.getAttribute('max'),el.getAttribute('min'),initial]){
     el.value=value
     el.dispatchEvent(new Event('input',{bubbles:true}))
     await tick()
     if(document.querySelector('#feedback').textContent.match(/NaN|undefined|Infinity/))issues.push(el.dataset.key+' '+value)
    }
   }
   return issues
  })
  if(issues.length)report.issues.push({id,issues})
  await page.keyboard.press('Escape');await click('restart')
  save()
 }
 for(const w of [1366,390,1024,1440]){
   await page.setViewportSize({width:w,height:w===390?844:768})
   for(const id of ['C1','C2','C4','C7']){
     await goto(id)
     await page.reload({waitUntil:'load'})
     await page.waitForFunction(()=>document.querySelector('#area canvas').dataset.version&&document.getElementById('retry').hidden)
     await page.waitForTimeout(125)
     const mean=await page.evaluate(()=>{
       const cv=document.querySelector('#area canvas'),c=cv.getContext('2d')
       return [.32,.76].map(y=>{
        let total=0
        for(let i=1;i<=8;i++){
          const pix=c.getImageData(Math.floor(cv.width*.09*i),Math.floor(cv.height*y),1,1).data
          total+=pix[0]+pix[1]+pix[2]
        }
        return Math.round(total/24)
       })
     })
     report.scores.push({w,id,mean})
     if(Math.min(...mean)<28){
       report.issues.push({w,id,mean})
       await page.screenshot({path:'tmp/low-'+id+w+'.jpg'})
     }
     save()
   }
 }
}finally{save();await browser.close()}
console.log(report.controls,report.issues,report.errors)
assert.deepEqual(report.issues,[])
assert.deepEqual(report.errors,[])
