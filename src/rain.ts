import {
  bow,
  clamp,
  drop,
  index,
  rad,
  rgb,
  seq,
  sum,
  xyz,
  type Params,
} from "./light.ts";

// The rain curtain is fixed in the landscape. East, forward and up form the
// observer basis. Turn around the antisolar axis by aim degrees from its crown.
export const curtain = { distance: 1500, halfWidth: 2300, height: 2250 };
export function coneDirection(radius: number, sun: number, aim: number) {
  const east = Math.sin(radius) * Math.sin(aim);
  const vertical = Math.sin(radius) * Math.cos(aim);
  const forward = Math.cos(radius) * Math.cos(sun) + vertical * Math.sin(sun);
  const up = vertical * Math.cos(sun) - Math.cos(radius) * Math.sin(sun);
  return {
    east,
    forward,
    up,
    az: Math.atan2(east, forward),
    alt: Math.asin(clamp(up, -1, 1)),
  };
}
export function contributingDrop(s: Params, radius: number, aim = s.aim) {
  const d = coneDirection(radius, s.sun * rad, aim * rad);
  if (s.airborne) {
    const x = s.observer + 1000 * d.east,
      z = 2000 + 1000 * d.up;
    const visible =
      s.mask !== 3 && !((s.mask === 1 && x > 0) || (s.mask === 2 && x <= 0));
    return {
      ...d,
      x,
      z,
      reason: visible ? "" : "No rain on this sightline",
      visible,
    };
  }
  const scale = curtain.distance / d.forward;
  const x = s.observer + scale * d.east,
    z = scale * d.up;
  const reason =
    d.forward <= 0 || d.up <= 0
      ? "Below horizon"
      : Math.abs(x) > curtain.halfWidth || z > curtain.height
        ? "Outside the shower"
        : s.mask === 3 || (s.mask === 1 && x > 0) || (s.mask === 2 && x <= 0)
          ? "No rain on this sightline"
          : "";
  return { ...d, x, z, reason, visible: !reason };
}

// Cache the two caustics. Integrate linear XYZ across the projected chord
// of a 32 arcminute solar disc. Angular weights avoid overcounting a band
// when neighbouring wavelengths are close. The display exposure is illustrative.
function buildProfile(order: number) {
  const halfSun = (16 / 60) * rad;
  const spectral = seq(151, (i) => {
    const w = 400 + 2 * i,
      n = index(w, 2);
    const { radius, impact } = bow(n, order);
    const power = drop(n, order, impact).power;
    return { w, radius, power, xyz: xyz(w) };
  });
  const lo = Math.min(spectral[0].radius, spectral.at(-1)!.radius) - halfSun;
  const hi = Math.max(spectral[0].radius, spectral.at(-1)!.radius) + halfSun;
  const step = (hi - lo) / 64;
  return seq(64, (i) => {
    const radius = lo + (i + 0.5) * step;
    let strength = 0;
    const contributions = spectral.map((v, j) => {
      const width =
        Math.abs(
          spectral[Math.min(150, j + 1)].radius -
            spectral[Math.max(0, j - 1)].radius,
        ) / 2;
      const chord = Math.sqrt(
        Math.max(0, 1 - ((v.radius - radius) / halfSun) ** 2),
      );
      const weight = (width * chord * v.power) / (0.5 * Math.PI * halfSun);
      strength += weight;
      return v.xyz.map((component) => component * weight);
    });
    return { radius, step, color: rgb(sum(contributions), 1, true), strength };
  });
}
const profiles = new Map<number, ReturnType<typeof buildProfile>>();
export function bowProfile(order: number) {
  if (!profiles.has(order)) profiles.set(order, buildProfile(order));
  return profiles.get(order)!;
}
