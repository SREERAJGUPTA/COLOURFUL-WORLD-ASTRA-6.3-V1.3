# Lumina Atelier V2 · motion measurements

## Result

Across 13 independent 30-second windows the headless compositor submitted **59.77–59.97 draws/s**. There were 16 gaps longer than 50 ms between successive submissions within these windows. The target was sustained 60 FPS. Even a mean close to 60 can hide individual missed frames.

The browser issued the draws. A physical panel, touch digitizer and projector were outside this measurement. These results characterize the tested system only.

## Test conditions

- Intel(R) Core(TM) i5-8300H CPU @ 2.30GHz, 8 logical processors. Windows 11 Home Single Language.
- Chrome 159.0.8154.113 in headless mode at 1366 × 768 CSS pixels. Default motion, normal size, automatic graphics. Reported renderer was ANGLE (Intel, Intel(R) UHD Graphics 630 (0x00003E9B) Direct3D11 vs_5_0 ps_5_0, D3D11).
- Build `assets/index-DUDOZOB9.js`. Each lesson starts from Restart, with approximately 2.5 s of warm-up after tracing begins. One 30-second sample per lesson. The script collects Chrome tracing events named Display::DrawAndSwap and an independent requestAnimationFrame series. Durations are in milliseconds. The rate includes quiet time. No samples were dropped to improve the result.
- The callback column counts animation opportunities. The draw column counts display submissions. Neither directly measures monitor scanout. Tail percentiles and the final column refer to compositor gaps. Raw counts and callback percentiles are in [sustained.json](docs/sustained.json). Reproduce using `npm run measure` on an otherwise idle machine.

| Lesson | Workload | Callbacks/s | Draws/s | p50 ms | p95 ms | p99 ms | >50 ms |
|---|---|---:|---:|---:|---:|---:|---:|
| B1 | Moving probe in Trace | 59.92 | 59.87 | 16.66 | 17.10 | 17.45 | 2 |
| B2 | Continuous incidence drag | 59.99 | 59.97 | 16.66 | 17.45 | 18.47 | 2 |
| B3 | Continuous second-prism drag | 59.82 | 59.77 | 16.65 | 17.89 | 19.34 | 1 |
| B4 | Repeated zoom into the droplet | 59.89 | 59.90 | 16.65 | 16.83 | 17.02 | 1 |
| B5 | Moving ray in the second-order drop | 59.85 | 59.83 | 16.65 | 16.86 | 17.05 | 2 |
| B6 | Suspended particle motion | 59.95 | 59.97 | 16.65 | 16.86 | 17.12 | 0 |
| C1 | Rising limb and water | 59.99 | 59.97 | 16.65 | 16.84 | 17.09 | 1 |
| C2 | Descending limb and reflections | 59.95 | 59.93 | 16.66 | 16.99 | 17.21 | 2 |
| C3 | Surface-temperature drag | 59.92 | 59.90 | 16.65 | 17.09 | 17.24 | 1 |
| C4 | Ship and moving sea | 59.99 | 59.97 | 16.65 | 17.05 | 17.31 | 1 |
| C5 | Point flux and scrolling plot | 59.95 | 59.97 | 16.65 | 17.01 | 17.20 | 1 |
| C6 | Simultaneous point and disc plots | 59.82 | 59.80 | 16.65 | 16.81 | 16.99 | 1 |
| C7 | Day arc, spectra and ocean | 59.99 | 59.97 | 16.66 | 17.00 | 17.23 | 1 |

## Rendering decisions

The application stops scheduling still scenes and suspends work in hidden tabs. Active apparatus views cap the WebGL layer at 980 px in automatic mode. A separate high-resolution Canvas overlay preserves the solver coordinates. Performance and Cinematic settings adjust raster limits. The trace, Snell calculation, angular power, time series and ray integration stay the same. The heated patch has a GPU lookup and CPU fallback. Reused glass geometry, separate cached drop and coast surfaces, cached glass cells and fixed-size ray-field caches reduce repeat work.

The [65-switch endurance check](docs/endurance.json) kept one document, 310 nodes and 70 event listeners across all five post-collection samples. JavaScript heap ranged from 5.29 to 5.51 MB in this run. This is a short test and excludes texture memory. Retry, WebGL context restoration and fallback were exercised separately.

## Prior release

The earlier [quick check](docs/baseline/recheck.json) recorded 59.85, 59.55 and 59.85 callbacks/s for B2, B4 and C3 over ten seconds each. Its [B2 compositor trials](docs/baseline/prism-motion.json) recorded 58.60–59.97 draws/s. The new run covers the amended scenes and different durations. Treat these as context, without inferring a controlled speedup.
