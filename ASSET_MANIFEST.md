# Lumina Atelier 3.0 · artwork and provenance

## Additions in V3

The eight plates below came from native ImageGen using independent scene prompts. [Full prompts, dimensions and derivative byte counts](docs/v3/images.json) accompany the unmodified PNGs. WebP quality is 92 at source dimensions. The plates supply materials, textures and scenery. Their pixels do not determine the measured light paths. The separate 25-file source inventory below retains full names and extensions. See the teaching resources table for the final atlas placements, including slides initially retained for reference.

| Preserved native file | Local derivative | Pixels | Scene |
|---|---|---|---|
| assets/generated/optics.png | public/optics.webp | 1942 × 809 | B1–3 · Daylit bench and reflection environment for the optical apparatus. |
| assets/generated/summit.png | public/summit.webp | 1938 × 811 | C5–6 · Observatory ridge under the live star and planet fields. |
| assets/generated/shower.png | public/shower.webp | 1942 × 809 | B4–5 · Storm coast. Live rainfall, bow direction and wave shading. |
| assets/generated/library.png | public/library.webp | 1942 × 809 | B6 · Room. Floating dust and light shaft respond to concentration. |
| assets/generated/motor.png | public/motor.webp | 1942 × 809 | B6 · Fog. Both headlamps and their scattering added in the renderer. |
| assets/generated/gyre.png | public/gyre.webp | 1774 × 887 | C1, C2, C7 · Synthetic ocean map wrapped onto the Earth cutaway. |
| assets/generated/belts.png | public/belts.webp | 1774 × 887 | C6 · Telescope gas giant. The finite source sets its diameter. |
| assets/generated/strait.png | public/strait.webp | 1942 × 809 | C4 · Open-water horizon anchored at 507.5 / 809. The hull is sampled separately by ray height. |

The bench, shower and observatory replace the earlier atelier, coast and night backgrounds in the live scenes. The original calm sea remains for solar lessons. C4 uses the new strait and the isolated vessel. Older provenance is retained below. Each V3 plate was checked at source size. See [scene captures](docs/screens) and [detail views](docs/v3/features).

- Blender 5.3.1 · scripts/stage.py builds assets/generated/goniometer.blend and src/goniometer.json. The polished, graduated mount in B1–B3 uses the exported mesh with the existing collimator. No Blender installation is needed at runtime.
- Native Sound · assets/sound/music-6s-b5fd503f4180.wav and assets/sound/music-6s-b5fd503f4180.dat. scripts/detent.mjs crops 155 ms at 0.575 s and prepares public/detent.wav for optical control feedback.
- Native Sound · assets/sound/music-18s-7f43c8347efb.wav and assets/sound/music-18s-7f43c8347efb.dat. scripts/shower.mjs prepares a 17 s crossfaded public/rain.wav for B4 and B5. The two new clips use mono 24 kHz PCM. Sound requires an explicit gesture each visit. Ambience, music and interaction levels are separate.
- The 13 packaged films and posters listed below were re-rendered with V3. Chrome WebCodecs encoded local model frames. There was no native video generator. In addition, scripts/record-v3.mjs produces the 13 separate five-second parameter recordings in [the review viewer](docs/v3/Review.html). Those are evidence files outside the application.

## Owner collection

Recursive inventory found 25 files with 25 distinct case-insensitive basenames. The two pairs with matching preview hashes are noted below. Full paths, including extensions, are the keys. See [numbered review](docs/contact.jpg) and [metadata and SHA-256](docs/sources.json). PNGs are opaque. SVGs contain embedded art, some with raster backgrounds. These are composed teaching slides with fixed light and annotations. They inform the lessons and seven are reproduced in optional classroom notes, separate from every live observation. No source file was changed.

