import { airControls, airDefaults } from "./atmosphereControls.ts";
import type { Params } from "./light.ts";
export type Control = [
  key: string,
  name: string,
  min: number,
  max: number,
  step: number,
  unit: string,
  options?: string[],
];
const range = (
  key: string,
  name: string,
  min: number,
  max: number,
  step = 1,
  unit = "°",
): Control => [key, name, min, max, step, unit];
const opt = (key: string, name: string, ...choices: string[]): Control => [
  key,
  name,
  0,
  choices.length - 1,
  1,
  "",
  choices,
];
const on = (key: string, name: string) => opt(key, name, "Off", "On");
const inc = range("inc", "Incidence dial", 0, 83, 0.5),
  wave = range("wave", "Wavelength", 400, 700, 1, " nm"),
  glass = opt("glass", "Glass", "N-BK7", "F2HT", "Ideal 1.5"),
  apex = range("apex", "Apex", 35, 72),
  height = range("height", "Source offset", -75, 75, 1, " mm"),
  distance = range("distance", "Screen distance", 220, 330, 1, " mm"),
  slit = range("slit", "Slit width", 0.3, 6, 0.1, " mm"),
  remove = on("remove", "Remove cell"),
  ref = on("refraction", "Refraction");
const bench = {
  inc: 56,
  glass: 1,
  apex: 60,
  height: 0,
  slit: 0.7,
  distance: 285,
  mode: 0,
  twist: 0,
  gap: 1,
  remove: 0,
  block: 0,
};
const rain = {
  sun: 10,
  order: 1,
  observer: 0,
  mask: 0,
  impact: 0,
  aim: 0,
  anti: 0,
};
const rainbow = [
  range("sun", "Sun elevation", 0, 55),
  range("observer", "Observer", -500, 500, 10, " m"),
  opt("mask", "Rain cover", "Full", "West", "East", "Dry"),
  wave,
  on("anti", "Antisolar mark"),
  range("aim", "Around the bow", -180, 180),
];
const solar = [
  range("clock", "Solar time offset", -2700, 2700, 1, " s"),
  ref,
  range("lat", "Latitude", -85, 85),
  range("dec", "Declination", -23.44, 23.44, 0.01),
];
const morning = { lat: 0, dec: 0, refraction: 1, clock: -148 };
const stars = {
  strength: 82,
  elevation: 25,
  size: 36,
  correlation: 0,
  seed: 7,
};
const strength = range("strength", "Turbulence", 0, 100, 1, "%"),
  elev = range("elevation", "Elevation", 2, 85),
  seed = range("seed", "Weather seed", 1, 20, 1, "");
type Lesson = {
  title: string;
  room: string;
  level: string;
  question: string;
  why: string;
  hint: string;
  transfer: string;
  math: string;
  controls: Control[];
  init: Params;
  slide?: number;
};
function lesson(
  title: string,
  room: string,
  level: string,
  question: string,
  why: string,
  hint: string,
  transfer: string,
  math: string,
  controls: Control[],
  init: Params,
  slide?: number,
): Lesson {
  return {
    title,
    room,
    level,
    question,
    why,
    hint,
    transfer,
    math,
    controls,
    init,
    slide,
  };
}
const benchName = "Prism Bench",
  rainName = "Rain Observatory",
  airName = "Air Lab",
  skyName = "Solar Horizon",
  night = "Night Observatory",
  core = "Core",
  text = "Textbook",
  extra = "Enrichment";
const sunMath =
  "sin h = sin φ sin δ + cos φ cos δ cos H. At upper-limb contact the centre is −16′ in vacuum or nominally −50′ with air. The ideal solar hour angle advances 15° per hour. Offset is relative to geometric rim contact when it exists.";
const rainMath =
  "sin i = n sin r. With p reflections, D = pπ + 2i − 2(p + 1)r. The bow radius is |π − D| at stationary deviation. A spherical drop and a finite Sun are assumed. Arc brightness is qualitative. The inspector gives Fresnel power.";
const airMath =
  "d(n t)/ds = ∇n. We trace from the eye through a smooth illustrative index profile, then reverse arrows to show incoming light. Vertical dimensions in section are exaggerated.";
