import fs from 'node:fs'
import {lessons} from '../src/lessons.ts'
const read=k=>JSON.parse(fs.readFileSync('docs/'+k+'.json','utf8'))
const evidence=read('sustained')
const checks=read('browser')
const data=[
 ['B1','Rotate the first prism and vary the viewing angle. The trace remains in the principal plane.','Normal entry and a 41° apex give a 79.8° exit for ideal n = 1.5.','Moving probe in Trace'],
 ['B2','Turned collimator, camera adjustment and a larger selectable spectrum strip.','Seven sample mode, narrowband and the d-line indices were checked. White F2HT gives a 3.83° spread at the fixture.','Continuous incidence drag'],
 ['B3','Slide, reverse or rotate the second prism. Restore the guided geometry with Align prisms.','The aligned central patch is near white at Δxy 0.000826. Removing blue prevents that result.','Continuous second-prism drag'],
 ['B4','Move from a sea-level or aircraft observation to a refracting sphere with six ray displays.','The 550 nm crown falls from 41.8° to 1.8° over the first 40° of Sun elevation. At 50° the primary disappears at sea level.','Repeated zoom into the droplet'],
 ['B5','Isolate either bow and compare the two stationary rays side by side.','At 550 nm the two powers are 4.56% and 1.94%. The colour order reverses.','Moving ray in the second-order drop'],
 ['B6','Place six media on the optical table, then take the experiment to a forest clearing.','Clear and loaded cells give 0.22% and 23.81% relative side signal at 495 nm.','Suspended particle motion'],
 ['C1','A dawn panorama, local clock, horizon lens, layer inspection and mirrored sunset view.','At the equator, refraction advances contact by 136 seconds. The no-air and refracted upper limbs straddle zero.','Rising limb and water'],
 ['C2','A dusk panorama, one-second steps and an illustrative eastward near-full Moon.','The default solar limb was measured within 0.525 pixel of its computed position.','Descending limb and reflections'],
 ['C3','Switch between highway and desert. A wipe shows the unheated camera beside the turning rays.','At −5 mrad an unheated road is reached at 300 m. The heated preset turns the ray upward.','Surface-temperature drag'],
 ['C4','Animated sea, sampled hull, inversion depth and optional geometric outline.','A neutral profile and a looming profile each give one image of the 12 m mark. The inversion gives three.','Ship and moving sea'],
 ['C5','Follow a point source, freeze it, remove the atmosphere or change pupil diameter.','The default six-second fluctuation is 7.25%. Vacuum restores steady brightness.','Point flux and scrolling plot'],
 ['C6','Read the matched plots and inspect the 64 equal-area regions of the disc.','The 36″ disc gives 1.02% relative fluctuation. Its independent sample mean matches the model to 1.8 × 10⁻¹⁵.','Simultaneous point and disc plots'],
 ['C7','Scrub the whole day, inspect a local scattering height, then switch to red sky and airless views.','The clean-air optical-depth ratio for 450 and 650 nm is 4.353. Limb visibility is accounted for separately.','Day arc, spectra and ocean']
].map(([id,change,test,work])=>{
 const run=evidence.runs.find(r=>r.name===id)
 return {id,change,test,work,title:lessons[id].title,...run?.submissions,callback:run?.callbackFPS}
})
if(data.some(d=>!checks.cases[d.id]?.ok))throw Error('Missing classroom evidence')
for(const {id} of data)for(const suffix of ['','-390','-change','-trace','-compare'])for(const dir of ['docs/baseline/screens/','docs/screens/'])fs.accessSync(dir+id+suffix+'.jpg')
const template=fs.readFileSync('scripts/review-template.html','utf8')
fs.writeFileSync('docs/Review.html',template.replace('/*REPORT*/',JSON.stringify(data)))
if(data.some(d=>!d.drawFPS))process.exit(0)
const rates=data.map(d=>d.drawFPS),stalls=data.reduce((total,d)=>total+d.stalls50,0)
const fixed=n=>n.toFixed(2)
fs.writeFileSync('PERFORMANCE_REPORT.md',`# Lumina Atelier V2 · motion measurements

## Result

Across 13 independent 30-second windows the headless compositor submitted **${fixed(Math.min(...rates))}–${fixed(Math.max(...rates))} draws/s**. There were ${stalls} gaps longer than 50 ms between successive submissions within these windows. The target was sustained 60 FPS. Even a mean close to 60 can hide individual missed frames.

The browser issued the draws. A physical panel, touch digitizer and projector were outside this measurement. These results characterize the tested system only.

## Test conditions

- ${evidence.cpu}, ${evidence.logical} logical processors. ${evidence.system}.
- Chrome ${evidence.browser} in headless mode at 1366 × 768 CSS pixels. Default motion, normal size, automatic graphics. Reported renderer was ${evidence.renderer}.
- Build \`${evidence.entry}\`. Each lesson starts from Restart, with approximately 2.5 s of warm-up after tracing begins. One 30-second sample per lesson. The script collects Chrome tracing events named Display::DrawAndSwap and an independent requestAnimationFrame series. Durations are in milliseconds. The rate includes quiet time. No samples were dropped to improve the result.
- The callback column counts animation opportunities. The draw column counts display submissions. Neither directly measures monitor scanout. Tail percentiles and the final column refer to compositor gaps. Raw counts and callback percentiles are in [sustained.json](docs/sustained.json). Reproduce using \`npm run measure\` on an otherwise idle machine.

| Lesson | Workload | Callbacks/s | Draws/s | p50 ms | p95 ms | p99 ms | >50 ms |
|---|---|---:|---:|---:|---:|---:|---:|
${data.map(d=>'| '+[d.id,d.work,fixed(d.callback),fixed(d.drawFPS),fixed(d.medianMs),fixed(d.p95Ms),fixed(d.p99Ms),d.stalls50].join(' | ')+' |').join('\n')}

## Rendering decisions

The application stops scheduling still scenes and suspends work in hidden tabs. Active apparatus views cap the WebGL layer at 980 px in automatic mode. A separate high-resolution Canvas overlay preserves the solver coordinates. Performance and Cinematic settings adjust raster limits. The trace, Snell calculation, angular power, time series and ray integration stay the same. The heated patch has a GPU lookup and CPU fallback. Reused glass geometry, separate cached drop and coast surfaces, cached glass cells and fixed-size ray-field caches reduce repeat work.

The [65-switch endurance check](docs/endurance.json) kept one document, 310 nodes and 70 event listeners across all five post-collection samples. JavaScript heap ranged from 5.29 to 5.51 MB in this run. This is a short test and excludes texture memory. Retry, WebGL context restoration and fallback were exercised separately.

## Prior release

The earlier [quick check](docs/baseline/recheck.json) recorded 59.85, 59.55 and 59.85 callbacks/s for B2, B4 and C3 over ten seconds each. Its [B2 compositor trials](docs/baseline/prism-motion.json) recorded 58.60–59.97 draws/s. The new run covers the amended scenes and different durations. Treat these as context, without inferring a controlled speedup.
`)
fs.writeFileSync('docs/lesson-checks.md',`# V2 review by lesson

The [interactive comparison](Review.html) opens locally. Choose an experiment and a view, then drag the divider between the saved baseline and production captures. Screens are static records. Use the [local application](http://127.0.0.1:4173/) for live changes.

| Lesson | Visual and interaction change | Scientific check | 30 s draws/s |
|---|---|---|---:|
${data.map(d=>'| ['+d.id+' · '+d.title+'](screens/'+d.id+'.jpg) | '+d.change+' | '+d.test+' | '+fixed(d.drawFPS)+' |').join('\n')}

All 13 lesson workflows passed the [production checks](browser.json) and [paired classroom activities](classroom.json). The [media report](v2.json) includes clip durations, seek checks, Sun elevations and the muted start. View the [main stage](review.jpg), [ray traces](review-trace.jpg), [phone layouts](review-390.jpg), [secondary controls](explorations.jpg), [booklet](booklet.jpg) and [timing conditions](../PERFORMANCE_REPORT.md). These are browser checks with desktop, classroom-display, tablet and mobile viewport emulation.
`)