| No. | Original and size | Decision and placement | Derivative and proof |
|---|---|---|---|
| 1 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_214051_0000.png` · 6000×3375 | B1 • Red laser and labelled refraction. Use the two-face construction in the notebook. Angles are schematic. | Direct supplemental use · public/study-1.webp · Why? → Class slide, src/lessons.ts |
| 2 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_214129_0000.png` · 6000×3375 | B2 • Dark glass, ordered fan and terms. Static illustration for checking the relative deviation, without using the painted fan as a detector. | Direct supplemental use · public/study-2.webp · Why? → Class slide, src/lessons.ts |
| 3 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_214208_0000.svg` · 1920×1080 | B2 • Waves beside a prism. Embedded raster spectrum and labels inform sample order. Frequency is constant through the boundary. | Style reference only |
| 4 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_214424_0000.svg` · 1920×1080 | B3 • Three prisms and a multiple-choice question. The finite two-prism challenge replaces the fixed answer. | Style reference only |
| 5 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_214734_0000.svg` · 1920×1080 | B3 • Same rendered slide as 04. Keep the separate original. | Style reference only |
| 6 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_214855_0000.svg` · 1920×1080 | B4 • Drop path with classroom text. Replace pointed silhouette by a sphere and distinguish partial reflection. | Style reference only |
| 7 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_214918_0000.svg` · 1920×1080 | B4 • Sun and observer with two drops. Preserve idea of different sightlines, remove fixed rays. | Style reference only |
| 8 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_214939_0000.svg` · 1920×1080 | B4/B5 • Observer and spherical section. Use as primary-family reference, pair with live normals and secondary trace. | Direct supplemental use · public/study-8.webp · Why? → Class slide, src/lessons.ts |
| 9 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_215010_0000.svg` · 1920×1080 | B4 • Circular bow from aircraft. Valuable scale reference. Aircraft view differs from sea-level geometry. | Style reference only |
| 10 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_215052_0000.svg` · 1920×1080 | B5 • Reflection count comparison. Teardrop silhouette would distort stationary angles. | Style reference only |
| 11 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_215120_0000.svg` · 960×540 | B5 • Nested bands and different drops. Redraw as cones with an eye-dependent rain mask. | Style reference only |
| 12 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_215236_0000.svg` · 960×540 | B4 • Fogbow, circumhorizontal arc and moonbow. Different regimes outside this investigation. | Unsuitable for live scene |
| 13 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_215253_0000.svg` · 1920×1080 | B6 • Magnified airborne particles. Avoid implying molecular air is always a colloid. | Style reference only |
| 14 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_215334_0000.svg` · 1920×1080 | C7 • Blue sky plot. Replace simplified curve by two detector spectra. | Style reference only |
| 15 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_215436_0000.svg` · 1920×1080 | C7 • Underwater divers and colour attenuation. Water absorption is outside scope. | Unsuitable for live scene |
| 16 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_215509_0000.svg` · 1920×1080 | C7 • Sea colour cartoon. Water absorption is distinct from sky scattering. | Unsuitable for live scene |
| 17 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_215527_0000.svg` · 1920×1080 | B6 • Milk and water demonstration. Useful transfer from lamp and equal cells to a classroom vessel. The particle inset is enlarged. | Direct supplemental use · public/study-17.webp · Why? → Class slide, src/lessons.ts |
| 18 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_221024_0000.svg` · 1920×1080 | B6 • Same rendered milk slide as 17. Preserve both filenames. | Style reference only |
| 19 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_221050_0000.png` · 6000×3375 | C7 • Sun paths. Separate changes in position and colour with controls. | Style reference only |
| 20 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_221137_0000.png` · 6000×3375 | C4 • Labelled lifted ship. Fixed image height and arrows cannot produce a folded ray map. | Style reference only |
| 21 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_221217_0000.png` · 6000×3375 | C1/C2 • Paired horizons. Good comparison of apparent and true positions. The geometry is exaggerated. | Direct supplemental use · public/study-21.webp · Why? → Class slide, src/lessons.ts |
| 22 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_221238_0000.png` · 6000×3375 | C1/C2 • Two-minute rule. Use the event clock to avoid implying a constant timing difference. | Style reference only |
| 23 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_221300_0000.png` · 6000×3375 | C5 • Atmospheric layers. A moving point alone cannot establish flux changes. | Style reference only |
| 24 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_221316_0000.png` · 6000×3375 | C6 • Point and extended sources. Correct the categorical title with the notebook caveat about residual twinkling. | Direct supplemental use · public/study-24.webp · Why? → Class slide, src/lessons.ts |
| 25 | `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_221435_0000.gif` · 540×960 | C5 • Moving air and enlarged star. Retain only a still in the notebook to respect reduced motion. Brightness comes from the field model. | Direct supplemental use · public/study-25.webp · Why? → Class slide, src/lessons.ts |