const flicker =
  "Relative fluctuation = standard deviation / mean over 6 s. The finite aperture samples a seeded, drifting intensity field. This is a scintillation approximation.";
export const lessons: Record<string, Lesson> = {
  B1: lesson(
    "Prism refraction",
    benchName,
    "Core · Practical 13",
    "Will a ray entering straight still turn on exit?",
    "At normal incidence the ray continues straight. The next face has a different normal, so the ray can bend or reflect inside. In the practical, mark both hits before drawing the normals.",
    "Try 0° incidence with a 41° apex and ideal glass. Measure from the normal.",
    "What happens if the material is more refractive?",
    "n₁ sin i = n₂ sin r. For transmission through both sloping faces, r₁ + r₂ = A and D = i + e − A.",
    [inc, apex, glass, height, wave, distance],
    { ...bench, mode: 1, glass: 0, inc: 50, wave: 650 },
    1,
  ),
  B2: lesson(
    "Dispersion of white light",
    benchName,
    core,
    "Where does the colour come from?",
    "White light contains many wavelengths. In these real glasses violet bends more than red on the normal transmitted path. The prism separates the colours. The frequency of each wave stays fixed.",
    "Try narrowband light. A single wavelength cannot split into more colours.",
    "Would moving the screen change the exit angles?",
    "n² = 1 + Σ Bⱼ λ² / (λ² − Cⱼ). The glass fit uses micrometres. The screen adds wavelength contributions in linear light.",
    [
      inc,
      wave,
      opt("mode", "Light source", "White light", "Narrowband", "Seven samples"),
      glass,
      slit,
      distance,
      height,
      apex,
    ],
    bench,
    2,
  ),
  B3: lesson(
    "Recombination",
    benchName,
    text,
    "Will parallel colours make this spot white?",
    "The second prism can cancel the change in direction. The colours must also cover the same part of the screen. At the edges some colours may still be missing.",
    "Watch the separate footprints. Reduce the gap and set rotation to zero, then check for a missing band.",
    "Why might parallel rays still miss the same spot?",
    "We compare a 1.1 mm patch with equal-energy white. All 61 wavelengths must reach it with enough power and Δxy below 0.012. Beam width is 4 mm.",
    [
      range("twist", "Second rotation", -18, 18, 0.5),
      range("gap", "Air gap setting", 1, 55, 1, " mm"),
      distance,
      on("remove", "Remove prism"),
      on("block", "Block blue end"),
      wave,
    ],
    { ...bench, glass: 0, slit: 4, inc: 50, twist: 16, gap: 3 },
  ),
  B4: lesson(
    "Primary rainbow",
    rainName,
    text,
    "Which raindrop sends red to your eye?",
    "With sunlight behind you, each colour arrives from a different cone of drops. One partial reflection sends red along the wider cone. Moving sideways selects new drops.",
    "Raise the Sun to 50°. Check where the crown would be relative to the horizon.",
    "Why does the bow sink as the Sun rises?",
    rainMath,
    rainbow,
    rain,
    8,
  ),
  B5: lesson(
    "Double rainbow",
    rainName,
    extra,
    "Why are the outer colours reversed?",
    "Two partial reflections reverse the order and reduce the intensity. Red lies inside the secondary. Fewer rays from either family reach the band between bows, but skylight remains.",
    "Count reflections inside the drop. Follow red on both bows.",
    "Why is the space between the bows still visible?",
    rainMath,
    [...rainbow, range("order", "Reflections", 1, 2, 1, "")],
    { ...rain, sun: 14, order: 2 },
    8,
  ),
  B6: lesson(
    "Tyndall effect",
    "Scattering Chamber",
    core,
    "Why can you see a beam from the side?",
    "Suspended particles redirect light into your eye. More light scattered sideways leaves less in the direct beam. A true solution can absorb light without a visible shaft. Molecular scattering favours short wavelengths. Suspended particles can make the path visible from the side, while large particles favour forward scattering. Try mist in the forest and vary the viewing angle.",
    "Remove the test cell. Compare the side port and end screen. Source power scales both readings.",
    "Could a darker screen alone prove scattering?",
    "τ = (μs + μa)L, T = exp(−τ). The default 20 cm cell uses single scattering and a 2.5 cm exit path. Change path length to vary attenuation. The side reading uses a relative angular response, capped by the removed beam power. This is a qualitative single-scattering model.",
    [
      range("concentration", "Concentration", 0, 100, 1, "%"),
      wave,
      opt("port", "Detector", "Side port", "End screen"),
      opt("particle", "Particles", "Small", "Larger"),
      remove,
    ],
    { concentration: 78, port: 0, particle: 0, remove: 0, wave: 495 },
    17,
  ),
  C1: lesson(
    "Advance sunrise",
    skyName,
    text,
    "Which observer sees the first rim sooner?",
    "Air bends light down towards denser layers. Looking back along the arriving ray places the Sun higher, so the upper rim appears early. The crossing rate depends on latitude and season.",
    "Stop at first contact and switch refraction off. Look for the rim, not the centre.",
    "Would a shallower crossing take more time?",
    sunMath,
    solar,
    morning,
    21,
  ),
  C2: lesson(
    "Delayed sunset",
    skyName,
    text,
    "Can the Sun still be visible after it sets?",
    "Refraction lifts the apparent Sun. The last rim disappears later in air. Compare the same edge at both events, using the same latitude and season.",
    "Step forward from geometric contact with refraction on.",
    "How do the two delays affect daylight duration?",
    sunMath,
    solar,
    { ...morning, clock: 48 },
    21,
  ),
  C3: lesson(
    "Inferior mirage",
    airName,
    extra,
    "Where did this patch of sky come from?",
    "Hot air near the road has a lower refractive index. Some rays bend upwards before reaching the road. Your eye traces them back to a place below the sky.",
    "Set heat to zero. A real puddle would remain on the road.",
    "What changes if you lower your eye?",
    airMath,
    [
      range("heat", "Surface contrast", 0, 55, 1, " °C"),
      range("layer", "Layer depth", 0.1, 1, 0.05, " m"),
      range("roadEye", "Eye height", 0.5, 3, 0.1, " m"),
      range("advance", "Move forward", 0, 850, 10, " m"),
      range("look", "Sightline", -11, 11, 0.1, " mrad"),
    ],
    { heat: 42, layer: 0.4, roadEye: 1.5, advance: 0, look: -5 },
  ),
  C4: lesson(
    "Looming & superior mirages",
    airName,
    extra,
    "Must a raised ship turn upside down?",
    "Cold dense air over the sea can bend rays down and raise a single upright image. A steep inversion can bring light from one point along several paths, including an inverted image.",
    "Compare neutral air and looming before adding the inversion.",
    "How many paths reach your eye from one container?",
    airMath,
    [
      opt("profile", "Air profile", "Neutral", "Looming", "Inversion"),
      range("km", "Ship distance", 6, 12, 0.5, " km"),
      range("eye", "Eye height", 3, 10, 0.5, " m"),
      range("inversion", "Inversion centre", 12, 23, 0.5, " m"),
      range("look", "Sightline", -6, 6, 0.01, " mrad"),
    ],
    { profile: 1, km: 8, eye: 6, inversion: 16, look: 0.62 },
  ),
  C5: lesson(
    "Stellar twinkling",
    night,
    text,
    "Why does a star brighten and fade?",
    "Moving air with uneven density redirects starlight. More or less light can enter your pupil from moment to moment, even if the star shines steadily.",
    "Turn turbulence down to zero and compare the brightness trace.",
    "What changes near the horizon?",
    flicker,
    [strength, elev, seed],
    stars,
    25,
  ),
  C6: lesson(
    "Stars versus planets",
    night,
    text,
    "Why does a planet look steadier?",
    "Different parts of a planet’s disc often brighten and fade at different times. Their light adds together, reducing fluctuations. Strong turbulence low in the sky can still make a planet flicker.",
    "Shrink the disc to a point. Both traces should coincide.",
    "What if the whole disc brightens at once?",
    flicker + " The disc averages 64 equal-area samples.",
    [
      range("size", "Disc diameter", 0, 60, 1, "″"),
      strength,
      elev,
      on("correlation", "Fully correlated"),
      seed,
    ],
    stars,
    24,
  ),
  C7: lesson(
    "Atmospheric scattering",
    skyName,
    "Core · Dusk enrichment",
    "Why is the sky blue and the low Sun red?",
    "Air scatters short waves more strongly. Violet scatters too, but our eyes are less sensitive to it. A long path removes much of the blue from the direct beam.",
    "Switch scattering off and watch the sky patch. Then change refraction separately.",
    "How would the sky look without air?",
    "Molecular scattering varies as 1/λ⁴. Equal-energy daylight crosses a spherical shell. We integrate a single scattering near 90°. Haze is qualitative.",
    [
      range("sun", "Sun elevation", -14, 75, 0.1),
      opt("air", "Scattering", "Airless", "Clean air", "Haze"),
      ref,
    ],
    { sun: 38, air: 1, refraction: 0 },
    undefined,
  ),
};
for (const [id, extra] of Object.entries(airControls)) {
  lessons[id].controls = [...lessons[id].controls, ...extra];
  lessons[id].init = { ...lessons[id].init, ...airDefaults[id] };
}

