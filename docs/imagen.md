# V3 · native media handoff

All eight new image sources are retained. [Generation instructions and filenames](v3/images.json) include the exact prompts, PNG sources and production derivatives. These can be regenerated without uploading the classroom art. Keep the source alongside its previous version, inspect at full size, export a proportional quality-92 WebP, then inspect the named view before promotion. Consult the [manifest](../ASSET_MANIFEST.md) for placement. No unresolved still-image dependency remains.

Native Sound supplied two new recordings for the apparatus and rain. Preserve the input WAV and DAT files. Run node scripts/detent.mjs and node scripts/shower.mjs to reproduce the production versions. The original music loop and shore ambience use scripts/mix.mjs.

## Video capability and optional background studies

No generative video tool was exposed in this session. Each experiment instead has a local six-second study encoded directly from the simulation using WebCodecs. Thirteen additional interaction recordings show controls being changed. Both sets are complete. Optional real-environment motion plates below are proposals only. The current live renderer uses still textures and model-driven motion.

- **assets/generated/strait-wind.webm** · Locked tripod, 12-second loop, 2.4:1 open slate sea. Wind-swept clouds travel slowly to the right above a perfectly stable horizon 62.73 percent down the frame. Clear view, gentle rose rim light, narrow natural glints. No land, ships, watermarks, Sun, mirage, distortion, moving camera or artificial blur. Deliver a clean 24 fps texture. For C4 test only above the waterline in src/ocean.ts. Preserve the waterline mask, separate vessel, ray map and live sea. Disable on reduced motion and use the existing WebP with a static sampler.
- **assets/generated/forest-wind.webm** · Locked wide photograph in motion, 12-second loop. Calm green woodland, dappled daylight, still trunks, a few leaves flutter in the canopy. Clear air, no beams, mist, particles, people, titles, lens effects or drifting camera. For B6 use only behind the shaft field in src/shafts.ts and preserve the original light direction. Never replace the animated scattering response or the clear-medium control.
- **assets/generated/summit-dusk.webm** · Fixed 2.4:1 astrophotography landscape. An unlit observatory watches distant alpine peaks in deep blue twilight. Twelve seconds of barely perceptible ground-level cloud movement. Perfectly static empty sky. No stars, planets, flicker, Sun, Moon, telescope lights, labels or camera movement. Keep the sky unobstructed. For C5 and C6 use only below the mountain mask. Keep the timed source field and flux chart independent.

Test any optional loop in isolation and beside the existing controls. Check frame budget, physical alignment and fallback before enabling the texture. Preserve silent playback. None of these proposed files is requested by the shipped application.

## Earlier plates

### First production prompts

Native ImageGen generated the seven retained PNG originals below. No Imagen endpoint, external key or runtime generation was used. The six usable plates cover the requested backgrounds and isolated subject. The navy chamber insert uses a live procedural backdrop. The glass, cells and drop need geometry and stay in Three.js. To regenerate, save a new version alongside the original, inspect it at native resolution, then update scripts/assets.cjs to emit the same public WebP filename. Run node scripts/assets.cjs and npm run build. Recheck the alignments in ASSET_MANIFEST.md. Never promote ship.png, the first rejected attempt.

## assets/generated/atelier.png

Wide 16:9 premium Japanese product photography studio BACKGROUND PLATE. A continuous expanse of warm almost white porcelain worktop blending into ivory cyclorama, extremely subtle fine ceramic grain, camera low looking slightly down, broad softbox daylight from upper left, faint diagonal washes of window light and delicate shadows. One beautiful soft focus natural cherry blossom branch with pink sakura flowers extending in from the extreme upper LEFT edge confined to the leftmost 18%, keep centre, right and bottom completely empty. High key, restrained luxurious warm whites, photographic clarity. No objects, no glass, no prism, no beam, no spectrum, no painted contact shadows, no words.

## assets/generated/coast.png

Use case photoreal panoramic 2:1 background plate. Wide angle view across silver turquoise ocean after a passing shower in coastal Japan, horizon perfectly level at 72% from top. Dramatic soft billowing blue-gray rain clouds, delicate misty rain curtains far out across the sea in the middle distance, with beautiful silver edge light from behind the viewer. Slender, rugged green low headlands at very outer edges only, small detailed rocks and white surf in bottom corners. A serene natural colour photograph with wonderful atmosphere. Leave the sky entirely free of rainbows, sun, shafts of light or flares. No people, ships, writing, overlays.

## assets/generated/road.png

Clean photographic plate, widescreen 16 by 9 landscape photo of an absolutely dry straight Indian two-lane highway in rural Tamil Nadu, viewed from 1.5 metres above the centre of matte slightly worn asphalt, white dashed centre markings, white edges, ochre dry earth shoulders and scattered acacia trees and distant palmyra palms. Perfect level central vanishing point at the exact centre of the frame, long uninterrupted flat straight road into the distance. Gentle blue clear sky, crisp midday sunlight. A compelling still from an impeccable cinematic travel documentary. No cars, people, signs, text, puddles, reflections, mirage or heat shimmer. No blur.

## assets/generated/sea.png

Panoramic 2:1 photograph of the open ocean from water's edge. A pristine calm blue sea stretching the full width, exquisite detailed wavelets in foreground, distant water very smooth, perfect razor straight horizon at 60 percent from top. Simple clean empty pale powder blue cloudless sky fading to light pearl at horizon. Neutral soft lighting, light from behind viewer, no hot spots. High end serene editorial travel photograph. No solar disc, glare, reflections of sun, ships, land, coastline, birds, text or lens flares.

## assets/generated/ship.png

Transparent background, isolated photographic cutout of a complete seagoing container cargo vessel in exact side profile, horizontal, ship bow heading right, white bridge at left, deep navy hull and thin rust red stripe at a perfectly straight horizontal waterline. Crisp details of stacked containers in muted terracotta, faded teal and light grey. Realistic long telephoto lens image at sea level in soft daylight, all in sharp focus. Full vessel from stern to bow. Omit everything below waterline. No water or sky, no shadows, no reflection, no wake, no labels, no letters or logos. Extra wide 3:1 composition.

## assets/generated/vessel.png

Wide 3:1 realistic VFX GREEN SCREEN photograph. Exact side-on perfectly level view of one entire realistic container ship from the waterline up against a completely uniform, flat, neon chroma green #00ff00 background. Entire background including area underneath hull must be pure bright green. No shadows, no water. Navy blue hull with rust red stripe at a flat waterline, white bridge, stacks of rust red, blue and beige containers, crisp masts. No green elements on vessel. No text, labels, or logos. Even neutral daylight. Long telephoto lens, entire vessel in sharp focus.

## assets/generated/night.png

Ultra wide 2:1 cinematic real photograph in late blue hour facing an alpine mountain ridge. The upper 78 percent of the frame is perfectly clear deep midnight navy blue sky gently grading to sapphire near the horizon with no light sources or stars. Along bottom fifth a beautiful rugged silhouette of layers of mountain ridges, occasional blue snow highlights on jagged peaks, near black pines framing the lower corners. Realistic cool moonless night. No stars whatsoever, no moon, planets, buildings, sunlight, words, clouds or glare.

## V2

Six additional ImageGen plates were retained. See [native prompts and source IDs](v2-images.json) and [the scene and horizon mapping](../ASSET_MANIFEST.md). All are available locally. Further generation requires no change to the solver. Preserve an unaltered original and export an identically framed WebP only after inspection.
