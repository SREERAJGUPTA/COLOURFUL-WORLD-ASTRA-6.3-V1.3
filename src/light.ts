export type P = [number, number];
export type Params = Record<string, number>;
export const rad = Math.PI / 180,
  clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(x, b));
export const add = (p: P, q: P, s = 1): P => [p[0] + q[0] * s, p[1] + q[1] * s],
  sub = (p: P, q: P) => add(p, q, -1);
export const dot = (p: P, q: P) => p[0] * q[0] + p[1] * q[1],
  cross = (p: P, q: P) => p[0] * q[1] - p[1] * q[0];
export const dir = (a: number): P => [Math.cos(a), Math.sin(a)],
  perp = ([x, y]: P): P => [-y, x],
  rot = (p: P, a: number): P => [dot(p, dir(-a)), cross(dir(-a), p)];
export function unit(p: P): P {
  let d = Math.hypot(...p);
  if (!Number.isFinite(d) || !d) throw Error("Invalid direction");
  return [p[0] / d, p[1] / d];
}
export const seq = <T>(n: number, f: (i: number) => T) =>
  Array.from({ length: n }, (_, i) => f(i));
const fits = [
  [
    1.03961212, 0.231792344, 1.01046945, 0.00600069867, 0.0200179144,
    103.560653,
  ],
  [
    1.34533359, 0.209073176, 0.937357162, 0.00997743871, 0.0470450767,
    111.886764,
  ],
  [
    0.5684027565, 0.1726177391, 0.02086189578, 0.1130748688, 0.005101829712,
    0.01821153936, 0.02620722293, 10.69792721,
  ],
];
export function index(nm: number, medium = 0) {
  if (!(nm >= 400 && nm <= 700)) throw RangeError("Visible band only");
  if (medium === 3) return 1.5;
  let c = fits[medium],
    u = (nm * 0.001) ** 2,
    n = 1;
  for (let i = 0; i < c.length / 2; i++)
    n += (c[i] * u) / (u - c[i + c.length / 2]);
  return Math.sqrt(n);
}
// Normal points back into the incident medium.
export function bend(d: P, n: P, eta: number) {
  const a = clamp(-dot(d, n)),
    b = 1 - eta * eta * (1 - a * a),
    tir = b < 0,
    v = Math.sqrt(Math.max(b, 0));
  const rs = tir ? 1 : eta === 1 ? 0 : ((eta * a - v) / (eta * a + v)) ** 2;
  const rp = tir ? 1 : eta === 1 ? 0 : ((a - eta * v) / (a + eta * v)) ** 2;
  const r = 0.5 * (rs + rp);
  return {
    d: tir ? add(d, n, 2 * a) : add([eta * d[0], eta * d[1]], n, eta * a - v),
    tir,
    r,
    rs,
    rp,
    t: 1 - r,
    i: Math.acos(a),
    e: Math.acos(v),
  };
}
export function hit(p: P, d: P, poly: P[]) {
  let best = Infinity,
    h: { p: P; n: P; edge: boolean; face: number } | undefined;
  for (let j = 0; j < poly.length; j++) {
    const a = poly[j],
      u = sub(poly[(j + 1) % poly.length], a),
      q = sub(a, p),
      z = cross(d, u);
    if (Math.abs(z) < 1e-12) continue;
    const t = cross(q, u) / z,
      l = cross(q, d) / z;
    if (t > 1e-8 && t < best && l >= -1e-9 && l <= 1 + 1e-9) {
      best = t;
      h = {
        p: add(p, d, t),
        n: unit(perp(z > 0 ? u : sub(a, poly[(j + 1) % poly.length]))),
        edge: l < 1e-7 || l > 1 - 1e-7,
        face: j,
      };
    }
  }
  return h;
}
// Recover the rigid pose of a triangular prism in the drawing plane.
// AC is the base. The handedness changes when the fixture is inverted.
// Local geometry uses +y up to match the 3D camera.
export function prismPose([a, tip, c]: P[]) {
  const x = (a[0] + c[0]) * 0.5,
    y = (a[1] + c[1]) * 0.5;
  const dx = c[0] - a[0],
    dy = a[1] - c[1];
  const span = Math.hypot(dx, dy);
  const height = (dx * (y - tip[1]) - dy * (tip[0] - x)) / span;
  return {
    x,
    y: -y,
    heading: Math.atan2(dy, dx),
    flip: height < 0 ? -1 : 1,
    half: span * 0.5,
    rise: Math.abs(height),
  };
}
export const benchAngle = (s: Params) =>
  s.orientation === 1
    ? 0
    : s.orientation === 2
      ? 180
      : s.orientation === 3
        ? s.rotation
        : s.inc - s.apex / 2;
