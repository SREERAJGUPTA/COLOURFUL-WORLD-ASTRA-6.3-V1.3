# Lumina Atelier 3.0 · motion measurements

## Test conditions

Windows 11 Home Single Language · Intel(R) Core(TM) i5-8300H CPU @ 2.30GHz · 8 logical processors · headless Chrome 159.0.8154.113 · 1366 × 768 CSS pixels · device scale 1. Windows reported a 60 Hz display on the Intel adapter. The discrete adapter was selected explicitly in a separate Chrome process and checked through ANGLE. No system graphics setting was changed.

Chrome tracing counted Display::DrawAndSwap starts over fixed windows following 2.5 seconds of warm-up. Draw FPS divides the submission count by elapsed seconds, including quiet periods. The percentiles are gaps between submissions. The rolling calculation divides 120 by the seconds occupied by 120 successive gaps and advances one gap at a time. The p5 column is the fifth percentile of these rolling rates. Small readings over 60 can result from the sampling boundary and actual timing cadence.

rAF measures the browser callback clock separately. The classroom FPS panel times recent render callbacks and reports idle when drawing stops. Its memory value is used JS heap when Chrome exposes it. GPU memory, panel scanout and input-to-photon delay were not measured. The 24 fps films are independent of this test.

The target is approximately 60 FPS with rolling averages of at least 58. A 30-second mean above 58 can coexist with slower two-second windows. Read the last three columns before evaluating that target. These are single-machine trials. Browser scheduling, thermals, other processes, display resolution and power policy can change the result. Physical mobile performance remains unverified.

## High · after reusing geometry

Retest on the packaged build. The ray solver is unchanged. Rigid transforms reuse bevelled glass and the two edge meshes, camera and light rig. A three-entry cache shares spectra across repeated optical inputs. A view change keeps the original detector samples.

The renderer was ANGLE (NVIDIA, NVIDIA GeForce GTX 1050 Ti (0x00001C8C) Direct3D11 vs_5_0 ps_5_0, D3D11). Entry file was `assets/index-D_Pw2beQ.js`. [Raw measurements](docs/v3/high-repeat.json).

The 30-second averages span 60.03–60.07 compositor submissions per second. 2 of 2 runs averaged at least 58. The lowest average was B2.

| Experiment | Activity | Draw FPS | rAF FPS | p50 ms | p95 ms | p99 ms | Gaps over 50 ms | 120-frame minimum FPS | 120-frame p5 FPS | Windows ≥58 FPS |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| B2 | Incidence drag | 60.03 | 60.05 | 16.66 | 16.97 | 17.17 | 0 | 60.02 | 60.04 | 100.0% |
| B3 | Second prism drag | 60.07 | 60.05 | 16.65 | 16.92 | 17.19 | 0 | 59.94 | 60.04 | 100.0% |

## Automatic · sustained prism drags

The packaged build ran on the default Intel adapter for the same duration and input pattern as the High retest. Shorter samples are retained below.

The renderer was ANGLE (Intel, Intel(R) UHD Graphics 630 (0x00003E9B) Direct3D11 vs_5_0 ps_5_0, D3D11). Entry file was `assets/index-D_Pw2beQ.js`. [Raw measurements](docs/v3/auto-drag.json).

The 30-second averages span 59.70–59.97 compositor submissions per second. 2 of 2 runs averaged at least 58. The lowest average was B2.

| Experiment | Activity | Draw FPS | rAF FPS | p50 ms | p95 ms | p99 ms | Gaps over 50 ms | 120-frame minimum FPS | 120-frame p5 FPS | Windows ≥58 FPS |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| B2 | Incidence drag | 59.70 | 59.72 | 16.65 | 17.00 | 17.26 | 3 | 56.28 | 56.30 | 92.9% |
| B3 | Second prism drag | 59.97 | 59.95 | 16.65 | 17.00 | 17.22 | 1 | 58.13 | 60.04 | 100.0% |

## Automatic · packaged build

Short follow-up on the default adapter. The coast exercise keeps the full weather scene in view.

The renderer was ANGLE (Intel, Intel(R) UHD Graphics 630 (0x00003E9B) Direct3D11 vs_5_0 ps_5_0, D3D11). Entry file was `assets/index-D_Pw2beQ.js`. [Raw measurements](docs/v3/auto-repeat.json).

The 10-second averages span 59.10–59.80 compositor submissions per second. 6 of 6 runs averaged at least 58. The lowest average was B2.

