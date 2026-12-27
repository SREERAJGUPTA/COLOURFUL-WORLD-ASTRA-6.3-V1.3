import { fan, airPath } from '../src/air.ts'
import { solveBench } from '../src/light.ts'
for (let gap of [1, 12, 30, 50]) {
  let r = solveBench(
    { inc: 50, apex: 60, glass: 0, height: 0, distance: 270, gap, twist: 0, slit: 4, wave: 550 },
    true,
  )
  console.log(
    gap,
    r.overlap,
    r.spread,
    r.patches.map((x) => [x.min, x.delta]),
  )
}
for (let km of [6, 8, 10, 12])
  for (let profile of [0, 1, 2]) {
    const s = { eye: 6, inversion: 16, km, profile }
    console.log(km, profile, fan(s, true).roots)
  }
let s = { heat: 42, layer: 0.4, roadEye: 1.5, advance: 0 }
console.log(
  fan(s, false)
    .rays.filter((r) => r.turn && !r.ground)
    .map((r) => r.a)
    .slice(0, 5),
)