## Historical native ImageGen plates

See [complete generation prompts](docs/imagen.md). Independent text prompts only. No owner file was sent as conditioning. All generated originals were reviewed at native output. scripts/assets.cjs exports quality 92 WebP. Scene backgrounds use proportional cover and horizon anchors. Review the corresponding ID captures in docs/screens.

- `assets/generated/atelier.png` → `public/atelier.webp` B1–B3 • porcelain worktop, anchored near 65%. Keep the branch outside the aperture.
- `assets/generated/coast.png` → `public/coast.webp` B4–B5 • rain and sea, horizon 69.3% mapped to 75.4%. Reflected and refracted coastal environment in the V2 inspector.
- `assets/generated/road.png` → `public/road.webp` C3 • dry centre-line road, 50% vanishing point. Sky sampled in turning strips.
- `assets/generated/sea.png` → `public/sea.webp` C1/C2/C7 • level sea at 58.4%. Solar sky and sea tint composited live. C4 now uses strait.webp.
- `assets/generated/ship.png` Rejected. A checkerboard filled the RGB pixels. Retained outside the build.
- `assets/generated/vessel.png` → `public/vessel.webp` C4 • green key, suppress edge spill, trim, reduce to 1200 px. Sample hull rows by ray height and orientation.
- `assets/generated/night.png` → `public/night.webp` C5/C6 • empty ridge anchored at 76%. Sources and photometry rendered live.

## Live and licensed work

The logo is an original five-petal vector. Three.js constructs bevelled glass, mounts, lamp, screen, cells and sphere. Canvas draws geometry, radiance, scale markings and the diagrams. Inter and Lora Latin variable subsets are bundled locally from Fontsource. Interface symbols come from Lucide. See public/licenses.txt. No remote assets.

## V2 · local audit and placement

The 25 file hashes from assets/source match all 25 images in the companion ZIP. The additional PDF is the original brief. There is no separate source video. See [the inventory](docs/sources.json), [contact sheet](docs/contact.jpg) and [520-frame contact sheet](docs/star-frames.jpg). Keep each path with its extension even when a visual is duplicated. This section supersedes earlier placement decisions for teaching resources. All originals remain in place. Filenames below are relative to this project.

### Teaching resources

The first two resources for each experiment are new 2560 × 1280 snapshots rendered on demand from the current experiment. They preserve the exact class conditions and provide a measured alternative to a source diagram. No illustrated ray is used as simulation input. The following additional material opens in View Slides. The SVG files are self-contained slide containers with embedded raster content. Their vector elements scale, while their embedded images retain native resolution.

| Full source path | Packaged resource | Placement and treatment |
|---|---|---|
| `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_214051_0000.png` | `public/class-1.webp` | B1 · Full-size WebP at quality 93. Original resolution preserved. |
| `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_214129_0000.png` | `public/class-2.webp` | B2 · Full-size WebP at quality 93. Original resolution preserved. |
| `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_214424_0000.svg` | `public/class-4.svg` | B3 · Inspected SVG preserved at native resolution. Caption distinguishes the schematic from measurements. |
| `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_214939_0000.svg` | `public/class-8.svg` | B4, B5 · Inspected SVG preserved at native resolution. Caption distinguishes the schematic from measurements. |
| `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_215527_0000.svg` | `public/class-17.svg` | B6 · Inspected SVG preserved at native resolution. Caption distinguishes the schematic from measurements. |
| `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_221217_0000.png` | `public/class-21.webp` | C1, C2 · Full-size WebP at quality 93. Original resolution preserved. |
| `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_221316_0000.png` | `public/class-24.webp` | C5, C6 · Full-size WebP at quality 93. Original resolution preserved. |
| `assets/source/HUMAN EYE AND COLOURFUL WORLD_20261226_221435_0000.gif` | `public/star-cycle.gif` | C5, C6 · Full original sequence and native frame decoder. Browsers without ImageDecoder display the animated image. |