export function apparatus(s: Params, pair: boolean) {
  const a = s.apex * rad,
    h = 0.06 / Math.tan(a / 2),
    fixed = s.orientation === 1 || s.orientation === 2,
    angle = (fixed ? s.inc - s.apex / 2 : benchAngle(s)) * rad;
  const first = (
    [
      [-0.06, h / 3],
      [0, (-2 * h) / 3],
      [0.06, h / 3],
    ] as P[]
  ).map((p) => rot(p, angle));
  // Mate the downstream face even after a half turn.
  const edges = first.map((a, i) => {
    const b = first[(i + 1) % 3],
      v = sub(b, a);
    return {
      mid: add(a, v, 0.5),
      n: unit([v[1], -v[0]]),
      len: Math.hypot(...v),
    };
  });
  const { mid, n, len } = edges.reduce((a, b) => (a.n[0] > b.n[0] ? a : b)),
    twist = s.twist * rad;
  const offset = s.gap * 0.001 + len * 0.5 * Math.abs(Math.sin(twist));
  const shifted = add(mid, perp(n), (s.shift || 0) * 0.001);
  const pivot = add(shifted, n, offset);
  const raw = first.map((p) => rot(s.flip ? sub(p, mid) : sub(mid, p), twist));
  const extra = Math.max(
    0,
    -Math.min(...raw.map((p) => dot(p, n))) - offset + s.gap * 0.001,
  );
  const second = raw.map((p) => add(add(pivot, n, extra), p));
  const axis = dir(pair ? 0 : rad * 43),
    screen = add(pair ? [0, 0.032] : [0.02, 0.015], axis, s.distance * 0.001);
  const toFrame = (p: P): P => {
    if (!fixed) return p;
    const [x, y] = rot(p, -angle);
    return [x, s.orientation === 2 ? -y : y];
  };
  return {
    first: first.map(toFrame),
    second: second.map(toFrame),
    screen: toFrame(screen),
    axis: toFrame(axis),
    direction: toFrame([1, 0]),
    source: toFrame([-0.151, s.height * 0.001]),
    pair,
    fixed,
  };
}
type Bench = ReturnType<typeof apparatus>;
type Hit = ReturnType<typeof bend> & { p: P; n: P; face: number };
export function trace(b: Bench, n: number, off = 0, remove = false) {
  let p = add(b.source, perp(b.direction), off),
    d: P = b.direction,
    power = 1,
    sPower = 1,
    pPower = 1,
    status = "Transmitted",
    count = 0;
  const points = [p],
    hits: Hit[] = [];
  let pos = NaN;
  outer: for (const poly of b.pair && !remove
    ? [b.first, b.second]
    : [b.first]) {
    for (let j = 0; j < 9; j++) {
      const h = hit(p, d, poly);
      if (!h) {
        status = count ? "Missed second prism" : "Missed prism";
        break outer;
      }
      p = h.p;
      points.push(p);
      if (h.edge || Math.abs(dot(d, h.n)) < 1e-7) {
        status = h.edge ? "Edge contact" : "Grazing";
        power = 0;
        break outer;
      }
      const f = bend(d, h.n, j ? n : 1 / n);
      hits.push({ ...h, ...f });
      d = f.d;
      if (f.tir) status = "Internal reflection";
      else {
        sPower *= 1 - f.rs;
        pPower *= 1 - f.rp;
        power = (sPower + pPower) * 0.5;
        if (j) {
          count++;
          break;
        }
      }
      if (j === 8) {
        status = "Trapped";
        power = 0;
        break outer;
      }
    }
  }
  const t = dot(sub(b.screen, p), b.axis) / dot(d, b.axis);
  if (t > 0 && dot(d, b.axis) > 1e-8 && power) {
    const q = add(p, d, t),
      x = cross(b.axis, sub(q, b.screen));
    if (Math.abs(x) <= 0.09) {
      pos = x;
      points.push(q);
    }
  }
  if (!Number.isFinite(pos) && power) {
    points.push(add(p, d, 0.16));
    if (status === "Transmitted") status = "Off screen";
  }
  return {
    hits,
    points,
    power,
    pos,
    count,
    status,
    angle: Math.atan2(cross(b.direction, d), dot(b.direction, d)),
  };
}
export const waves = seq(61, (i) => 400 + i * 5),
  samples = [405, 445, 475, 530, 575, 605, 660];
