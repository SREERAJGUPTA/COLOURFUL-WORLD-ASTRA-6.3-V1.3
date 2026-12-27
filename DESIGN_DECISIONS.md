# Lumina Atelier · design decisions

[Jump to the V3 journal](#v3--working-journal)

## V2 · retained decisions

The brief specifies the Sakura setting, 13 experiments, photorealism, scientifically linked controls, slides, sound, animation and measured performance. The choices below are implementation decisions. Each can be changed independently unless otherwise marked.

| Problem | Choice and visible reason | Alternatives and trade-offs | Learning, appearance and runtime | Reversal |
|---|---|---|---|---|
| 01 · Continuity | Keep Inter, Lora, warm paper, plum and teal. Keep one large stage. The previous layout fits the classroom screen. | A dark control deck would increase contrast at night but make the bench heavier. A sidebar would cut optical path length. | The question stays prominent. No new fonts or layout shift. | CSS tokens and main grid |
| 02 · Scenery | Different dawn and evening photographs, a dry desert vanishing point and a shaded forest. The Sun, rainbow, mirage and scattering are excluded from generated plates. | Stock footage would include baked lighting. Pure procedural skies make cloud texture expensive. | The model can move the visible phenomena independently over detailed scenery. Four local WebPs load per scene. | Swap named plates and calibrate horizon |
| 03 · Evidence | Keep a snapshot of the last ZIP and 88 baseline captures. | Overwriting would save disk space but lose visual comparison. | Enables side-by-side regression review with no production cost. | Local docs/baseline only |
| 04 · Apparatus | Turned black collimator, restrained brass and brushed-steel focus rings, Blender geometry and a warm key with cool rim. | Smooth cylinders were cheaper but hard to recognise. A full lab render would fix the viewpoint. | Reusable indexed buffers and a live orbit retain exact alignment. | scripts/barrel.py and studio.ts |
| 05 · Drop | Coast reflected and refracted on a spherical shell, with restrained white specular highlights. | The washed-out single-ray panel hid dispersion. An irregular splash would compromise spherical optics. | Cache a shaded drop per order. Spectral paths remain live. | micro.ts, studio.ts |
| 06 · Inspection | Start with a 1× continuous spectrum. Offer a clearly marked angular expansion and a paired view at each stationary impact. | Seven samples are simpler but imply gaps. Magnifying by default would teach the wrong angles. | Separate display transform, raw readings and synchronized probe. | dropTools, displayRay |
| 07 · Aircraft | Centre the complete ring on the antisolar direction. Model drops one kilometre away around an observer at 2 km. | A flat extension of the shore would show rain below ground. A flight simulator adds navigation overhead. | A clean aerial texture and angular projection keep the whole ring legible. | rain.ts, micro.ts |
| 08 · Audio | Start muted. Crossfade a shore recording or room-specific filtered noise under a separate quiet instrumental loop. | Continuous autoplay interrupts teaching. A single ambience sounded implausible indoors. | Retain only the audible part of the generated field track. Decode on demand and fade previous voices. | scripts/mix.mjs and sound.ts |
| 09 · Slides | Near-black surround, rose selection, a model snapshot before source art. | A bright border reduces contrast on projectors. A separate window risks losing the class position. | Local overlay uses native resolution, reversible annotations and no persistent copies. | viewer.ts and viewer.css |
| 10 · Motion | Interruptible short camera easing, with selective blur confined to the glass intro. | Full-screen blur obscures scientific edges. Long transitions slow repeated demonstrations. | Global freeze and reduced motion protect classroom control. | main.ts and studio.ts |
| 11 · Film | Six seconds of 1280 × 640 VP8 at 24 fps, with keyframes every second. | A remote video generator would complicate frame-level optical checks. GIF would limit colours and seeking. | Local WebCodecs renders 144 procedural frames per experiment. WebM loads only when selected. | scripts/films.mjs |
| 12 · Classroom controls | Move advanced controls alongside the image on wide displays, retain a sheet on narrow ones. | A centre modal concealed prism orientation and the drop’s colour spread. An always-open rail consumes the stage. | Students can see the result during adjustments. Only a resize on opening and closing. | viewer.css |
| 13 · Chamber | Dark brushed table, gently lit cell rims, transparent liquid fill, separate aluminium saddles. | A plain gradient kept the labels crisp but apparatus appeared suspended. A finished laboratory photograph would fix path lengths. | Contact shadows anchor the real-time vessels. Three cached renders limit redraws. | table.webp and studio.ts |
| 14 · Fresnel power | Track both polarisations to the last interface. | Averaging at each bounce is simpler but discards polarisation introduced by the previous face. | Corrects the reading and relative brightness. Two scalar products per interface. | light.ts, regenerate teaching films and notes after edits |
| 15 · Timing | Cache the environment separately from each drop and run the heat shimmer on a small GPU surface. | Re-rendering a whole magnified scene raised the frame cost. CPU sampling alone missed 60 FPS during the highway smoke test. | Optical trajectories retain full precision. A bilinear CPU path remains for devices without WebGL. | micro.ts, heat.ts |
| 16 · Coastal motion | Keep water animated while the clock waits at an event. Freeze all motion holds both. | Advancing time automatically can skip a fleeting contact. A still sea made sunrise look static. | Students can inspect the rim indefinitely. Shader work continues until frozen or hidden. | main.ts, ocean.ts |
| 17 · Star classroom | Matched means, teal and amber with solid and dashed curves, visible disc sectors, fixed position. | Moving sprites make position look like flux. Independent weather would weaken the comparison. | A six-second shared field and 64 equal areas expose averaging. Cached spatial weights keep the graph inexpensive. | skymodel.ts, atmosphere.ts |
| 18 · Solar timeline | Mirror the same geometrical offset between east and west. Use a magnified rim and a separate wide lens. | Separate lesson timelines were simpler to code. A fixed wide lens made first contact hard to see. | Preserves context across views and makes the visibility threshold readable. Disc projection costs little. | solarCoast.ts, main.ts |
| 19 · Daylight | Continuous colour and a compressed day arc, with separate direct and sky exposures. | Discrete noon and dusk photographs change abruptly. One gain hides the much weaker scattered spectrum. | The arc emphasizes altitude. Simultaneous spectra show why the colours differ. Numerical sampling remains fixed across quality levels. | solarCoast.ts, skymodel.ts |
| 20 · Source slides | Keep schematic art in an explicitly captioned reference role. Redraw a diagram from the current solver for every lesson. | Reusing a fixed slide is fast but its arrows cannot track the controls. Removing the originals loses a useful classroom comparison. | SVG containers retain embedded resolution. Decoding is deferred until viewing. | viewer.ts, ASSET_MANIFEST.md |
| 21 · Review | Deliver a local before-and-after slider alongside fixed contact sheets. | Two separate screenshot folders are easy to generate but awkward to compare at the same scale. A video walkthrough fixes the review order. | Five paired captures per lesson open at their recorded dimensions. There is no code or asset overhead in the classroom package. | docs/Review.html and scripts/report.mjs |
| 22 · Delivery | Keep the complete media library in the local static archive and only load films on selection. | Streaming from a remote host saves ZIP space but depends on connectivity. Aggressive resizing reduces slide clarity. | The archive grows from about 2 MB to 51.6 MB. Classes keep full-resolution diagrams without a network dependency. | public media and the packaging script |

## V3 · Working journal

- Establish a dark drilled optical table inside the light shell. An all-white lab washed out the beam and a black void erased the apparatus context. The new daylight plate keeps the classroom connection. This is a replaceable WebP.
- Keep the principal plane solver. Rotate the emitter and screen with the preset and mirror the full experiment on inversion. Simply flipping the mesh produced misleading reflected paths. A second independent solver would risk disagreement. Free rotation keeps its physically possible misses.

- Retain direct entry into B2. A mandatory gallery would delay classroom demonstrations. Put three preview collections in the experiment picker instead.
- Separate the question line and full-bleed scientific stage. A permanent title over the scene hid paths. Narrow devices keep the lesson title in the picker.
- Report actual presentation intervals only while drawing and mark idle explicitly. Running a constant diagnostic animation would increase battery use and bias measurements.

- Show a clearly flagged 5× spread on opening the raindrop. At 1× most of the internal path was unresolved on a phone. Students can restore true scale and probe one wavelength. The readout always uses the original angles.
- Use a photo with an unlit car and add headlights at the measured lens positions. An illuminated photo would have left visible beams after clearing the fog. Represent larger particles with an explicitly qualitative forward response.

- Use a sphere with a synthetic ocean texture as the local horizon cutaway. A geographical globe would suggest locations the lessons do not specify. The previous profile remains in Trace styles for measuring layers.
- Use a fixed 154 arcsecond field across both telescope targets, so equal apparent diameters can be compared. A full-frame planet would have hidden diameter changes. The texture illustrates a gas giant while equal-area flux sampling stays independent of albedo.

- A 480 ms departure from the selected region links a real bow to the enlarged drop. A full film would prevent live changes. Static navigation remains available through reduced motion.
- Retain a loose telescope field, the chamber particle camera and a clipped neutral comparison over the hull. A full-page image zoom would disconnect the measuring reticle. Compare mode still offers two separate views.
- Keep a single quiet mechanical click. A separate chime for each action became distracting in a sequence of demonstrations. The interaction slider independently disables it.
- Batch particle paths and cache the seeded night background after the first 10-second pass. Lowering every canvas resolution would also have softened labels. The caches are bounded and can be disabled separately.

- Give the ship a colder, slightly choppy sea while keeping the calm sea for the solar clock. Reusing the calm plate would save one request. Glints and low grey clouds separate the inversion lesson from the two daylight views. Changing the crop requires recalibrating the horizon.
- Choose a crossfaded recording of rain for the storm. Filtered noise was smaller but had a uniform texture. Preserve filtered environments elsewhere and load the recording only on demand.
- Preserve the clean six-second atlas studies and record five-second annotated control sweeps separately. A single edited trailer would have been smaller but would have made checking each control and readout harder.
- Start each page load muted, even when a previous session enabled sound. Persisting unmuted playback would be convenient for solo use but could surprise the next class.

- B1 and B2 use the face name and local incidence next to the dial reading. Restricting the dial to 59° would hide the transition across a vertex. Keep the full range, show a message for an unresolved exit and keep the guided film on one entrance face to isolate the effect of changing incidence.
- Record the distribution of rolling 120-frame intervals alongside whole-run averages. A smoothed peak number would hide long intervals. This extra timing only runs in the test harness.

### Reversibility

| Scope | Cost of revisiting the V3 choices |
|---|---|
| Entry, title, spacing, transition and sound defaults | Low. The shell, theme and mixer own these independently. Recheck touch, mute and focus. |
| Bench, sea, planet belts and sound loops | Low for a same-size derivative. A new horizon or lamp position requires remeasuring the crop or emitter. |
| Teaching spread, sky and magnification defaults | Low. These are view parameters. Repeat the mobile and print checks. |
| Optical fixture, telescope field and atmosphere geometry | Higher. Readouts, labels, edge cases, detector relationships and film need to agree. Repeat all numerical suites and visual sweeps. |
| Caching, tier thresholds and sampling | Moderate. Model invariants have automated checks. Recheck long runs on each adapter. |
| Comparison films, captions and statistics | Low. Re-run the capture and review scripts, keeping the V2 baseline separate. |

- After the discrete adapter fell below target during both prism drags, retain six bevel profiles by size and place them with rigid transforms. Lowering beam resolution would save fill work at the cost of spectral clarity. Keeping an unbounded mesh for every possible apex would complicate memory use. The solver remains authoritative. The assembly can return to per-frame extrusion without changing the optics. Compare reconstructed vertex positions numerically before release.

### Verification of the rendering choice

The six-profile cache and reuse of the camera, light rig and three recent spectral solutions were retained. Under the same 30-second High workload, the single-prism drag went from 57.17 to 60.03 submissions per second, and the double-prism drag went from 54.37 to 60.07. The lowest 120-frame rolling rates in the repeats were 60.02 and 59.94 respectively. These are observations from separate trials, so they do not isolate the effect of any individual change. The greatest mean absolute channel difference across the eight fixed views was 0.0471 or less on a 0–255 scale. See [before](docs/v3/high.json), [repeat](docs/v3/high-repeat.json) and [render checks](docs/v3/evidence.json).