### Native ImageGen

All six new clean plates were checked at full size and in the running scenes. See [original file IDs and prompts](docs/v2-images.json). The photographed atmosphere is a texture reference. Angles and apparent features come from runtime projections.

| Preserved original | Packaged image | Use and treatment |
|---|---|---|
| assets/generated/dawn.png | public/dawn.webp | C1, C2 Moon, C7 rising. Horizon at 537/887. Shader varies illumination, drift and reflections. |
| assets/generated/evening.png | public/evening.webp | C2 and C7 setting. Horizon at 563/887. All solar discs are computed. |
| assets/generated/desert.png | public/desert.webp | C3 second landscape. Horizon at 412/887. The heat field remaps turning rays. |
| assets/generated/forest.png | public/forest.webp | B6 canopy gap at 27%, 13%. Beam colours and visibility depend on the chamber. |
| assets/generated/aerial.png | public/aerial.webp | B4 and B5 full-circle field. Azimuthal angular projection, independent ring geometry. |
| assets/generated/table.png | public/table.webp | B6 dark optical bench. Clean plate under cached 3D cells and their contact shadows. |

WebP quality 91 for landscape plates and 93 for the table. No built-in optical overlays.

### Geometry, sound and films

Blender 5.3.1 generated assets/generated/Collimator.blend from scripts/barrel.py. The indexed position and triangle arrays in src/barrel.json feed Three.js and are shared across B1–B3 and B6. Steel, brass, darkened metal and an illuminated window share the same optical exit origin.

Native Sound generated assets/sound/music-40s-cad1887cdd38.wav and its .dat companion, plus assets/sound/music-48s-00c2fb64640b.wav and its .dat companion. The 40-second original instrumental became public/sakura.wav, a 39-second crossfaded loop. Only the first 12 seconds of the second take were used in public/shore.wav, an 11-second coastal loop for C1, C2, C4 and C7. The remainder was too quiet for reliable normalization. scripts/mix.mjs creates 24 kHz mono editions. Laboratory hush, dry wind and night insects are seeded filtered Web Audio effects in src/sound.ts. V3 always starts muted.

All films are silent. scripts/films.mjs renders deterministic frames with the project solvers and encodes VP8 locally using Chrome WebCodecs. Each has 144 frames in six seconds, one keyframe per second, and a WebP poster. A six-second film is an accelerated or slowed study, independent of the duration of an experiment.

| Experiment | Local film | Poster | Study |
|---|---|---|---|
| B1 | public/motion-B1.webm | public/motion-B1.webp | Incidence sweep |
| B2 | public/motion-B2.webm | public/motion-B2.webp | Wavelength sweep |
| B3 | public/motion-B3.webm | public/motion-B3.webp | Approach alignment |
| B4 | public/motion-B4.webm | public/motion-B4.webp | Primary ray |
| B5 | public/motion-B5.webm | public/motion-B5.webp | Secondary ray |
| B6 | public/motion-B6.webm | public/motion-B6.webp | Raise concentration |
| C1 | public/motion-C1.webm | public/motion-C1.webp | Rising limb |
| C2 | public/motion-C2.webm | public/motion-C2.webp | Setting limb |
| C3 | public/motion-C3.webm | public/motion-C3.webp | Increase heating |
| C4 | public/motion-C4.webm | public/motion-C4.webp | Build inversion |
| C5 | public/motion-C5.webm | public/motion-C5.webp | Point source |
| C6 | public/motion-C6.webm | public/motion-C6.webp | Matched disc comparison |
| C7 | public/motion-C7.webm | public/motion-C7.webp | Twilight to twilight |
