import { Pad, pictures, ink, teal, paper, plum, fmt } from "./draw.ts";
import { type P, clamp, seq } from "./light.ts";
import { airPath, fan, profile } from "./air.ts";
import { heatField } from "./heat.ts";
import { seascape } from "./ocean.ts";
type MapField = ReturnType<typeof fan>;
type Ray = ReturnType<typeof airPath>;
const fields = new Map<string, MapField>();
const R = 6371000;
function field(p: Pad, sea: boolean) {
  const s = p.s;
  const key = [
    sea,
    s.eye,
    s.inversion,
    s.km,
    s.profile,
    s.jump,
    s.inversionDepth,
    s.roadEye,
    s.heat,
    s.ambient,
    s.layer,
    s.advance,
    s.range,
  ].join();
  if (!fields.has(key)) {
    if (fields.size >= 30) fields.delete(fields.keys().next().value!);
    fields.set(key, fan(s, sea));
  }
  return fields.get(key)!;
}

// The same launch angles and turning points drive each strip of the
// inferior image and the side section. A cut through the angular field
// compares the unchanged camera to the heated surface at the same instant.
function highway(
  p: Pad,
  map: MapField,
  range: number,
  px: number,
  horizon: number,
) {
  const { c, w, h, s } = p;
  const name = s.terrain ? "desert" : "road";
  const ho = s.terrain ? 412 / 887 : 0.5;
  const zoom = 1 + (0.33 * s.advance) / Math.max(310, range);
  p.photo(name, ho, 0.5, zoom);
  const im = pictures.get(name);
  if (!im?.complete || !im.naturalWidth) {
    p.missing = true;
    return;
  }
  const sh = im.height,
    sw = im.width,
    edge = (w * s.wipe) / 100;
  const k =
    Math.max(w / sw, (h * 0.5) / (sh * ho), (h * 0.5) / (sh * (1 - ho))) * zoom;
  c.save();
  c.beginPath();
  c.rect(edge, 0, w - edge, h);
  c.clip();
  heatField(p, map, im, k, ho, range, px, horizon);
  c.restore();
  if (s.wipe > 0 && s.wipe < 100) {
    p.line(
      [
        [edge, 0],
        [edge, h],
      ],
      "#fffeecdb",
      1.7,
    );
    if (!p.trace && w > 450) {
      p.tag("No heating", [w * 0.13, 25], ink);
      p.tag("Heated", [w * 0.87, 25], plum);
    }
  }
}
const hullCache = new Map<string, HTMLCanvasElement>();
function hull(image: HTMLImageElement, map: MapField, w: number, h: number) {
  // Folded branches of z(angle) naturally sample the vessel upside down.
  // Cache only the transparent ship and keep the water live behind it.
  const key = [
    w,
    h,
    map.rays[190].z,
    map.rays[140].z,
    map.rays[245].z,
    map.roots.join(),
  ].join();
  let canvas = hullCache.get(key);
  if (canvas) return canvas;
  if (hullCache.size >= 5) hullCache.delete(hullCache.keys().next().value!);
  canvas = document.createElement("canvas");
  const scale = Math.min(2, 1600 / w, 1400 / h);
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);
  const c = canvas.getContext("2d")!,
    sh = image.height;
  const rays = map.rays;
  const n = canvas.height,
    m = canvas.width;
  for (let j = 0; j < n; j++) {
    const k = (1 - (j + 0.5) / n) * (rays.length - 1),
      i = Math.floor(k);
    const lo = rays[i],
      hi = rays[i + 1];
    if (lo.ground && hi.ground) continue;
    const z = lo.z + (k - i) * (hi.z - lo.z);
    if (z < 0 || z > 30) continue;
    const sy = sh * (1 - z / 30);
    const slice = clamp(
      (sh * Math.abs(hi.z - lo.z) * (rays.length - 1)) / n / 30,
      1,
      sh,
    );
    c.drawImage(
      image,
      0,
      clamp(sy - slice / 2, 0, sh - slice),
      image.width,
      slice,
      0,
      j,
      m,
      1,
    );
  }
  hullCache.set(key, canvas);
  return canvas;
}
function port(
  p: Pad,
  map: MapField,
  range: number,
  px: number,
  horizon: number,
  cx: number,
) {
  const { w, h, c, s } = p;
  // Search for the upper edge of the sea in the same angular field.
  // Outside the ship we use the same local profile, extended to 22 km.
  const probe = { ...s, km: 22 };
  let a = -0.0065,
    b = 0;
  for (let i = 0; i < 12; i++) {
    const q = (a + b) / 2;
    if (airPath(probe, true, q).ground) a = q;
    else b = q;
  }
  const boundary = horizon - px * a;
  seascape(p, 36, w * 0.4, h * 0.25, boundary, "rgb(140,200,240)", 0, true);
  const im = pictures.get("vessel");
  if (!im?.complete || !im.naturalWidth) {
    p.missing = true;
    return;
  }
  const width = Math.min(
    w * (p.trace && w > 565 ? 0.41 : 0.845),
    (px * 118) / range,
  );
  const x = cx - width / 2;
  const frame = hull(im, map, width, h);
  const realY = horizon - (px * (12 - s.eye - range ** 2 / (2 * R))) / range;
  const actual = p.trace || s.ghost;
  if (actual) {
    c.save();
    c.globalAlpha = 0.29;
    c.drawImage(im, x, realY - (px * 18) / range, width, (30 * px) / range);
    c.restore();
  }
  c.save();
  c.globalAlpha = 1 - (0.19 * (s.km - 5)) / 8;
  c.drawImage(frame, x, horizon - h / 2, width, h);
  const haze = c.createLinearGradient(
    0,
    horizon - h * 0.33,
    0,
    horizon + h * 0.13,
  );
  haze.addColorStop(0, "#edfaff00");
  haze.addColorStop(0.74, "#d2e5ec55");
  haze.addColorStop(1, "#d9f4ff00");
  c.globalAlpha = clamp(s.km / 14);
  c.fillStyle = haze;
  c.fillRect(0, 0, w, h);
  if (map.roots.length === 1) {
    c.globalAlpha = 0.095;
    const base = horizon - px * map.roots[0] + (12 * px) / range;
    for (let j = 0; j < 15; j++) {
      const y = base + 2 * j;
      if (y <= boundary) continue;
      const srcY = h / 2 - px * map.roots[0] + (12 * px) / range - j * 3;
      c.drawImage(
        frame,
        0,
        (srcY / h) * frame.height,
        frame.width,
        3,
        x + 5 * Math.sin(s.motion * 1.45 + j * 2.4),
        y,
        width,
        1.6,
      );
    }
  }
  c.restore();
  if (actual) {
    const left = x + 0.04 * width,
      right = x + 0.96 * width;
    p.line(
      [
        [left, realY],
        [right, realY],
      ],
      paper,
      2.2,
      [5, 6],
    );
    p.line(
      [
        [left, realY],
        [right, realY],
      ],
      plum,
      1.2,
      [5, 6],
    );
    p.dot([left, realY], 4, plum, paper);
    map.roots.forEach((angle, i) => {
      const y = horizon - angle * px,
        col = i % 2 ? "#ffba6a" : "#9ff4ee";
      p.line(
        [
          [left, y],
          [right, y],
        ],
        "#123443",
        2.8,
      );
      p.line(
        [
          [left, y],
          [right, y],
        ],
        col,
        1.4,
      );
      p.dot([right, y], 3, col, ink);
    });
    if (w > 520 && h > 180)
      p.tag("Dashed · true 12 m mark", [cx, h * 0.9], plum);
  }
}
function rayInset(
  p: Pad,
  sea: boolean,
  range: number,
  eye: number,
  roots: number[],
  selected: Ray,
) {
  const { w, h, c, s } = p;
  const narrow = w <= 565;
  const isolated = s.study === 4,
    compact = s.study === 1;
  const W = isolated ? w - 20 : narrow ? w - 20 : w * (compact ? 0.405 : 0.53),
    H = isolated
      ? h - 20
      : narrow
        ? h * (compact ? 0.305 : 0.38)
        : h * (compact ? 0.51 : 0.77);
  const X = 10,
    Y = isolated ? 10 : narrow ? h - H - 6 : compact ? h * 0.405 : h * 0.095;
  if (isolated) p.fill("#f9f6f2");
  const alpha = clamp((s.opacity ?? 75) / 100);
  p.box(X, Y, W, H, "rgba(250,251,248," + (0.32 + 0.6 * alpha) + ")", 15);
  const left = X + W * 0.09,
    length = W * 0.82;
  const sag = sea ? range ** 2 / (2 * R) : 0;
  const top = sea ? Math.max(30 - sag, eye + 7) : Math.max(3, 0.0075 * range);
  const depth = sea ? sag + 1 : 1;
  const k = ((H * 0.67) / (top + depth)) * (s.mag ?? 1);
  const base = Y + H * 0.82 - depth * k + (s.mag - 1) * H * 0.22;
  const f = ([x, y]: P): P => [left + (length * x) / range, base - k * y];
  const terrain = (x: number) => -sag * (x / range) ** 2;
  const ground = seq(65, (i) =>
    f([(range * i) / 64, terrain((range * i) / 64)]),
  );
  const observer = f([0, eye]);
  c.save();
  c.beginPath();
  c.roundRect(X, Y, W, H, 14);
  c.clip();
  // Colour follows the local temperature, plotted above the curved sea.
  const colour = sea ? [91, 147, 177] : [233, 118, 51];
  const profileLimit = sea ? 30 : Math.max(2, s.layer * 6);
  for (let j = 0; j < 24; j++) {
    const z = (j * profileLimit) / 24;
    const temp = profile(s, sea, z).temp;
    const u = sea ? clamp((20 - temp) / 12) : clamp((temp - s.ambient) / 54);
    c.fillStyle = "rgba(" + colour.join() + "," + u * 0.27 + ")";
    c.beginPath();
    for (let [x, y] of ground) c.lineTo(x, y - z * k);
    for (let i = ground.length - 1; i >= 0; i--)
      c.lineTo(ground[i][0], ground[i][1] - (z + profileLimit / 24) * k - 0.5);
    c.fill();
  }
  p.line(ground, sea ? teal : "#9e603b", 2.2);
  if (sea) {
    p.line([ground[64], f([range, 30 - sag])], ink, 5);
    p.dot(f([range, 12 - sag]), 4, "#ffe299", ink);
  }
  const rays = sea ? roots : [-0.0075, -0.005, -0.0025, 0];
  if (s.step !== 1)
    p.line(
      [observer, f([range, eye + range * Math.tan(selected.a)])],
      ink,
      1.3,
      [5, 4],
    );
  const drawRay = (r: Ray, col: string, active: boolean) => {
    const pts = r.points.map(f).reverse();
    for (const point of pts)
      if (
        point[0] > X &&
        point[0] < X + W &&
        point[1] > Y &&
        point[1] < Y + H
      ) {
        p.hot.push(point);
        p.choices.push(r.a * 1000);
      }
    if (s.step === 1) pts.splice(Math.ceil(pts.length / 2));
    if (pts.length < 2) return;
    p.line(pts, paper, active ? 4.5 : 3.4);
    p.line(pts, col, active ? 2.45 : 1.7, [], true);
    const pos = (((s.motion ?? 0) * 0.33) % 1) * (pts.length - 1);
    const i = Math.floor(pos),
      u = pos - i,
      A = pts[i],
      B = pts[i + 1];
    if (B && (active || sea))
      p.dot(
        [A[0] + u * (B[0] - A[0]), A[1] + u * (B[1] - A[1])],
        3.6,
        "#ffe99d",
        col,
      );
  };
  for (const a of rays) drawRay(airPath(s, sea, a, true), teal, false);
  drawRay(selected, plum, true);
  p.dot(observer, 5, ink, paper);
  const z = profile(s, sea, sea ? s.inversion : 0);
  if (H > 120) {
    p.tag("Eye", [observer[0], observer[1] - 21], ink);
    p.tag(
      (sea
        ? "12 m mark"
        : selected.turn && !selected.ground
          ? "Sky ray"
          : "Sightline") +
        " · height ×" +
        fmt((k * range) / length, 0),
      [X + W * 0.5, Y + 17],
      teal,
    );
    if (H > 160)
      p.tag(
        (sea ? "Layer" : "Road") +
          " " +
          fmt(z.temp) +
          " °C · n ≈ " +
          fmt(z.n, 6),
        [X + W * 0.5, Y + H - 17],
        ink,
      );
  } else
    p.tag(
      (sea ? "Sea" : "Road") + " · vertical ×" + fmt((k * range) / length, 0),
      [X + W * 0.52, Y + 14],
      ink,
    );
  c.restore();
}
export function mirage(p: Pad) {
  const { s, w, h } = p,
    sea = p.id === "C4";
  const map = field(p, sea),
    { roots } = map;
  const selected = airPath(s, sea, s.look / 1000, true);
  const eye = sea ? s.eye : s.roadEye,
    range = sea ? s.km * 1000 : Math.max(50, s.range - s.advance);
  const horizon = h * (sea ? 0.584 : 0.5),
    px = h / (sea ? 0.013 : 0.054);
  const cx = sea && p.trace && w > 565 ? 0.765 * w : 0.5 * w;
  if (sea) {
    const c = p.c,
      z = p.trace || s.compare ? 1 : s.lens || 1;
    c.save();
    c.translate(cx, horizon);
    c.scale(z, z);
    c.translate(-cx, -horizon);
    port(p, map, range, px, horizon, cx);
    c.restore();
    if (!p.trace && !s.compare && s.split) {
      const q = new Pad(
        c,
        w,
        h,
        { ...s, profile: 0, ghost: 0, split: 0 },
        p.id,
        false,
        false,
      );
      c.save();
      c.beginPath();
      c.rect(0, 0, (w * s.split) / 100, h);
      c.clip();
      c.translate(cx, horizon);
      c.scale(z, z);
      c.translate(-cx, -horizon);
      port(q, field(q, true), range, px, horizon, cx);
      c.restore();
      p.line(
        [
          [(w * s.split) / 100, 0],
          [(w * s.split) / 100, h],
        ],
        paper,
        2,
      );
      p.tag("Neutral", [w * 0.12, 25]);
    }
    if (z > 1) {
      const R = Math.min(w * 0.385, h * 0.49);
      const g = c.createRadialGradient(
        cx,
        h * 0.5,
        R * 0.81,
        cx,
        h * 0.5,
        R * 1.32,
      );
      g.addColorStop(0, "#04091400");
      g.addColorStop(0.52, "#040914ce");
      g.addColorStop(1, "#040914f7");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      p.dot([cx, h * 0.5], R, "transparent", "#ffffff66");
      p.tag("Binoculars · " + z + "×", [cx, 26]);
    }
  } else highway(p, map, range, px, horizon);
  if (p.labels) {
    const q: P = [
      cx,
      horizon -
        ((s.look * px) / 1000) * (sea && !p.trace && !s.compare ? s.lens : 1),
    ];
    p.dot(q, 7, "transparent", ink);
    p.dot(q, 5.5, "transparent", paper);
    p.dot(q, 1.8, plum);
  }
  if (p.trace) {
    if (s.study === 1) {
      const target: P = [cx, horizon - (s.look * px) / 1000];
      const eye: P = [w * 0.89, h * 0.82];
      p.line([target, eye], "#16263c9a", 4);
      p.line([target, eye], "#fff1b7", 1.7, [5, 5], true);
      p.tag("Apparent direction", [w * 0.819, h * 0.785], ink);
    }
    rayInset(p, sea, range, eye, roots, selected);
    if (!sea && w > 565 && s.study !== 4) {
      const y = horizon - (s.look * px) / 1000;
      p.line(
        [
          [w * 0.56, y],
          [w * 0.965, y],
        ],
        paper,
        2,
        [3, 5],
      );
      p.dot([w * 0.59, y], 5, plum, paper);
      p.tag(fmt(s.look, 1) + " mrad", [w * 0.72, y - 25]);
    }
  } else if (!s.ghost)
    p.tag(
      sea
        ? s.km + " km · " + ["Neutral", "Looming", "Inversion"][s.profile]
        : "Dry asphalt · " + fmt(s.ambient + s.heat, 0) + " °C",
      [w * 0.5, h * 0.915],
    );
  p.desc = sea
    ? roots.length > 1
      ? "Superior mirage · " + roots.length + " paths"
      : !roots.length
        ? "12 m mark obscured"
        : s.profile === 1
          ? "Looming · upright"
          : s.profile === 0
            ? "Neutral · upright"
            : "One resolved path"
    : selected.ground
      ? "Ray meets the road"
      : selected.turn
        ? "Sky ray turns above the road"
        : "Direct sightline";
  p.detail = sea
    ? "12 m mark · " +
      (roots.length
        ? roots.map((a) => fmt(a * 1000, 2)).join(" / ") + " mrad"
        : "no resolved paths")
    : "Eye " +
      fmt(eye) +
      " m · " +
      fmt(s.look) +
      " mrad · " +
      fmt(selected.x, 0) +
      " m traced";
}
