import type { Control } from "./lessons.ts";
import type { Params } from "./light.ts";
const select = (k: string, name: string, ...options: string[]): Control => [
  k,
  name,
  0,
  options.length - 1,
  1,
  "",
  options,
];
const slider = (
  k: string,
  name: string,
  lo: number,
  hi: number,
  step: number,
  unit: string,
): Control => [k, name, lo, hi, step, unit];
const switcher = (key: string, name: string) => select(key, name, "Off", "On");
const limb = [
  slider("rate", "Time scale", 1, 240, 1, "×"),
  select(
    "lens",
    "Horizon lens",
    "Track the rim",
    "Wide view",
    "Inspect limb ×2",
  ),
  slider("altLayer", "Inspect air layer", 0, 24, 0.5, " km"),
  slider("layerScale", "Layer zoom", 1, 4, 0.25, "×"),
  slider("gradient", "Sea-level lift", 20, 46, 1, "′"),
];
const point = [
  switcher("scope", "Telescope"),
  slider("speed", "Time scale", 0.1, 2, 0.1, "×"),
  switcher("vacuum", "Remove atmosphere"),
  slider("aperture", "Pupil diameter", 1, 9, 0.5, " mm"),
  slider("zoomAir", "Trace magnification", 1, 3, 0.2, "×"),
];
export const airControls: Record<string, Control[]> = {
  C1: limb,
  C2: [
    ...limb,
    select("moon", "Eastward view", "Watch sunset", "Full Moon rising"),
  ],
  C3: [
    slider("gust", "Turbulence", 0, 100, 1, "%"),
    select("terrain", "Landscape", "Highway", "Desert"),
    slider("ambient", "Air temperature", 5, 50, 1, " °C"),
    slider("range", "Landmark distance", 900, 2500, 50, " m"),
    slider("wipe", "Unheated left side", 0, 100, 1, "%"),
    slider("mag", "Section zoom", 1, 3, 0.1, "×"),
  ],
  C4: [
    slider("split", "Neutral left side", 0, 100, 1, "%"),
    slider("lens", "Binocular zoom", 1, 3, 0.25, "×"),
    slider("jump", "Inversion contrast", 0, 18, 0.5, " °C"),
    slider("inversionDepth", "Inversion scale", 0.5, 5, 0.1, " m"),
    slider("mag", "Section zoom", 1, 3, 0.1, "×"),
    switcher("ghost", "Geometric outline"),
  ],
  C5: point,
  C6: [
    ...point,
    switcher("disc", "Inspect planet"),
    slider("luminosity", "Planet mean flux", 0.5, 1.5, 0.05, "×"),
  ],
  C7: [
    select("west", "Half of day", "Morning", "Afternoon"),
    select("skyMode", "Investigation", "Full day", "Red sky"),
    slider("wave", "Trace wavelength", 400, 700, 5, " nm"),
    slider("parcel", "Scattering height", 0.25, 8, 0.25, " km"),
    slider("haze", "Haze optical depth", 0, 0.4, 0.01, ""),
    switcher("spectrum", "Show spectra"),
  ],
};
const solar = { rate: 4, lens: 0, altLayer: 3, layerScale: 1, gradient: 34 },
  stars = { speed: 1, scope: 0, vacuum: 0, aperture: 4, zoomAir: 1 };
export const airDefaults: Record<string, Params> = {
  C1: solar,
  C2: { ...solar, moon: 0 },
  C3: { gust: 65, terrain: 0, ambient: 25, range: 1100, wipe: 0, mag: 1 },
  C4: { split: 0, lens: 1, jump: 12, inversionDepth: 1.7, mag: 1, ghost: 0 },
  C5: stars,
  C6: { ...stars, disc: 0, luminosity: 1 },
  C7: { west: 0, skyMode: 0, wave: 550, parcel: 3, haze: 0.13, spectrum: 1 },
};
// Fisheye teaching panorama uses an evenly-spaced angular path through two
// halves of the sky. The drawn arc is an elevation diagram, not azimuth.
export function dayFraction(s: Params) {
  const u = (Math.max(-14, Math.min(75, s.sun)) + 14) / 178;
  return s.west ? 1 - u : u;
}
export function scrubDay(s: Params, x: number) {
  const f = Math.max(0, Math.min(1, (x - 0.07) / 0.86));
  s.west = +(f > 0.5);
  s.sun = Math.round(10 * (178 * Math.min(f, 1 - f) - 14)) / 10;
}
export function advanceDay(s: Params, dt: number) {
  if (s.skyMode) {
    // A focused pass near a single horizon. Reverse at either end
    // without teleporting the Sun to the opposite side of the scene.
    if (s.sun >= 14) s.redDir = -1;
    if (s.sun <= -9) s.redDir = 1;
    s.sun += dt * (s.redDir || (s.west ? -1 : 1)) * 1.8;
    return;
  }
  const next = s.sun + (s.west ? -1 : 1) * dt * 5;
  if (next >= 75 && !s.west) {
    s.sun = 150 - next;
    s.west = 1;
  } else if (next <= -14 && s.west) {
    s.sun = -28 - next;
    s.west = 0;
  } else s.sun = next;
}