| Experiment | Activity | Draw FPS | rAF FPS | p50 ms | p95 ms | p99 ms | Gaps over 50 ms | 120-frame minimum FPS | 120-frame p5 FPS | Windows ≥58 FPS |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| B1 | Trace propagation | 59.80 | 59.65 | 16.65 | 16.86 | 17.17 | 1 | 58.79 | 59.06 | 100.0% |
| B2 | Incidence drag | 59.10 | 59.15 | 16.66 | 16.97 | 17.31 | 2 | 55.19 | 55.86 | 77.1% |
| B3 | Second prism drag | 59.70 | 59.75 | 16.66 | 16.86 | 17.06 | 2 | 57.93 | 58.14 | 99.8% |
| B4 | Storm coast | 59.80 | 59.85 | 16.65 | 16.78 | 17.05 | 1 | 58.86 | 59.07 | 100.0% |
| B6 | Moving suspension | 59.60 | 59.65 | 16.65 | 16.82 | 16.99 | 2 | 58.11 | 58.11 | 100.0% |
| C4 | Ship over moving water | 59.60 | 59.65 | 16.65 | 16.81 | 17.10 | 1 | 58.04 | 58.11 | 100.0% |

## High · complete pre-cache pass

One sustained window per scene. This build includes the final horizon, chamber shader, audio and incidence readouts. The prism drag results prompted the renderer revision. Solar, thermal and astronomy lessons do not call the revised prism renderer.

The renderer was ANGLE (NVIDIA, NVIDIA GeForce GTX 1050 Ti (0x00001C8C) Direct3D11 vs_5_0 ps_5_0, D3D11). Entry file was `assets/index-BtQxXIVx.js`. [Raw measurements](docs/v3/high.json).

The 30-second averages span 54.37–60.03 compositor submissions per second. 11 of 13 runs averaged at least 58. The lowest average was B3.

| Experiment | Activity | Draw FPS | rAF FPS | p50 ms | p95 ms | p99 ms | Gaps over 50 ms | 120-frame minimum FPS | 120-frame p5 FPS | Windows ≥58 FPS |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| B1 | Trace propagation | 60.03 | 60.05 | 16.65 | 16.84 | 16.99 | 0 | 60.04 | 60.05 | 100.0% |
| B2 | Incidence drag | 57.17 | 57.19 | 16.68 | 24.23 | 30.17 | 0 | 40.15 | 45.33 | 73.9% |
| B3 | Second prism drag | 54.37 | 54.35 | 16.67 | 36.25 | 44.35 | 1 | 32.13 | 38.54 | 82.4% |
| B4 | Repeated drop inspection | 60.03 | 60.05 | 16.65 | 16.85 | 17.03 | 0 | 60.03 | 60.05 | 100.0% |
| B5 | Two-reflection trace | 60.03 | 60.05 | 16.65 | 16.82 | 17.01 | 0 | 59.98 | 60.04 | 100.0% |
| B6 | Moving suspension | 60.03 | 60.05 | 16.65 | 16.84 | 17.01 | 0 | 60.03 | 60.05 | 100.0% |
| C1 | Sunrise clock | 60.03 | 60.05 | 16.65 | 16.81 | 16.99 | 0 | 60.02 | 60.04 | 100.0% |
| C2 | Sunset clock | 60.03 | 60.05 | 16.65 | 16.81 | 16.99 | 0 | 60.03 | 60.05 | 100.0% |
| C3 | Thermal contrast drag | 60.03 | 60.05 | 16.65 | 16.86 | 16.97 | 0 | 60.03 | 60.05 | 100.0% |
| C4 | Ship over moving water | 60.03 | 60.05 | 16.65 | 16.81 | 16.97 | 0 | 60.03 | 60.05 | 100.0% |
| C5 | Star and plot | 60.03 | 60.05 | 16.65 | 16.77 | 16.91 | 0 | 60.04 | 60.05 | 100.0% |
| C6 | Point and disc | 60.03 | 60.05 | 16.65 | 16.85 | 17.01 | 0 | 60.03 | 60.05 | 100.0% |
| C7 | Solar playback | 60.03 | 60.05 | 16.65 | 16.84 | 16.99 | 0 | 60.03 | 60.05 | 100.0% |

## Automatic · complete earlier candidate

This pass preceded the new ship background, final chamber material, revised incidence readout, audio changes and geometry reuse. Rolling 120-frame statistics were added afterwards. Treat these figures as a baseline.

The renderer was ANGLE (Intel, Intel(R) UHD Graphics 630 (0x00003E9B) Direct3D11 vs_5_0 ps_5_0, D3D11). Entry file was `assets/index-C7H4mewb.js`. [Raw measurements](docs/v3/sustained-rc3.json).

