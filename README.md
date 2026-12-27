# Lumina Atelier 3.0

An interactive Grade 10 studio for prism optics, colour and the atmosphere. All 13 experiments share one local application. No login, service keys, analytics, remote image requests or publication steps.

## Run locally

Use a current Chrome or Edge with WebGL 2. The installed project and production build are ready. From PowerShell in this folder run

```powershell
npm run preview -- --host 127.0.0.1 --port 4173
```

Open [the studio](http://127.0.0.1:4173/). The first visit without a fragment presents B2. Direct links skip the intro. Serve the directory over HTTP because ES modules need a browser origin. The portable [release archive](Lumina-Atelier.zip) has index.html at its root. Extract into an empty folder and serve it with any local static HTTP server. Resource paths are relative.

## Demonstrate a lesson

Use the experiment name in the header for navigation. Drag across the stage or use the sliders, arrow keys or numeric boxes. On phones open All controls, then More controls for secondary settings. Choose Why? for the cause, deeper maths and classroom slides where available. Open Notebook for a printable labelled section. Compare locks A and B except the chosen setting. Compare variable freezes a fresh A at the current value. Restart restores the initial setup. Reset view returns to Experience. The slider icon opens classroom settings. Escape closes dialogs.

### Teaching tools

**Visual atlas** opens a full-window set for the selected lesson. Observation and Ray diagram record the current model. The supplementary class art is captioned where appropriate. Film gives a repeatable six-second example. Set playback speed or step through individual frames. The original GIF can be stepped through in Chrome and Edge. Other browsers may show the native animation without frame stepping.

Use a wheel, pinch, double-click or ± to zoom. Drag to pan. Left and right arrows change slides. Press 0 to fit the page, P for the pen, L for the laser, Z to undo and F to hide the controls. Tools restores the controls on touch screens. Escape or × returns to the experiment. Marks are temporary. The 1∶1 option maps each source pixel to one CSS pixel.

**Sound** starts muted. Use the speaker in the header or Classroom settings on a phone. Ambience, interaction effects and music have separate levels. Choosing Silent classroom mutes all channels. Reload always starts muted. To hold environmental animation while experimenting, use Freeze all motion in classroom settings. Reduced motion also suppresses camera easing. FPS shows the frame interval, rolling mean, renderer, quality, dimensions and JS heap where available. Automatic adjusts raster resolution. Battery, Balanced, High and Cinematic are manual options. The same model is used in all five modes.

**Prism orientation** changes the first prism, camera and detector. The incidence dial refers to AB. Turning past an edge can change the entrance face. Follow the face and angle beside the result. Free angle selects free rotation. Adjust the second element in B3 with rotation, air gap, slide and reversal. **Align prisms** returns to the matching fixture. **Sky settings** in B4 and B5 opens the shower, observer, cone section and aircraft view. In **Inspect drop**, drag across the stage to move the entry point. Teaching spread above 1× is a labelled magnification. B5 can show both drops at their respective stationary impacts. B6 cycles from the chamber to **Forest**, **Dusty room**, **Headlamps** and back. Switch **Camera** to examine the shaft.

Use **Sunset** or **Sunrise** to mirror a local clock offset and site. For C3, compare the desert and highway with the same heat and turn the wipe up to expose the unheated road. In C4, Reference overlays a geometric hull. In C5 and C6, **Telescope** keeps the same field for the point and the disc. Use More controls for the 64-region view. Drag across C7 to scrub the day. The Red sky preset starts near the western horizon.

### Run a guided comparison

Open **Guided question**. The class can predict the result or go straight to **Test both**. Two frozen observations use the same solver and scene as the experiment. Choose **Teacher reveal** for the explanation and **Print comparison** for a paper copy. **Try again** clears the prediction. **Return to lab** or Escape preserves the original settings. **Explore A** or **Explore B** loads that condition into the lab, paused for inspection.

For a whole class, the [13-page teacher booklet](Lumina-Teacher-Notes.pdf) has one page for each experiment. The booklet is a separate local file. The ZIP contains the interactive studio with its own per-trial print option.

| Deep link | One change to try | Observe |
|---|---|---|
| [B1](http://127.0.0.1:4173/#B1) | Normal incidence | The first face passes the ray straight. The exit bends it. |
| [B2](http://127.0.0.1:4173/#B2) | Narrowband or tap the screen strip | Isolate one wavelength. Follow colour carries its value into a new water-drop model. |
| [B3](http://127.0.0.1:4173/#B3) | Align prisms and then block blue | Inspect the central patch and the two edges under Why? |
| [B4](http://127.0.0.1:4173/#B4) | Raise the Sun to 50° | Watch the ordinary primary leave the visible sky. |
| [B5](http://127.0.0.1:4173/#B5) | Click each bow or use More controls to set Reflections and Around the bow. | Inspect the reflection count, return to the coast, then try Dry rain cover. |
| [B6](http://127.0.0.1:4173/#B6) | Clear both | Compare side and end signals. |
| [C1](http://127.0.0.1:4173/#C1) | Play 4×, then turn refraction off | The first rim disappears at the same time setting. |
| [C2](http://127.0.0.1:4173/#C2) | Rim contact | Compare the last rim with the geometric time. |
| [C3](http://127.0.0.1:4173/#C3) | No heat | The selected line now reaches the asphalt. |
| [C4](http://127.0.0.1:4173/#C4) | Inversion | Find the three paths to the 12 m mark. |
| [C5](http://127.0.0.1:4173/#C5) | Set turbulence to zero | The flux becomes constant. |
| [C6](http://127.0.0.1:4173/#C6) | Shrink the planet to 0″ | The traces agree. |
| [C7](http://127.0.0.1:4173/#C7) | At dusk, then Airless | Check the two spectra independently of refraction. |

## Develop and check

Tested with Node 26 on Windows. Node 24+ is recommended for native TypeScript module support in the test scripts. For a clean checkout use `npm ci` with the included lockfile. Browser checks use an installed Chrome via Playwright.

- `npm run dev -- --port 5174` starts the editable development version.
- `npm test` writes the numerical evidence. `npm run build` checks types and builds dist.
- `npm run release` runs the numerical suite, build, ZIP creation, extraction and case-sensitive /lumina/ browser verification. The script creates a fresh directory in tmp for each extraction.
- `npm run test:v2` checks rotated prisms, Fresnel power, angular projection, scatter response, inversion convergence, source averaging and single scattering.
- With the preview on port 4173, run `npm run verify:v2`, `node scripts/cold.mjs`, `node scripts/endurance.mjs` and `node scripts/integrity.mjs` for media, controls, texture loading, device interaction, repeated switching and archive hashes.
- `npm run measure` uses one 30-second motion window for each experiment. Use `node scripts/measure.mjs --high` for the discrete adapter run and `node scripts/performance-v3.mjs` to rebuild the V3 report.
- `npm run films` regenerates the local WebM sequences with WebCodecs. Run before building if a filmed experiment has changed. `node scripts/mix.mjs` recreates sound loops. `scripts/barrel.py` and `scripts/stage.py` run in Blender 5.3.1 to export geometry. The approved outputs are already in the project.
- `npm run classroom` uses dist to check the optional guided lessons with Playwright and regenerate Lumina-Teacher-Notes.pdf. The test writes docs/classroom.json and docs/trials.
- `node scripts/perf.mjs --prism` repeats just the three instrumented prism trials and writes docs/prism-motion.json.
- `npm run perf` runs nine warm production trials in headless Chrome, about five minutes. Keep the machine idle. It overwrites docs/performance.json.
- With the production preview on port 4173, `npm run zoom` tests native Chrome at 200% in a temporary profile. It writes docs/zoom.json and the full viewport captures in docs/zoom.
- `npm run compositor` records headless Chrome display submissions alongside callback timing for three 30-second trials per workload. See docs/compositor.json.
- `node scripts/review.cjs` makes review sheets from the captures. `node scripts/inspect.cjs` inventories the trusted original files. `node scripts/assets.cjs` prepares local derivatives. Existing derivatives are sufficient to build.
- The app loads images as needed and bundles the local fonts. Three.js is in the main bundle because the opening view uses it immediately. Vite prints a chunk-size advisory.

## Files

- [Before and after](docs/v3/Review.html) and [lesson checks](docs/lesson-checks.md)
- [Design decisions and alternatives](DESIGN_DECISIONS.md)
- [Motion measurements](PERFORMANCE_REPORT.md)
- [Evidence and limitations](RELEASE.md)
- [Model checks and sources](SCIENTIFIC_REFERENCES.md) and [acceptance gates](ACCEPTANCE_MATRIX.md)
- [Asset decisions](ASSET_MANIFEST.md) and [generation notes](docs/imagen.md)
- [Continuation checkpoint](RESUME.md)

Keep the source tree, input PDF, original imagery, scripts and documentation local. Only dist contents belong in the static package. Classroom settings use optional local storage. Experimental state is held per tab and resets on reload.

## Local review tools

Open [the V3 review](docs/v3/Review.html) with its sibling folders in place. Select an experiment and Experience, Trace, Compare, Phone or Interaction. The first four compare V2 and V3. Each image links to its full resolution capture. Interaction plays a five-second annotated recording. The local experiment link requires the preview server.

Run the checks below after a release. Use port 4173 for the preview. Run GPU timing separately with other graphics tests closed.

1. `node scripts/features-v3.mjs` checks Trace styles, orientation, camera positions, media, the discoveries, graphics settings and forced Canvas fallback.
2. `node scripts/touch-v3.mjs` checks seven touch viewports, three modes and the atlas.
3. `node scripts/record-v3.mjs` captures one control change per experiment. Add scene IDs to refresh just those files.
4. `node scripts/review-v3.mjs` and `node scripts/review-check.mjs` regenerate and check the local comparison, film decoding and playback duration.

For an offline classroom installation, extract the ZIP and use an HTTP server rooted at that folder. A local Python installation can run `python -m http.server 4173 --bind 127.0.0.1`. Keep the folder structure intact. To install under an existing static web server, copy the contents of dist into the desired subdirectory. Direct lesson links use hash routes. Serve WebM as video/webm, WebP as image/webp and JavaScript as text/javascript. No external service credentials are needed. No upload was performed.

For a portable report, open [Lumina-V3-Review.html](Lumina-V3-Review.html). The screenshots, magnified detail views and clips are embedded. Select **In detail** to see a scene-specific observation. No preview is needed until you open an experiment.

- `npm run check:v3` groups the feature, touch, cold-start and repeated-navigation passes.
- `npm run review:v3` refreshes the clips and both review viewers, then tests the embedded media.
- `npm run evidence:v3` checks the resulting evidence, source and package consistency. Run this last, after the release, classroom, mobile, zoom and review tests.