const viewpoint = [
  opt(
    "orientation",
    "Prism orientation",
    "Incidence dial",
    "Apex up · base down",
    "Inverted · apex down",
    "Free rotation",
  ),
  range("rotation", "Free angle", -180, 180, 0.5),
  range("tilt", "Camera tilt", 0, 67),
  range("orbit", "Camera orbit", -45, 45),
  on("magnify", "Enlarge detector"),
  on("macro", "Glass close-up"),
];
for (const id of ["B1", "B2", "B3"]) {
  const l = lessons[id];
  l.controls = [...l.controls, ...viewpoint];
  l.init = {
    ...l.init,
    orientation: 0,
    rotation: 0,
    tilt: 43,
    orbit: 0,
    magnify: 0,
    macro: 0,
    shift: 0,
    flip: 0,
  };
}
lessons.B3.controls.push(
  inc,
  apex,
  glass,
  range("shift", "Slide along face", -40, 40, 1, " mm"),
  on("flip", "Reverse second prism"),
);
for (const id of ["B4", "B5"]) {
  const l = lessons[id];
  l.init = {
    ...l.init,
    airborne: 0,
    band: 1,
    intensities: 0,
    rays: 1,
    boost: 5,
    paired: 0,
    family: 0,
    construction: 0,
  };
  l.controls = [
    ...l.controls,
    opt("airborne", "Observer view", "Shore", "Full circle · aircraft"),
    on("construction", "Show cone section"),
  ];
  if (id === "B5")
    l.controls.push(
      opt("family", "Bows shown", "Both", "Primary only", "Secondary only"),
      on("band", "Alexander’s dark band"),
      on("intensities", "Power · 400 to 700 nm"),
    );
}
export const dropTools: Control[] = [
  opt(
    "rays",
    "Light paths",
    "White light",
    "Continuous spectrum",
    "Seven colours",
    "Single wavelength",
    "Parallel bundle",
    "Observer ray",
  ),
  range("boost", "Teaching spread", 1, 8, 1, "×"),
];
export const mediaNames = [
  "Clear water",
  "True solution",
  "Dilute milk",
  "Colloid",
  "Suspension",
  "Mist",
];
lessons.B6.controls.push(
  opt("medium", "Test medium", ...mediaNames),
  range("intensity", "Source power", 0, 100, 1, "%"),
  range("path", "Path length", 5, 25, 1, " cm"),
  range("angle", "Viewing angle", 5, 175),
  opt(
    "setting",
    "Location",
    "Dark chamber",
    "Forest clearing",
    "Dusty library",
    "Headlamps in fog",
  ),
  opt(
    "camera",
    "Camera",
    "Overview",
    "Along beam",
    "Side",
    "At screen",
    "Scatter close-up",
  ),
);
Object.assign(lessons.B6.init, {
  medium: 3,
  intensity: 100,
  path: 20,
  angle: 90,
  setting: 0,
  camera: 0,
});
export const initial = (id: string): Params => ({
  wave: 550,
  time: 6,
  step: 0,
  overlay: 1,
  zoom: 1,
  selected: 0,
  motion: 0,
  quality: 0,
  opacity: 75,
  ...lessons[id].init,
});
