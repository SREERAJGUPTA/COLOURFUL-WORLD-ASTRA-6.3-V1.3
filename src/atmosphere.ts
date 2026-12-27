import { world } from "./orbit.ts";
import { sun } from "./solarCoast.ts";
import { mirage } from "./mirage.ts";
import { Pad, teal, plum, paper, fmt } from "./draw.ts";
import { discOffsets, series, flux } from "./air.ts";
import { patches } from "./skymodel.ts";
import { seq, clamp, type P } from "./light.ts";
export function atmosphere(p: Pad) {
  if (p.id === "C3" || p.id === "C4") mirage(p);
  else if (p.id === "C5" || p.id === "C6") night(p);
  else sun(p);
}
const starColour = "#8ee4eb",
  planetColour = "#ffb891",
  dark = "#071329d8";
function inspector(p: Pad, center: P, r: number, signal: number) {
  const { c, w, h, s } = p;
  const [x, y] = center;
  const size = s.size;
  const radius = size ? r * Math.max(0.12, size / 60) : 2.8;
  const levels = discOffsets.map((offset) => flux(s.time, s, size, offset));
  p.dot(center, r + 4, dark, "#ffffff70");
  // Each drawn area carries 1/64 of the total. Colour contrast is
  // deliberately expanded in the inspector, never in the flux graph.
  for (let i = 0; i < 64 && size; i++) {
    const { inner, outer, angle, da } = patches[i];
    const level = clamp(0.5 + 2.8 * (levels[i] - 1));
    c.beginPath();
    c.arc(x, y, outer * radius, angle, angle + da);
    c.arc(x, y, inner * radius, angle + da, angle, true);
    c.closePath();
    c.fillStyle =
      "rgb(" +
      [74 + 181 * level, 98 + 146 * level, 160 + 42 * level]
        .map(Math.round)
        .join(",") +
      ")";
    c.fill();
  }
  if (!size) p.dot(center, radius, paper);
  p.tag(
    (size ? "Ø " + size + "″" : "Point") +
      (w > 595 ? " · " + (size ? "64 regions" : "1 region") : ""),
    [x, y - r - 24],
    planetColour,
    dark,
  );
  p.tag(
    (size ? "Mean " : "Point ") + fmt(signal, 3) + "×",
    [x, y + r + 23],
    paper,
    dark,
  );
  if (w > 700 && h > 320 && size)
    p.tag(
      "Range " +
        fmt(Math.min(...levels) * (s.luminosity ?? 1), 2) +
        "–" +
        fmt(Math.max(...levels) * (s.luminosity ?? 1), 2) +
        "×",
      [x, h * 0.646],
      paper,
      dark,
    );
}
function inspectRays(p: Pad, u: P, planet: boolean) {
  const { w, h, s, c } = p;
  const [x, y] = u;
  const sc = s.zoomAir;
  const amp = s.vacuum ? 0 : s.strength / 100;
  const L = Math.min(0.115 * w, 48 * sc);
  const Y = Math.max(0.435 * h, y + 0.053 * h);
  const end = h * 0.659;
  const mid = (y + end) / 2;
  const phase = s.time * 1.15 + s.seed;
  c.save();
  c.globalAlpha = clamp((s.opacity ?? 75) / 100);
  // The ray spacing is enlarged to show light entering the pupil.
  // Turbulence bands are explanatory. Values come from the same
  // drifting, seeded screen sampled by the point and the entire disc.
  if (amp) {
    for (let i = 0; i < 3; i++) {
      const points = seq(
        49,
        (k) =>
          [
            x - L + (2 * L * k) / 48,
            Y +
              i * 5 +
              Math.sin(0.21 * k + phase * (1 + 0.18 * i) + i) * amp * 3,
          ] as P,
      );
      p.line(points, "#53cfe9a9", 2.2);
    }
  }
  const fluxAtEye = flux(s.time, s, planet ? s.size : 0);
  for (let j = -2; j <= 2; j++) {
    const drift =
      L * 0.46 * (flux(s.time, s, planet ? s.size : 0, [j * 0.23, 0]) - 1);
    const spread = j * 0.125 * L;
    const reach = j * 0.08 * s.aperture * sc;
    const a: P = [x + (planet ? (spread * s.size) / 60 : 0), y + 3];
    const b: P = [x + spread + drift, mid],
      d: P = [x + reach + (1 - fluxAtEye) * spread, end];
    const ray = seq(25, (k) => {
      const t = k / 24;
      return [
        (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * d[0],
        (1 - t) * a[1] + t * d[1],
      ] as P;
    });
    p.line(
      s.step === 1 ? ray.slice(0, 13) : ray,
      !j ? "#ffeabc" : "#d4eff7ad",
      j ? 1 : 1.65,
      [],
      !j,
    );
  }
  const D = 2 + s.aperture * 0.62 * sc;
  p.line(
    [
      [x - D, end],
      [x + D, end],
    ],
    paper,
    3,
  );
  c.restore();
}
const backdrops = new Map<string, HTMLCanvasElement>();
function starField(p: Pad) {
  const { w, h, s } = p,
    d = p.c.getTransform().a,
    key = [w, h, s.vacuum, d].join();
  let image = backdrops.get(key);
  if (!image) {
    image = document.createElement("canvas");
    image.width = w * d;
    image.height = h * d;
    const c = image.getContext("2d")!;
    c.scale(d, d);
    const layer = new Pad(c, w, h, s, p.id, false, false);
    layer.photo("summit", 0.657, 0.66);
    layer.fill(s.vacuum ? "#020716b8" : "#08152722");
    // A static stellar field isolates the selected measurement targets.
    for (let i = 1; i <= (s.vacuum ? 1120 : 290); i++) {
      const x = w * ((i * 0.751417) % 1),
        y = h * 0.643 * ((i * i * 0.3711) % 1);
      const magnitude = ((i * 0.25193113) % 1) ** 4;
      c.globalAlpha = 0.18 + 0.67 * magnitude;
      layer.dot([x, y], 0.39 + 0.83 * magnitude, i % 4 ? "#ecf3fe" : "#ffedcc");
    }
    c.globalAlpha = 1;

    if (layer.missing) {
      p.missing = true;
      return;
    }
    if (backdrops.size > 2) backdrops.delete(backdrops.keys().next().value!);
    backdrops.set(key, image);
  }
  p.c.drawImage(image, 0, 0, w, h);
}
function night(p: Pad) {
  const { c, w, h, s } = p,
    pair = p.id === "C6",
    t = s.time;
  if (p.trace && s.study === 4) p.fill("#101c32");
  else starField(p);
  if (p.trace && s.study === 1 && !s.vacuum && s.strength) {
    c.save();
    for (let j = 0; j < 15; j++) {
      const q = seq(82, (i) => {
        const u = i / 81;
        const response = flux(s.time, { ...s, seed: s.seed + j * 0.1 }, 40, [
          u - 0.5,
          j / 15 - 0.5,
        ]);
        return [w * u, h * (0.42 + j * 0.013 + 0.14 * (response - 1))] as P;
      });
      p.line(q, j % 3 === 0 ? "#85def369" : "#a2dff229", j % 3 === 0 ? 1.4 : 2);
    }
    c.restore();
  }
  const inspect =
    pair && !!(s.disc || (p.trace && s.study !== 1)) && !s.compare && h >= 170;
  const mean = s.luminosity ?? 1;
  const star = series(s, t, 0),
    planet = pair ? series(s, t, s.size) : star;
  const source = (j: number) =>
    pair
      ? inspect
        ? j
          ? 0.465
          : 0.152
        : s.compare
          ? j
            ? 0.794
            : 0.397
          : j
            ? 0.69
            : 0.31
      : s.compare
        ? 0.63
        : 0.5;
  const scope = !s.compare && !p.trace && s.scope;
  if (scope) {
    const radius = Math.min(w * (pair ? 0.211 : 0.324), h * 0.271);
    for (let j = 0; j < (pair ? 2 : 1); j++) {
      const x = w * (pair ? (j ? 0.714 : 0.286) : 0.5),
        y = h * 0.346;
      const g = c.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, "#0e2042");
      g.addColorStop(0.97, "#010710");
      g.addColorStop(1, "#42617a");
      p.dot([x, y], radius + 6, "#0a0d16", "#b8c8cc");
      p.dot([x, y], radius, g);
      const signal = j ? planet.y[120] * mean : star.y[120];
      c.save();
      c.globalAlpha = 1 - Math.exp(-signal * 1.38);
      if (!j || s.size === 0) {
        const sheen = c.createRadialGradient(x, y, 0, x, y, radius * 0.47);
        sheen.addColorStop(0, "#fff");
        sheen.addColorStop(0.085, "#e3f6ff");
        sheen.addColorStop(0.28, "#6593dd77");
        sheen.addColorStop(1, "transparent");
        p.dot([x, y], radius * 0.48, sheen);
        for (let i = 0; i < 4; i++)
          p.dot(
            [x, y],
            radius * (0.075 + 0.046 * i),
            "transparent",
            "#b5dbff22",
          );
      } else world(p, [x, y], (radius * s.size) / 77, 0, false);
      c.restore();
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI * 0.5;
        p.line(
          [
            [x + Math.cos(a) * radius * 0.84, y + Math.sin(a) * radius * 0.84],
            [x + Math.cos(a) * radius * 0.98, y + Math.sin(a) * radius * 0.98],
          ],
          "#d9eeff94",
          1,
        );
      }
      p.tag(
        j ? "Planet · " + s.size + "″" : "Star · point",
        [x, y - radius - 22],
        j ? planetColour : starColour,
        dark,
      );
      p.tag(fmt(signal, 3) + "×", [x, y + radius + 21], paper, dark);
    }
    if (w > 620)
      p.tag("Magnified · field 154″", [w * 0.14, h * 0.64], paper, dark, true);
    else p.tag("154″ field", [w * 0.5, 21], paper, dark, true);
  } else
    for (let j = 0; j < (pair ? 2 : 1); j++) {
      const x = w * source(j);
      const lo = p.trace ? 0.39 : 0.53;
      const hi = Math.min(lo, Math.max((p.trace ? 87 : 54) / h, 0.145));
      const y = h * (lo - ((lo - hi) * s.elevation) / 85);
      const signal = (j ? mean : 1) * (j ? planet : star).y[120];
      const u: P = [x, y];
      // Identical monotone transfer for both targets. A fixed centroid
      // avoids confusing angular image motion with intensity fluctuations.
      const radius = Math.min(37, Math.max(16, w * 0.033));
      const glow = c.createRadialGradient(...u, 0, ...u, radius);
      glow.addColorStop(0, "#fffdfa");
      glow.addColorStop(0.16, "#e7eeffbd");
      glow.addColorStop(0.42, "#9fceff59");
      glow.addColorStop(1, "#92bcfa00");
      c.globalAlpha = 1 - Math.exp(-signal * 1.05);
      p.dot(u, radius, glow);
      p.dot(u, 3.3, paper);
      c.globalAlpha = 1;
      if (p.trace) inspectRays(p, u, !!j);
      const label = j ? "Planet" : "Star";
      const short = w < 390 && (inspect || s.compare);
      p.tag(
        label + (short ? "" : " · " + fmt(signal, 2) + "×"),
        [x, y - Math.min(37, y * 0.47)],
        j ? planetColour : starColour,
        dark,
      );
    }
  if (inspect && !scope)
    inspector(
      p,
      [w * 0.807, h * 0.339],
      Math.min(h * 0.145, w * 0.148, 85),
      planet.y[120] * mean,
    );
  if (s.vacuum && !p.trace && !scope && !s.compare)
    p.tag("Airless sky · no scintillation", [w * 0.5, 22], starColour, dark);
  if (p.trace && h >= 225)
    p.tag(
      s.vacuum
        ? "Air removed · fixed position"
        : "Bundle ×" + fmt(s.zoomAir) + " · illustrative air layers",
      [w * 0.5, 20],
      paper,
      dark,
    );
  const left = w * 0.063,
    L = w - 2 * left;
  const y = h * 0.846;
  const graphH = h * 0.249;
  p.box(left - 10, y - graphH / 2, L + 20, graphH, dark, 12);
  p.line(
    [
      [left, y],
      [left + L, y],
    ],
    "#aec6d2",
    1,
    [4, 4],
  );
  const extent = Math.max(
    0.44,
    ...star.y.map((a) => Math.abs(a - 1)),
    ...planet.y.map((a) => Math.abs(a * mean - 1)),
  );
  for (let j = 0; j < (pair ? 2 : 1); j++) {
    const col = j ? planetColour : starColour;
    const path = (j ? planet : star).y.map(
      (v, i) =>
        [
          left + (L * i) / 120,
          y - ((v * (j ? mean : 1) - 1) * graphH * 0.41) / extent,
        ] as P,
    );
    p.line(path, col, 2, j ? [6, 3] : []);
    p.dot(path[120], 3.3, col, dark);
  }
  if (h > 170)
    p.tag(
      "6 s · " + (w > 490 ? "relative flux · " : "") + "centre 1×",
      [w * 0.5, y - graphH * 0.334],
      paper,
      "transparent",
    );
  p.desc = pair
    ? planet.sd < star.sd * 0.98
      ? "Planet steadier"
      : planet.sd > star.sd * 1.02
        ? "Planet varies more"
        : "Similar variability"
    : s.strength && !s.vacuum
      ? "Star brightness varies"
      : "Steady intensity";
  p.detail =
    "Star σ/mean " +
    fmt(star.sd * 100, 2) +
    "%" +
    (pair
      ? " · planet " +
        fmt(planet.sd * 100, 2) +
        "% · " +
        (mean === 1 ? "matched means" : "planet mean " + fmt(mean, 2) + "×")
      : " · fixed position · seed " + s.seed);
}
