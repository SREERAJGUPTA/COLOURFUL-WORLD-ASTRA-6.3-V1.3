# Lumina Atelier 3.0 · local release

[Open the lab](http://127.0.0.1:4173/#B2) · [Portable visual review](Lumina-V3-Review.html) · [Teacher notes](Lumina-Teacher-Notes.pdf) · [Local static build](Lumina-Atelier.zip)

## Start and inspect

In the project folder run `npm run preview -- --host 127.0.0.1 --port 4173`. The default lesson is B2. Select the lesson name to explore both wings. The optional introduction is skippable. Open the review file in Chrome to compare the previous and current versions without a server. Its live links use the local preview. To install the interactive studio on an existing classroom server, extract the ZIP into an empty directory served over HTTP. Both root and subfolder paths are supported. See [setup and test commands](README.md). Nothing has been published remotely.

## Explore the changes

| Experiment | Classroom move | Observe |
|---|---|---|
| [B1](http://127.0.0.1:4173/#B1) | Switch between Apex up and Inverted at 50°. | The entrance normal and the direction of deviation reverse with the assembly. At the corner, the readout flags an unresolved exit. |
| [B2](http://127.0.0.1:4173/#B2) | Inspect the screen, follow a colour and narrow the source. | The spectral footprint and the selected wavelength share the same ray model. |
| [B3](http://127.0.0.1:4173/#B3) | Align prisms and then remove blue. | Parallel directions and complete spectral overlap are different tests. |
| [B4](http://127.0.0.1:4173/#B4) | Raise the Sun to 50°, then return to 10° and inspect the drop. | The sea-level bow disappears, then returns. Switch the labelled spread to 1× for true internal angles. |
| [B5](http://127.0.0.1:4173/#B5) | Compare stationary paths and their intensities. | The second internal reflection reverses the order and reduces the exiting power. |
| [B6](http://127.0.0.1:4173/#B6) | Change concentration, orbit the chamber, then cycle through the forest, dusty room and headlamps. | The side detector and direct transmission change together. |
| [C1](http://127.0.0.1:4173/#C1) | Advance one second at a time near first contact. | The rim crosses while the geometric centre is still below the horizon. |
| [C2](http://127.0.0.1:4173/#C2) | Compare the true marker with the last visible rim. | Refraction prolongs visibility, with a different delay at other latitudes. |
| [C3](http://127.0.0.1:4173/#C3) | Change surface contrast and move the reference wipe. | Sky appears below the direct line of sight when a ray turns. |
| [C4](http://127.0.0.1:4173/#C4) | Try Inversion, binoculars and the comparison wipe. | One container can appear at three directions, with the middle image reversed. |
| [C5](http://127.0.0.1:4173/#C5) | Replay a seed, then remove the atmosphere. | Received flux varies even though the source is constant. |
| [C6](http://127.0.0.1:4173/#C6) | Open the telescope and grow the disc from 0″ to 60″. | Under matched conditions the extended source fluctuates less. |
| [C7](http://127.0.0.1:4173/#C7) | Drag the Sun into twilight and compare the two spectra. | The water, horizon and direct and scattered light change continuously. |

Trace style offers Scientific cutaway, Live scene & rays, Split view, Magnified inspection and Simplified diagram. The model stays active in each. Use Visual atlas to magnify or annotate a frame. Guided question supplies a prediction, a paired test and a teacher reveal.

## Four optional discoveries

1. Select the blossom in the header to open [Inside the Atelier](docs/v3/features/signature.jpg).
2. In B3 choose Align prisms, then Prism orientation and magnify the detector. Compare the [three samples](docs/v3/features/B3-recovered.jpg).
3. In B4 open Sky settings and choose the aircraft viewpoint for the [complete circle](docs/v3/features/B4-circle.jpg).
4. In C5 choose Air off to see the [unperturbed field](docs/v3/features/C5-airless.jpg) and a flat light curve.

## Source, verification and limits

- [Evidence register](ACCEPTANCE_MATRIX.md), [scientific checks](SCIENTIFIC_REFERENCES.md), [motion report](PERFORMANCE_REPORT.md) and [design choices with alternatives](DESIGN_DECISIONS.md).
- [Asset inventory](ASSET_MANIFEST.md) covers the unchanged 25 supplied files, eight V3 ImageGen plates, Blender geometry, two additional Sound recordings and their derivatives. The apparatus click, rain, sea and original music are opt-in. A native video generator was unavailable. All 13 silent VP8 studies use the running optical model. Their 24 fps playback rate is independent of live rendering.
- [Integrity](docs/integrity.json) records the SHA-256 digest, byte count, extraction path and entry list. The ZIP contains only the static application, including local media and fonts. Documentation, development sources, originals, review clips and teacher booklet remain outside the application ZIP.
- Browser tests used Windows Chrome, including emulated touch and an actual Chrome 200% zoom change. No physical phone, Apple browser, classroom projector, screen reader or student group was available for field validation. The presentation has no autoplay sound. GIF stepping depends on ImageDecoder. A missing graphics context uses a lighter Canvas path.
- The apparatus uses a principal-plane solution. The droplet is spherical. Air profiles, star field and atmosphere are educational models. In the cutaways, distances can be enlarged for readability. Screen exposure is illustrative. Read the numbers for quantitative comparisons.
- The entry bundle includes Three.js because the opening view immediately uses the optical bench. Vite reports a size advisory. Cold startup on a slow network and full-resolution Cinematic performance have no cross-device guarantee.

### Bench retest

The first High pass exposed two slow prism drags. Reusing the bevelled geometry and recently solved spectra kept the detector resolution intact. The High retests maintained at least 58 FPS in every 120-frame window on the GTX 1050 Ti at 1366 × 768. The Intel UHD 630 averaged 59.70 and 59.97 FPS over 30 seconds in Automatic, with some B2 windows below 58 FPS. See [the timing report](PERFORMANCE_REPORT.md) for the original runs, Intel results and limitations. [The evidence summary](docs/v3/evidence.json) links the archive digest with the tested entry, control coverage and frame counts.