export function xyz(w: number) {
  const g = (m: number, l: number, r: number) =>
    Math.exp(-0.5 * ((w - m) * (w < m ? l : r)) ** 2);
  return [
    1.056 * g(599.8, 0.0264, 0.0323) +
      0.362 * g(442, 0.0624, 0.0374) -
      0.065 * g(501.1, 0.049, 0.0382),
    0.821 * g(568.8, 0.0213, 0.0247) + 0.286 * g(530.9, 0.0613, 0.0322),
    1.217 * g(437, 0.0845, 0.0278) + 0.681 * g(459, 0.0385, 0.0725),
  ];
}
export function sum(colors: number[][]) {
  return [0, 1, 2].map((i) => colors.reduce((x, c) => x + c[i], 0));
}
const white = sum(waves.map(xyz));
export function rgb(c: number[], gain = 1, normalize = false) {
  const [x, y, z] = c.map((v, i) => (v / white[i]) * [0.95047, 1, 1.08883][i]);
  const v = [
    3.2406 * x - 1.5372 * y - 0.4986 * z,
    -0.9689 * x + 1.8758 * y + 0.0415 * z,
    0.0557 * x - 0.204 * y + 1.057 * z,
  ];
  return (
    "rgb(" +
    v
      .map((x) => {
        let a = clamp((x * gain) / (normalize ? Math.max(...v, 1e-10) : 1));
        return Math.round(
          255 * (a < 0.0031308 ? 12.92 * a : 1.055 * a ** (1 / 2.4) - 0.055),
        );
      })
      .join(",") +
    ")"
  );
}
export const tint = (w: number) => rgb(xyz(w), 1, true);
export const glassIndex = (nm: number, glass: number) =>
  index(nm, glass === 2 ? 3 : glass);
export function solveBench(s: Params, pair: boolean) {
  const b = apparatus(s, pair),
    probe = trace(b, glassIndex(s.wave, s.glass), 0, !!s.remove);
  const spectrum = (
    s.mode === 1 ? [s.wave] : s.mode === 2 ? samples : waves
  ).map((w) => {
    const n = glassIndex(w, s.glass),
      rays = seq(pair ? 11 : 3, (j) =>
        trace(b, n, (j / (pair ? 10 : 2) - 0.5) * s.slit * 0.001, !!s.remove),
      );
    const central = rays[(rays.length - 1) / 2],
      blocked = !!s.block && w < 490;
    const flux = blocked ? 0 : central.power;
    return { w, rays, central, flux, xyz: xyz(w) };
  });
  const valid = spectrum.filter(
    (t) => Number.isFinite(t.central.pos) && t.flux,
  );
  const angles = valid.map((t) => t.central.angle),
    spread = valid.length
      ? (Math.max(...angles) - Math.min(...angles)) / rad
      : NaN;
  const centre = valid.reduce((v, t) => v + t.central.pos, 0) / valid.length;
  function patch(at: number) {
    const weights = spectrum.map((k) =>
      k.rays.slice(1).reduce((p, t, i) => {
        const a = k.rays[i].pos,
          b = t.pos;
        if (!k.flux || !Number.isFinite(a + b)) return p;
        return (
          p +
          t.power *
            clamp(
              (Math.min(Math.max(a, b), at + 0.00055) -
                Math.max(Math.min(a, b), at - 0.00055)) /
                Math.max(1e-10, Math.abs(a - b)),
            )
        );
      }, 0),
    );
    const color = sum(spectrum.map((k, i) => k.xyz.map((v) => v * weights[i])));
    const total = color.reduce((a, b) => a + b, 0),
      xy = color.slice(0, 2).map((v) => v / total);
    const delta = Math.hypot(
      ...xy.map((v, i) => v - white[i] / white.reduce((a, b) => a + b, 0)),
    );
    return {
      weights,
      xy,
      delta,
      min: Math.min(...weights),
      color: rgb(color, 1 / 3),
    };
  }
  const patches = [-0.0018, 0, 0.0018].map((v) => patch(centre + v)),
    mid = patches[1];
  const overlap =
    pair &&
    !s.remove &&
    spectrum.every((t) =>
      t.rays.every((r) => r.count === 2 && Number.isFinite(r.pos)),
    ) &&
    mid.min > 1.2 &&
    mid.delta < 0.012;
  return { b, probe, spectrum, spread, patches, centre, overlap };
}
export function bow(n: number, p: number, b?: number) {
  const impact = b ?? Math.sqrt(((p + 1) ** 2 - n * n) / ((p + 1) ** 2 - 1));
  const i = Math.asin(impact),
    r = Math.asin(impact / n),
    D = p * Math.PI + 2 * i - 2 * (p + 1) * r;
  return { impact, radius: Math.abs(Math.PI - D), i, r };
}
export function drop(n: number, p: number, b: number) {
  let q: P = [-Math.sqrt(1 - b * b), p === 1 ? -b : b],
    d: P = [1, 0];
  const points: P[] = [[-2.6, q[1]], q];
  const entry = bend(d, q, 1 / n);
  d = entry.d;
  // A spherical drop has a single plane of incidence throughout a ray.
  // Preserve each polarisation through the whole path and average only once.
  let sPower = 1 - entry.rs,
    pPower = 1 - entry.rp;
  for (let j = 0; j <= p; j++) {
    q = unit(add(q, d, -2 * dot(q, d)));
    points.push(q);
    const f = bend(d, [-q[0], -q[1]], n);
    if (j < p) {
      d = add(d, q, -2 * dot(q, d));
      sPower *= f.rs;
      pPower *= f.rp;
    } else {
      d = f.d;
      sPower *= 1 - f.rs;
      pPower *= 1 - f.rp;
    }
  }
  points.push(add(q, d, 1.65));
  return { points, d, power: 0.5 * (sPower + pPower), sPower, pPower };
}

