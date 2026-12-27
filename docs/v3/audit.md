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

## Final audit trail

The public V1.2 and Auris Atelier landing pages were reachable through Chrome after the web reader failed. The local build supplied the comparison baseline so each before image has the same experiment and viewport as its V3 counterpart. Source art remained local. The source inventory and SHA-256 values are recorded in [sources.json](../sources.json). New ImageGen assets are listed in [images.json](images.json).

Testing exposed a cold-view timing race in mobile verification and lower frame rates during two discrete-GPU drags. The recording harness now queries the active control on each frame, and touch checks wait for the selected scene. The glass mesh and detector now reuse bounded geometry and spectral data. An edge case uncovered in the sweep distinguishes incidence at face CA from the dial reading at face AB. See [the comparison](Review.html), [gate status](../../ACCEPTANCE_MATRIX.md) and [decision journal](../../DESIGN_DECISIONS.md).
