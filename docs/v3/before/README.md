# Lumina Atelier 2.0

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

**View Slides** opens a full-window set for the selected lesson. Observation and Ray diagram record the current model. The supplementary class art is captioned where appropriate. Film gives a repeatable six-second example. Set playback speed or step through individual frames. The original GIF can be stepped through in Chrome and Edge. Other browsers may show the native animation without frame stepping.

Use a wheel, pinch, double-click or ± to zoom. Drag to pan. Left and right arrows change slides. Press 0 to fit the page, P for the pen, L for the laser, Z to undo and F to hide the controls. Tools restores the controls on touch screens. Escape or × returns to the experiment. Marks are temporary. The 1∶1 option maps each source pixel to one CSS pixel.

**Sound** starts muted. Use the speaker in the header or Classroom settings on a phone. Ambience and music have independent levels. Choosing Silent classroom mutes both. To hold environmental animation while experimenting, use Freeze all motion in classroom settings. Reduced motion also suppresses camera easing. The Performance setting lowers raster resolution and retains the physical calculations.

**Position** changes the first prism, camera and detector. Free angle selects free rotation. Adjust the second element in B3 with rotation, air gap, slide and reversal. **Align prisms** returns to the matching fixture. **Sky settings** in B4 and B5 opens the shower, observer, cone section and aircraft view. In **Inspect drop**, drag across the stage to move the entry point. Teaching spread above 1× is a labelled magnification. B5 can show both drops at their respective stationary impacts. **Forest** in B6 shares the chamber wavelength and concentration settings.

Use **Sunset** or **Sunrise** to mirror a local clock offset and site. For C3, compare the desert and highway with the same heat and turn the wipe up to expose the unheated road. In C4, Reference overlays a geometric hull. In C6, **Inspect planet** opens the 64-region view. Drag across C7 to scrub the day. The Red sky preset starts near the western horizon.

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
- `npm run measure` uses one 30-second motion window for each experiment. Run `node scripts/report.mjs` afterwards to refresh the motion report and saved comparison.
- `npm run films` regenerates the local WebM sequences with WebCodecs. Run before building if a filmed experiment has changed. `node scripts/mix.mjs` recreates sound loops. `scripts/barrel.py` runs in Blender 5.3.1 to export geometry. The approved outputs are already in the project.
- `npm run classroom` uses dist to check the optional guided lessons with Playwright and regenerate Lumina-Teacher-Notes.pdf. The test writes docs/classroom.json and docs/trials.
- `node scripts/perf.mjs --prism` repeats just the three instrumented prism trials and writes docs/prism-motion.json.
- `npm run perf` runs nine warm production trials in headless Chrome, about five minutes. Keep the machine idle. It overwrites docs/performance.json.
- With the production preview on port 4173, `npm run zoom` tests native Chrome at 200% in a temporary profile. It writes docs/zoom.json and the full viewport captures in docs/zoom.
- `npm run compositor` records headless Chrome display submissions alongside callback timing for three 30-second trials per workload. See docs/compositor.json.
- `node scripts/review.cjs` makes review sheets from the captures. `node scripts/inspect.cjs` inventories the trusted original files. `node scripts/assets.cjs` prepares local derivatives. Existing derivatives are sufficient to build.
- The app loads images as needed and bundles the local fonts. Three.js is in the main bundle because the opening view uses it immediately. Vite prints a chunk-size advisory.

## Files

- [Before and after](docs/Review.html) and [lesson checks](docs/lesson-checks.md)
- [Design decisions and alternatives](DESIGN_DECISIONS.md)
- [Motion measurements](PERFORMANCE_REPORT.md)
- [Evidence and limitations](RELEASE.md)
- [Model checks and sources](PHYSICS_VALIDATION.md)
- [Asset decisions](ASSET_MANIFEST.md) and [generation notes](docs/imagen.md)
- [Continuation checkpoint](RESUME.md)

Keep the source tree, input PDF, original imagery, scripts and documentation local. Only dist contents belong in the static package. Classroom settings use optional local storage. Experimental state is held per tab and resets on reload.

## Local review tools

Open [Review.html](docs/Review.html) directly while keeping its sibling folders in place. Drag the plum divider or use Original, Split and V2. Each selected pair shows one recorded state. For independent verification, run `node scripts/audit-frames.mjs` with the local preview running after generating the report. The test checks VP8 decoding, timestamps, frame content and all capture pairs.
