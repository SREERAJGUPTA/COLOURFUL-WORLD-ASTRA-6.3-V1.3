import {
  rad,
  clamp,
  seq,
  sum,
  xyz,
  waves,
  rgb,
  type Params,
  type P,
} from "./light.ts";
// Angular path through a homogeneous shell above a spherical surface.
// Solar transmittance is reported separately from geometric visibility.
export function sky(s: Params) {
  const e = Math.max(0, s.sun) * rad,
    H = 8400,
    R = 6371000;
  const mass =
    (Math.sqrt((R * Math.sin(e)) ** 2 + 2 * R * H + H * H) - R * Math.sin(e)) /
    H;
  const twilight = Math.exp(Math.min(0, s.sun) * 0.66);
  const height = clamp(((s.parcel ?? 3) * 1000) / H);
  const power = waves.map((w) => {
    const rayleigh = s.air === 0 ? 0 : 0.1 * (550 / w) ** 4;
    const aerosol = s.air === 2 ? (s.haze ?? 0.13) * (550 / w) ** 1.3 : 0;
    const tau = rayleigh + aerosol;
    const direct = Math.exp(-mass * tau);
    const source = 1.4 * (rayleigh * 0.75 + aerosol * 0.4);
    const density = (h: number) =>
      Math.exp(-tau * (mass * (1 - h) + h * 1.4)) * source * twilight;
    const t = tau * (mass - 1.4);
    // Exact integral of the exponential source over relative depth.
    const scattered =
      Math.abs(t) < 1e-6 ? density(0.5) : (density(1) - density(0)) / t;
    return { w, direct, scattered, rayleigh, aerosol, parcel: density(height) };
  });
  const color = (k: "direct" | "scattered", gain: number) =>
    rgb(sum(power.map((p) => xyz(p.w).map((v) => p[k] * v))), gain);
  return {
    mass,
    power,
    sun: color("direct", 1.1),
    sky: color("scattered", 3.3),
  };
}

// Antipodal pairs cancel the sine component of every Fourier mode.
// Uniform area follows from the square root of the radial quantile.
const modes = seq(12, (i) => ({
  k: 0.14 + 0.047 * i,
  theta: i * 2.399963,
  rate: 1.55 + i * 1.13 + i * i * 0.013,
  bias: (i + 1) ** 1.7,
}));
// Four concentric annuli have areas 1, 3, 5 and 7 in units of
// pi/16. Splitting them into 4, 12, 20 and 28 sectors makes the
// drawn areas identical to the numerical region weights.
export const patches = [0, 1, 2, 3].flatMap((i) => {
  const count = 4 * (2 * i + 1),
    da = (2 * Math.PI) / count,
    inner = i / 4,
    outer = (i + 1) / 4;
  return seq(count, (j) => ({ inner, outer, angle: i * 0.481 + da * j, da }));
});
export const discOffsets = patches.map(({ inner, outer, angle, da }) => {
  const r = Math.sqrt((inner ** 2 + outer ** 2) / 2),
    a = angle + da / 2;
  return [r * Math.cos(a), r * Math.sin(a)] as P;
});
const cache = new Map<string, number[][]>();
function weights(s: Params, size: number) {
  const aperture = s.aperture ?? 4,
    key = [size, s.correlation, aperture].join();
  if (!cache.has(key)) {
    if (cache.size > 128) cache.delete(cache.keys().next().value!);
    cache.set(
      key,
      modes.map(({ k, theta }) => {
        // Pupil averaging operates over millimetres, source offsets over
        // arcseconds. Their relative scale is set by the synthetic screen.
        const az = Math.cos(theta),
          el = Math.sin(theta);
        const pupil =
          discOffsets.reduce(
            (v, [x, y]) => v + Math.cos(k * aperture * 0.5 * (x * az + y * el)),
            0,
          ) / 64;
        const d = s.correlation ? 0 : size * 0.5;
        const source =
          discOffsets.reduce(
            (v, [x, y]) => v + Math.cos(k * d * (x * az + y * el)),
            0,
          ) / 64;
        return [pupil, source];
      }),
    );
  }
  return cache.get(key)!;
}
export function flux(t: number, s: Params, size: number, offset?: P) {
  if (s.vacuum || s.strength === 0) return 1;
  const gain = weights(s, size);
  let r = 0;
  for (let j = 0; j < modes.length; j++) {
    const m = modes[j];
    const spatial =
      offset && !s.correlation
        ? m.k *
          size *
          0.5 *
          (offset[0] * Math.cos(m.theta) + offset[1] * Math.sin(m.theta))
        : 0;
    r +=
      gain[j][0] *
      (offset ? 1 : gain[j][1]) *
      Math.sin(t * m.rate + s.seed * m.bias + spatial);
  }
  return (
    1 + r * s.strength * 0.00075 * (0.34 + 0.66 * Math.exp(-s.elevation / 21))
  );
}
