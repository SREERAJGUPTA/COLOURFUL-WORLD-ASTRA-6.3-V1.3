# Atmospheric optics · validation notes

The model result file is [air-models.json](air-models.json). Reproduce the numerical checks with `node scripts/air-v2.mjs --models`. Omitting that flag also runs the atmospheric camera review. Use `--preview` to check the production output. The general [validation notes](../PHYSICS_VALIDATION.md) retain the source references and scope.

## C1 and C2 · sea horizon

The common clock is a local geometric offset in seconds. The two horizon contacts are solved independently. The default equinox case gives 136 s. Tests vary the sea-level lift from 20′ through 34′ to 46′, repeat both directions, vary latitude and declination, and distinguish days without paired crossings. At default sunset the measured upper edge was at row 163, within 0.525 pixel of the predicted position in the production capture.

The rim and reflection follow the apparent direction. Only the geometric marker may lie under the horizon. Contact is an upper-limb event. The sea-level lift includes an elevation-dependent taper above the horizon. The curved ray section joins the real location to the observer with the correct local apparent tangent. The magnified layer display uses n = 1 + 0.00029 exp(−z/8.4), with z in km. The layer illustration is schematic. The optional eastward Moon is near full, with a 3° declination offset from antipodal and a fixed 0.95° parallax parameter. The control is an illustration of rise and refraction, unsuitable for calendar predictions.

## C3 and C4 · gradients

The highway uses a decaying thermal excess superimposed on an adjustable ambient temperature. The derivative of the refractive index was checked by central differences. With an eye 1.5 m high a −5 mrad ray meets a uniform road about 300 m ahead. Heating produces a turn above the surface. A lookup texture encodes the numerically integrated height for each direction and whether the ray turned without touching ground. The animated fragment shader samples the photograph only within that envelope. Disabling WebGL uses a CPU bilinear sampler. Width, small shimmer and camera zoom are illustrative.

The ship scene keeps sea curvature in the local height coordinate. The three fixtures return one, one and three roots to the 12 m mark at 8 km. In the inversion case the middle branch is inverted. Halving the step for 81 combinations of eye height, range, transition depth and contrast preserved all branch counts. The largest angular shift was 0.00268 mrad. The ship image samples the resulting height map, so a folded mapping can show a second or third branch without drawing a separate mirrored copy.

## C5 and C6 · point and extended sources

Twelve deterministic spatial modes drift through the pupil. Pupil and disc each use 64 equal-area regions with a common field, seed and time. The class compares normalized fluctuation in the same six seconds. The reference case gives 7.25% for the star and 1.02% for the 36″ disc. The mean of 64 independently evaluated samples matched the optimized disc calculation within 1.8 × 10⁻¹⁵. With a point source or fully correlated illumination the advantage disappears. Removing air restores unit flux. This is a synthetic demonstration of averaging. It does not predict a particular night or model full wave propagation.

## C7 · scattering

The spherical shell integral gives 38.96 vertical columns at the horizon. Clean-air optical depths at 450 nm and 650 nm have ratio 4.35315. At the horizon the unocculted direct fractions are about 0.000168 and 0.135716. A separate 10,000-step quadrature reproduces the analytic single-scattered source at 450 nm. The sky display gain and the direct source have different exposures. Below the horizon, twilight is a continuous phenomenological fade. The panorama uses a magnified disc and a mirrored elevation track for morning and afternoon. Its horizontal scale is an instructional day fraction, independent of longitude. Partial visibility uses circular segment area. Air removal, haze and refraction have separate controls.

## Rendering checks

The ocean shader combines a clean plate with animated wave slopes, illumination and a specular lane. First upload uses decoded RGBA, avoiding a race with browser image decoding. [Sixteen production reloads](cold.json) across four widths sample both the sky and sea. A separate no-WebGL path retains labelled rays and a still ocean. [Selected visual checks](explorations.jpg) show the desert, inversion and red-sky branch.