The 30-second averages span 58.77–60.07 compositor submissions per second. 13 of 13 runs averaged at least 58. The lowest average was B6.

| Experiment | Activity | Draw FPS | rAF FPS | p50 ms | p95 ms | p99 ms | Gaps over 50 ms |
|---|---|---:|---:|---:|---:|---:|---:|
| B1 | Trace propagation | 59.97 | 59.95 | 16.65 | 17.04 | 17.33 | 1 |
| B2 | Incidence drag | 59.77 | 59.75 | 16.65 | 16.97 | 17.20 | 2 |
| B3 | Second prism drag | 60.07 | 60.05 | 16.65 | 16.96 | 17.20 | 0 |
| B4 | Repeated drop inspection | 59.90 | 59.92 | 16.65 | 16.84 | 17.44 | 0 |
| B5 | Two-reflection trace | 60.03 | 60.05 | 16.65 | 16.81 | 17.06 | 0 |
| B6 | Moving suspension | 58.77 | 58.82 | 16.66 | 19.27 | 24.35 | 3 |
| C1 | Sunrise clock | 59.73 | 59.72 | 16.65 | 16.94 | 17.15 | 4 |
| C2 | Sunset clock | 59.93 | 59.95 | 16.65 | 16.80 | 17.03 | 1 |
| C3 | Thermal contrast drag | 59.60 | 59.62 | 16.66 | 17.07 | 17.32 | 5 |
| C4 | Ship over moving water | 59.97 | 59.99 | 16.65 | 17.02 | 17.30 | 2 |
| C5 | Star and plot | 59.70 | 59.72 | 16.65 | 16.80 | 17.01 | 2 |
| C6 | Point and disc | 59.90 | 59.92 | 16.65 | 16.82 | 17.04 | 2 |
| C7 | Solar playback | 59.00 | 58.99 | 16.65 | 17.02 | 17.49 | 5 |

## Automatic · pre-cache follow-up

Short measurements after the chamber and ship updates, before the cache change. The B4 run observes the animated coast.

The renderer was ANGLE (Intel, Intel(R) UHD Graphics 630 (0x00003E9B) Direct3D11 vs_5_0 ps_5_0, D3D11). Entry file was `assets/index-BtQxXIVx.js`. [Raw measurements](docs/v3/auto-quick.json).

The 10-second averages span 59.40–60.00 compositor submissions per second. 5 of 5 runs averaged at least 58. The lowest average was B1.

| Experiment | Activity | Draw FPS | rAF FPS | p50 ms | p95 ms | p99 ms | Gaps over 50 ms | 120-frame minimum FPS | 120-frame p5 FPS | Windows ≥58 FPS |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| B1 | Trace propagation | 59.40 | 59.25 | 16.65 | 16.76 | 16.93 | 1 | 56.81 | 57.19 | 74.7% |
| B2 | Incidence drag | 60.00 | 60.05 | 16.65 | 16.98 | 17.39 | 0 | 60.02 | 60.04 | 100.0% |
| B4 | Storm coast | 60.00 | 60.05 | 16.65 | 16.81 | 17.00 | 0 | 59.98 | 60.05 | 100.0% |
| B6 | Moving suspension | 59.90 | 59.95 | 16.66 | 16.83 | 17.08 | 0 | 59.10 | 59.56 | 100.0% |
| C4 | Ship over moving water | 60.00 | 60.05 | 16.65 | 16.81 | 17.00 | 0 | 60.04 | 60.05 | 100.0% |

## Reproduction

Use the Node and Chrome setup in [README](README.md). Close browser tests and other GPU loads first. The test runs its own Vite preview on loopback. The program records after every route so partial traces remain available. Back up existing JSON before replacing it.

- `node scripts/measure.mjs --high` runs all 13 sustained windows with the High setting and discrete GPU request. Check the recorded renderer on a hybrid laptop.
- `node scripts/measure.mjs --high --repeat B2 B3` runs the targeted 30-second windows.
- `node scripts/measure.mjs --quick B1 B2 B4 B6 C4` runs the short Automatic exercise. Use `node scripts/measure.mjs --quick --repeat B1 B2 B3 B4 B6 C4` for the final set and `node scripts/measure.mjs --repeat B2 B3` for 30-second Automatic drags.
- `npm run measure` records the full Automatic set in docs/sustained.json.
- `node scripts/performance-v3.mjs` writes this report from the recorded files.

Graphics tiers change resolution and sampling for rendering. Numerical regression checks compare physical values independently. The Vite client includes Three.js. Its bundle size advisory concerns initial loading and is separate from the warm motion measurements.
