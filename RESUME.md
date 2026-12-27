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
