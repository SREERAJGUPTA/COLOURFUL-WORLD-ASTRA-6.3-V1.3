# Lumina Atelier 3.0 · local handoff

The V3 brief at D:/cdv/Lumina-V3.pdf was read through section 30 before editing. All 13 lessons are present. The packaged build uses assets/index-D_Pw2beQ.js. The verified ZIP contains 54,981,385 bytes and its integrity report matches all 25 owner originals. No publication or external hosting is configured.

- [Run and develop](README.md) · [Release notes](RELEASE.md) · [Acceptance gates with limitations](ACCEPTANCE_MATRIX.md)
- [Portable comparison and interaction recordings](Lumina-V3-Review.html) · [Teacher booklet](Lumina-Teacher-Notes.pdf)
- [Decisions and alternatives](DESIGN_DECISIONS.md) · [Asset sources](ASSET_MANIFEST.md) · [Scientific references](SCIENTIFIC_REFERENCES.md)
- [Performance](PERFORMANCE_REPORT.md) · [Evidence summary](docs/v3/evidence.json) · [Archive integrity](docs/integrity.json)

## Resume locally

1. Run `npm run preview -- --host 127.0.0.1 --port 4173` if the server is no longer active. Open [B2](http://127.0.0.1:4173/#B2). Use the project copy for further development.
2. The verified build was extracted into tmp/archive-gOzYZx. The V2 baseline is in docs/v3/before. The folder docs/v3/before-cache contains the eight fixed views before the final optimisation. Preserve these and the originals. Use the manifests for production derivatives.
3. After any source change run `npm run release` and the browser suites in README. Regenerate a changed experiment’s film before packaging if its model or visual presentation changes. Use `npm run review:v3` to rebuild both viewers and `npm run evidence:v3` to check the resulting local reports. Preserve the recorded JSON from earlier trials when testing a later release.
4. Current logs are tmp/cached.log, tmp/cachetest.log, tmp/high.log, tmp/repeat.log and tmp/intel-drag.log. The GPU traces use Chrome’s compositor, with older complete candidate passes and separate final bench retests. V3 native stills, Sound recordings, Blender source geometry, teaching films and evidence are local. No native generative video tool was exposed.

## Validation limits

Mobile testing used emulated Chrome touch sizes. A physical iPhone and Android handset, screen reader and a classroom projector remain useful field checks. Frame timing on a physical mobile display is unknown. The final High drag tests met the rolling target on the GTX 1050 Ti. Automatic rendering on Intel had some shorter windows below 58 FPS. Use the measurements and model limitations in the linked reports when discussing the results.

## Earlier checkpoints in reverse order

# V3 · verification checkpoint 8

All 30 sections read before editing. Release tmp/archive-gOzYZx built with npm run release, entry index-D_Pw2beQ.js. ZIP hash in docs/integrity.json. All 13 route, classroom and no-WebGL checks passed. The offline review passed 78 checks. The GeForce High B2/B3 drag retests reached 60.03/60.07 FPS with all rolling 120-frame windows above 58 FPS after mesh and spectral caching. The full earlier passes are preserved. Only the short Intel follow-up and report integrity checks remain. Check tmp/repeat.log and docs/v3/auto-repeat.json. Re-run node scripts/performance-v3.mjs and npm run evidence:v3 afterwards if needed. Keep the Vite preview on 127.0.0.1:4173. No remote publishing.

# V3 · verification checkpoint 7

Read all 30 sections of D:/cdv/Lumina-V3.pdf before editing. The complete local application, V2 baseline, new assets and verification scripts are in this folder. Keep remote publishing off. The first V3 release archive Br95I9 passed npm run release and all local tests. The latest source adds a bounded shared glass and spectral cache to address 57.17 / 54.37 FPS during the first High B2 / B3 drag tests. Numerical tests passed with maximum vertex error 5.97e−17 m. Baseline shots are stored in docs/v3/before-cache.

Current run order

1. The first High pass has finished. See docs/v3/high.json. tmp/high.log continues with five Automatic checks in docs/v3/auto-quick.json.
2. Once those five are complete, tmp/cached.log builds and checks the revised ZIP and portable viewer. tmp/cachetest.log covers features, control ranges and prism captures. Confirm all exit codes. Browser photos are saved in docs/screens. The 13 interaction videos and classroom-ready review are in docs/v3.
3. When release checks have stopped, run node scripts/measure.mjs --high --repeat B2 B3 then node scripts/measure.mjs --quick --repeat B1 B2 B3 B4 B6 C4. Leave other browser tests closed. Run node scripts/performance-v3.mjs afterwards, then npm run evidence:v3 with preview on port 4173. Complete the motion entry in ACCEPTANCE_MATRIX.md, append the results to PROGRESS.md and update this file.

The preserved images, Sound originals, Blender models and derivatives are catalogued in ASSET_MANIFEST.md. Native video generation was unavailable. Model-driven clips are encoded with WebCodecs. Review alternatives in DESIGN_DECISIONS.md. Confirm the classroom PDF after its final rebuild.

# V3 · verification checkpoint 6

All 30 sections read before implementation. Local release tmp/archive-Br95I9 built with npm run release. Entry index-BtQxXIVx.js. ZIP 54,980,931 bytes. Scripts verify, integrity, features-v3, classroom, cold, review-check, record-v3, touch-v3, v2, zoom and endurance completed. Latest prism corner checks explicitly separate AB incidence and CA incidence. See tmp/polish.log, tmp/corner.log, tmp/devices.log and docs/v3.

Sustained timing in progress on GTX 1050 Ti with High preset, followed by targeted Automatic checks. Check tmp/high.log and docs/v3/high.json plus docs/v3/auto-quick.json. RC3 integrated baseline stored in docs/v3/sustained-rc3.json. Do not put other graphics tests on top of the timing run. Finalise performance report, acceptance matrix, release notes and this checkpoint. Preserve assets and keep publishing off.

# V3 · Verification checkpoint 5

All 30 sections read and 25 originals inventoried. Eight new native images and two Sound originals integrated, plus Blender mount and local VP8 studies. Source and V2 release archived under tmp. See ASSET_MANIFEST.md and DESIGN_DECISIONS.md.

Final processing uses tmp/sustained3.log, tmp/final.log and docs/v3/sustained-rc3.json. Verify final ZIP against dist and the extracted folder via node scripts/integrity.mjs with preview at http://127.0.0.1:4173. Then recheck features, recordings, review, mobile and classroom tests and repeat timing. Keep publishing off.

# V3 · Verification checkpoint 4

The full V3 brief at D:/cdv/Lumina-V3.pdf was read before editing. Browser reference checks reached both the deployed V1.2 home and Auris Atelier. The direct comparison uses the archived local V2 build. No publishing.

Completed implementation across B1–B6 and C1–C7. Seven new ImageGen originals and derivatives in docs/v3/images.json. Blender 5.3.1 built the mount via scripts/stage.py. Sound provided detent recordings. Rebuilt all 13 model films with WebCodecs because no native video generator was exposed.

Current candidate tmp/archive-xucwIR passed npm run release. See tmp/rc3.log and docs/browser.json. node scripts/features-v3.mjs passed (docs/v3/features.json). All 273 layout checks and 19 pinch/swipe/return checks passed after the test waited for the Experience frame before storing the readout (docs/v3/touch.json). Earlier candidate also passed v2, cold, endurance, zoom and classroom checks. The 13 slider recordings are in docs/v3/*.webm. Open docs/v3/Review.html for comparison.

In progress · sustained 30-second compositor tests in tmp/sustained3.log and docs/sustained.json. Check completeness by counting 13 runs. Keep the GPU free for timing. Then finish media, review final captures, run integrity and regression scripts and finalise ACCEPTANCE_MATRIX.md. Check the native rain audio output in assets/sound. Preserve originals and keep remote publishing off.

## V3 checkpoint 3

Prototype pass across all 13 experiments. Reviewed browser scenes, generated plates, cutaways, camera angles, audio transients and optical modes. Local films, atlas, fallback, touch, teaching and performance checks in progress. Gate status in ACCEPTANCE_MATRIX.md.

# V3 · Active checkpoint

## V3 · Audit and implementation order

All 30 sections read from D:/cdv/Lumina-V3.pdf before editing. On-disk V2 covers B1–6 and C1–7. Fresh route, controls and visual audit in docs/v3/before/screens and browser.json. Earlier sweeps, films and endurance reports retained there for comparison. The 25 original paths and hashes match. Native ImageGen and Sound available. Video understanding is available, generative video is absent. Use local WebCodecs and live geometry. Blender 5.3 available. V2 source, classroom notes and release backed up in tmp. Keep publishing off.

High priority gaps in order of work

1. B1–3 prototype. Reframe, relight, coordinate incidence with prism orientation and blend overlapping wavelengths. Rebuild shared navigation, diagnostics and touch controls.
2. B4–5. Improve weather, rainbow contrast, branch identification and drop travel.
3. B6. Add location studies and depth to beam sampling.
4. C1/2/7. Synchronise Earth section, time sweep, path scattering and colour.
5. C3/4. Link air profile, heat, and selected line of sight. Add optical comparison.
6. C5/6. Link telescope magnification to the finite disc and point source model.
7. All. Complete visual atlas, adaptive rendering, sound and hidden discoveries. Exercise gates A–O, review recordings, test release locally.

## Historical V2 record

# Work log
- Inspected 25 files, backed up originals in tmp/source-originals.zip. See docs/contact.jpg and docs/sources.json.
- Read complete 21-page supplied PDF. Installed dependencies. Generated 6 clean plates using native ImageGen.
- Optics, atmosphere and UI built. B1–3 passed initial type check. Reviewed 1366 and 390 captures and revised detector/controls. Guided B3 Δxy 0.00103. C4 inversion has three roots at 8 km.
- B4 through C7 implemented. Production type check and build succeeded. First full-size scene reviews saved to tmp. Corrected chamber glare, sunset controls and scale transitions.
- All 13 numerical suites passed. Nine motion trials started using production output. Reviewed first round of scene screenshots. Wrote source manifest and scientific reference record.
- Corrected B1 to use a real ideal-index fixture and 41° transmitting shortcut. Repaired comparison, phone and spectrum labels. The test harness now waits for the first painted frame after Restart.
- Final npm run release passed 13/13 at the case-sensitive archive subpath. Node numerical assertions, type check, build, original hash comparison, ZIP extraction, font and slide decoding, WebGL recovery, fallback and 84 capture files verified. See RELEASE.md.
- Three 30 s runs per workload and three short rechecks recorded. Final listener, memory and touch checks passed. Local preview on 127.0.0.1:4173. No publication.

## Follow-up verification

- Made B4/B5 use one 3D antisolar cone, fixed shower and finite solar profile. Fixed branch choice, selection and blocked sightline reporting. Added checks for keyboard navigation to a below-horizon drop, family selection, dry coverage and return to the coast.
- Corrected stale hidden controls when navigating and label spacing in compact views. Tested Chrome at 200% in an isolated profile. All 39 layouts passed, with full-viewport images in docs/zoom. Reviewed the two-reflection diagram from 320 px to desktop.
- Rebuilt the local ZIP and retested the extraction on /lumina/. All 13 workflows passed with 88 standard screenshots. Rechecked the 25 source hashes, the match between ZIP and dist, 65 scene changes and touch emulation. No remote publication.
- Nine instrumented trials measured 58.20–59.97 compositor draws per second and 16.8 ms p95 callback spacing. The 20 draw gaps over 50 ms and the physical display limitation are documented in RELEASE.md.

## Guided classroom release

- Replaced the generic question with 13 controlled pairs. Added optional predictions, hints, paired readings, reveal, retry, printable results and explicit transfer into the live lesson.
- Corrected the emergence angle drawing, based detector picks on arriving light, and automated checks for dark pixels, blocked bands and finite prism hits.
- npm run release, review, integrity, endurance, zoom and classroom checks passed. The 13 new teaching sheets reproduce the measured observations in Lumina-Teacher-Notes.pdf. Rendered all pages with Poppler and reviewed them.
- Short recheck on index-EScEDYJ7.js recorded 59.85, 59.55 and 59.85 callbacks/s. Local preview remains on 127.0.0.1:4173 and publishing remains off.
- The three new prism trials passed the 20 ms callback p95 goal. See docs/prism-motion.json. A physical classroom screen remains unverified.

## V2
- Read all 28 rendered pages. Validated pre-V2 ZIP and original hashes, captured 13 baseline workflows. Confirmed Blender 5.3 and generated and inspected four additional photo plates.

- V2 ZIP inventory matches all 25 source SHA-256 values. Reviewed 520 GIF frames (docs/star-frames.jpg). Blender collimator exported successfully. Retained both Sound masters. Rejected the extremely quiet ambience tail. Auditioned the normalized intro and shore excerpts. Added aerial plate, reviewed at full size.

- V2 chamber, rainbow, viewer, audio, phase controls and scene wiring implemented. Preparing films and classroom QA.

- First V2 archive dvXs4i passed the original regression suite, media checks including 520-frame seeking and 13 films, and six Sun elevations. Review identified intermittent black ocean uploads, a collision in expanded detector view and opportunities for richer chamber materials.

- Archive 5WxVDa passed production regression, 129 settings at their limits, 16 cold starts, film/GIF, sound, all 39 zoom layouts, endurance and classroom pairs. Checked 13 revised A4 pages in docs/booklet.jpg. Long compositor run in progress.

- Wing B 30 s tests recorded 59.77–59.97 compositor draws/s. C1–C3 recorded 59.90–59.97. C3 heat now uses GPU remapping over an integrated angular field with a CPU fallback. New local review compares all 65 matched screens.

- V2 release checks complete. All 13 sustained compositor workloads finished with 59.77–59.97 draws/s. Report and comparison generated. VideoDecoder checked 1,872 timestamped VP8 frames. Verified all 65 screenshot pairs in docs/Review.html. Checkpoint and provenance updated.