// The inset and its touch targets share the same detector response. Choose
// a representative transmitted wavelength, breaking equal responses by
// distance to the central ray. A dark pixel has no selectable wavelength.
export function detector(r: ReturnType<typeof solveBench>, s: Params) {
  const pair = r.b.pair,
    width = pair ? 0.012 : 0.026,
    sigma = 0.00024;
  const sources = r.spectrum
    .filter((k) => Number.isFinite(k.central.pos) && k.flux > 0)
    .map((k) => {
      const positions = k.rays.map((t) => t.pos).filter(Number.isFinite);
      return { ...k, lo: Math.min(...positions), hi: Math.max(...positions) };
    });
  if (!sources.length) return [];
  return seq(240, (i) => {
    const x = r.centre + width * (i / 239 - 0.5);
    const total = [0, 0, 0];
    let best = 0,
      nearest = Infinity,
      wave = 0;
    for (const k of sources) {
      const gap = Math.max(0, k.lo - x, x - k.hi);
      if (gap > 5 * sigma) continue;
      const response = k.flux * Math.exp(-0.5 * (gap / sigma) ** 2);
      for (let j = 0; j < 3; j++) total[j] += response * k.xyz[j];
      const dist = Math.abs(x - k.central.pos);
      if (response > best || (response === best && dist < nearest)) {
        best = response;
        nearest = dist;
        wave = k.w;
      }
    }
    const color = rgb(
      total,
      pair ? 1.35 : s.mode ? 8 : 6,
      s.mode === 1 && Math.abs(x - r.centre) < s.slit * 0.0005,
    );
    const lit = color.match(/\d+/g)?.some((v) => +v > 24);
    return { color, wave: lit ? wave : 0 };
  });
}

// A camera move or progressing trace changes projection only. Hold a few
// complete spectral solutions so two Compare views can alternate safely.
const recent: {
  key: string;
  rays: ReturnType<typeof solveBench>;
  strip: ReturnType<typeof detector>;
}[] = [];
export function sampleBench(s: Params, pair: boolean) {
  const key = [
    pair,
    s.apex,
    s.orientation,
    s.inc,
    s.rotation,
    s.twist,
    s.gap,
    s.shift,
    s.flip,
    s.distance,
    s.height,
    s.wave,
    s.glass,
    s.remove,
    s.mode,
    s.slit,
    s.block,
  ].join("/");
  const found = recent.find((record) => record.key === key);
  if (found) return found;
  const rays = solveBench(s, pair);
  const sample = { key, rays, strip: detector(rays, s) };
  if (recent.length === 3) recent.shift();
  recent.push(sample);
  return sample;
}
