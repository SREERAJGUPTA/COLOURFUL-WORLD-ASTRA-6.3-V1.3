import { rad, clamp, seq, type Params, type P } from "./light.ts";
const earth = 6371000;
// Local flat coordinates above a tangent plane. Add the sea sag to obtain altitude.
export function profile(s: Params, sea: boolean, z: number) {
  if (!sea) {
    const ambient = s.ambient ?? 25,
      T = ambient + 273.15,
      hot = s.heat * Math.exp(-Math.max(0, z) / s.layer),
      excess = (0.00027 * 298.15) / (T + hot);
    return {
      n: 1 + excess,
      g: (excess * hot) / ((T + hot) * s.layer),
      temp: ambient + hot,
    };
  }
  if (s.profile < 2)
    return {
      n: 1.00029 - s.profile * z * 1.25e-7,
      g: -s.profile * 1.25e-7,
      temp: 8 + s.profile * z * 0.14,
    };
  const width = s.inversionDepth ?? 1.7,
    half = (s.jump ?? 12) / 2,
    u = Math.tanh((z - s.inversion) / width);
  return {
    n: 1.00029 - half * 1e-6 * (1 + u),
    g: (-half * 1e-6 * (1 - u * u)) / width,
    temp: 8 + half * (1 + u),
  };
}
export function airPath(
  s: Params,
  sea: boolean,
  a: number,
  record = false,
  step = 1,
) {
  const limit = sea ? s.km * 1000 : Math.max(50, (s.range ?? 1100) - s.advance),
    curv = sea ? 1 / earth : 0,
    width = sea && s.profile === 2 ? (s.inversionDepth ?? 1.7) : 2;
  let x = 0,
    y = sea ? s.eye : s.roadEye,
    m = Math.tan(a),
    z = y,
    ground = false,
    turn = false;
  const points: P[] = record ? [[0, y]] : [];
  while (x < limit) {
    const f = profile(s, sea, z),
      k = (f.g / f.n) * (1 + m * m) * (1 - m * x * curv);
    // Midpoint integration of y'' in horizontal distance. Bound altitude travel in thin layers.
    const h = Math.min(
      limit - x,
      step *
        Math.min(
          sea ? 100 : 16,
          (sea
            ? Math.min(0.24, 0.12 * width + 0.13 * Math.abs(s.inversion - z))
            : s.layer * 0.18) /
            (Math.abs(m + x * curv) + 1e-6),
          Math.sqrt(
            (sea ? Math.min(0.05, 0.018 * width) : 0.004) /
              (Math.abs(k) + 1e-12),
          ),
        ),
    );
    const v = m + (k * h) / 2,
      X = x + h / 2,
      g = profile(s, sea, y + (v * h) / 2 + (X * X * curv) / 2);
    const next = m + ((h * g.g) / g.n) * (1 + v * v) * (1 - v * X * curv);
    if (m < 0 && next >= 0) turn = true;
    const zNext = y + v * h + ((x + h) ** 2 * curv) / 2;
    if (zNext <= 0) {
      // Interpolate the intersection within this short integration
      // interval, keeping recorded paths on or above the surface.
      const u = z / (z - zNext);
      m += (next - m) * u;
      x += h * u;
      y = (-x * x * curv) / 2;
      z = 0;
      if (record) points.push([x, y]);
      ground = true;
      break;
    }
    m = next;
    y += v * h;
    x += h;
    z = zNext;
    if (record) points.push([x, y]);
  }
  return { a, z, x, y, m, ground, turn, points };
}
export function fan(s: Params, sea: boolean, step = 1) {
  const n = sea ? 381 : 151,
    span = sea ? 0.013 : 0.024;
  const rays = seq(n, (i) =>
    airPath(s, sea, (i / (n - 1) - 0.5) * span, false, step),
  );
  const roots: number[] = [];
  for (let j = 1; j < n; j++) {
    let a = rays[j - 1],
      b = rays[j];
    if (!sea || a.ground || b.ground || (a.z - 12) * (b.z - 12) > 0) continue;
    for (let k = 0; k < 14; k++) {
      const m = airPath(s, sea, (a.a + b.a) / 2, false, step);
      if ((m.z - 12) * (a.z - 12) > 0) a = m;
      else b = m;
    }
    if (!roots.length || Math.abs(roots.at(-1)! - a.a) > 1e-7) roots.push(a.a);
  }
  return { rays, roots, span };
}
// A near-full Moon at a different declination avoids placing it
// in Earth's shadow. Fixed mean parallax, no calendar ephemeris.
export function moonAltitude(s: Params, H: number) {
  const dec = (-s.dec + 3) * rad,
    lat = s.lat * rad,
    hour = (H / 240 - 180) * rad;
  const sine =
    Math.sin(lat) * Math.sin(dec) +
    Math.cos(lat) * Math.cos(dec) * Math.cos(hour);
  return (
    Math.atan2(
      sine - Math.sin(0.95 * rad),
      Math.sqrt(Math.max(0, 1 - sine * sine)),
    ) / rad
  );
}
export function solar(s: Params, set: boolean) {
  const lat = s.lat * rad,
    dec = s.dec * rad,
    a = Math.sin(lat) * Math.sin(dec),
    b = Math.cos(lat) * Math.cos(dec);
  const event = (arc: number) =>
    (Math.acos((Math.sin((-arc / 60) * rad) - a) / b) / rad) * 240;
  const clear = event(16),
    air = event(16 + (s.gradient ?? 34)),
    base = Number.isFinite(clear) ? clear : Number.isFinite(air) ? air : 21600;
  const H = (set ? base : -base) + s.clock;
  const altitude =
    Math.asin(clamp(a + b * Math.cos((H / 240) * rad), -1, 1)) / rad;
  const lift =
    (s.refraction * (s.gradient ?? 34)) /
    60 /
    (1 + Math.max(0, altitude) * 0.48);
  return {
    clear,
    air,
    H,
    base,
    altitude,
    apparent: altitude + lift,
    shift: air - clear,
    visible: altitude + lift + 16 / 60 >= -1e-9,
  };
}
export function cell(scatter: number, absorb: number, length = 0.2) {
  const k = scatter + absorb,
    tau = k * length,
    T = Math.exp(-tau);
  const side = k ? (scatter / k) * (1 - T) * Math.exp(-k * 0.025) * 0.75 : 0;
  return { tau, T, side };
}
export function chamber(s: Params, clear = false) {
  const m = clear ? 0 : (s.medium ?? 3);
  const loading = clear ? 0 : s.concentration * 0.01;
  const mu =
    0.015 +
    loading *
      [0, 0, 1.1, 1.7, 3.2, 1.45][m] *
      (s.particle ? 3 / 1.7 : (550 / s.wave) ** 4);
  const angle = ((s.angle ?? 90) * Math.PI) / 180,
    direct = (s.intensity ?? 100) * 0.01;
  const g = s.particle ? 0.64 : 0;
  const weight = g
    ? (1 - g * g) / (1 + g * g - 2 * g * Math.cos(angle)) ** 1.5
    : 1 + Math.cos(angle) ** 2;
  const r =
    !clear && s.remove
      ? cell(0, 0)
      : cell(mu, 0.01 + (m === 1 ? loading * 0.85 : 0), (s.path ?? 20) / 100);
  return {
    ...r,
    T: r.T * direct,
    side: direct * Math.min(1 - r.T, r.side * weight),
  };
}
export { sky, flux, discOffsets } from "./skymodel.ts";
import { flux } from "./skymodel.ts";
export function series(s: Params, t: number, size: number) {
  const y = seq(121, (i) => flux(t - 6 + i / 20, s, size)),
    avg = y.reduce((a, b) => a + b) / y.length;
  return {
    y,
    sd: Math.sqrt(y.reduce((a, b) => a + (b - avg) ** 2, 0) / y.length) / avg,
  };
}
