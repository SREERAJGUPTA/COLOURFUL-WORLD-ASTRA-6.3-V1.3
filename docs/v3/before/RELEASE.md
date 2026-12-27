# Lumina Atelier 2.0 · local delivery

[Launch the production build](http://127.0.0.1:4173/) · [Static archive](Lumina-Atelier.zip) · [Teacher booklet](Lumina-Teacher-Notes.pdf) · [Visual comparison](docs/Review.html)

All 28 pages of the V2 brief were reviewed. The existing 13 hash routes remain in use. The static archive contains a root index.html, local fonts and resources with relative links. It was extracted to tmp/archive-5WxVDa and tested under a case-sensitive /lumina/ prefix. [Integrity checks](docs/integrity.json) matched each archive entry to the build and its extraction. The 25 original input hashes still match. Nothing was published or pushed remotely.

## What changed

- B1–B3 add a Blender collimator, physical orientation and paired positioning, live camera controls, a larger detector and separate Fresnel polarisation components.
- B4–B5 add a shaded water sphere, six ray displays, an optional teaching expansion, a synchronized pair, a cone section and an elevated observer. The solar-elevation investigation now includes a crown ruler.
- B6 has a photographic optical table, adjustable cells, six media, an angle-sensitive signal, particle motion and a forest observation.
- C1–C7 add a matched solar timeline, new dawn and evening environments, an illustrative Moon, animated water, desert and highway heat, a continuous inversion, pupil and disc averaging, and an interactive day with direct and scattered spectra.
- The high-resolution viewer has local observation and trace snapshots, selected source resources, a silent solver-rendered film for every lesson, temporary annotations and a presenter mode. The optional audio mixer begins muted.

## Evidence

| Area | Outcome |
|---|---|
| [Experiment comparison](docs/lesson-checks.md) | Per-lesson visual changes, science checks and timed interactions. |
| [Browser workflows](docs/browser.json) | 13 lesson changes, restarts, traces, steps, comparisons and notebooks. Seven widths from 320 to 1920 px. Keyboard, focus, history, fullscreen, missing asset, WebGL loss and recovery. |
| [Media and inputs](docs/v2.json) | 13 videos decoded, played, paused, stepped and sought. Controls preserved across slides. GIF decoder recognized all 520 frames. Audio stays muted until enabled. A separate [frame audit](docs/films.json) decoded all 1,872 frames, checked presentation times and tested the 65 pairs in the local comparison viewer. |
| [Controls and textures](docs/cold.json) | 129 fields exercised at both extremes. Sixteen cold-load observations of C1, C2, C4 and C7 without the black sky or sea defect. |
| [Classroom](docs/classroom.json) | 13 paired observations, answer reveal, recovery and transfer to the running lab. Teacher notes have [13 reviewed pages](docs/booklet.jpg). |
| [Accessibility checks](docs/zoom.json) | 39 native Chrome 200% layouts, with stage and first setting inside the viewport. Phone and tablet sizes are simulated. |
| [Numerical checks](PHYSICS_VALIDATION.md) | Default and boundary fixtures, cross-checks against trigonometric and integral forms, and declared limits of the approximations. |
| [Frame timing](PERFORMANCE_REPORT.md) | Chrome compositor and callback samples. Physical display presentation and audio playback in a real classroom remain unmeasured. |

## Scope and limitations

The browser needs local HTTP serving, as described in [README](README.md). The complete archive is 51,599,005 bytes versus 2,024,427 for the saved baseline. Most of the increase is tutorial media. The application loads individual films on selection. Vite reports a main chunk advisory because Three.js and the opening apparatus are included immediately.

Production and automation used the installed Chrome on Windows. Other browsers can differ in GIF controls, fullscreen handling, WebM playback and acceleration. Without WebGL, the scientific view is available and environmental materials are simpler. The measurement model, illustrative atmosphere, intentionally slowed rays and scaled diagrams are described in [scientific validation](PHYSICS_VALIDATION.md). [Design decisions](DESIGN_DECISIONS.md) and [asset provenance](ASSET_MANIFEST.md) record choices and alternatives.
