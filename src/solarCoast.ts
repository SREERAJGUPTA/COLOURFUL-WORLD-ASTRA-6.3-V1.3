import { Pad, fmt, ink, plum, teal, paper } from "./draw.ts";
import { type P, clamp, rad, seq, tint } from "./light.ts";
import { solar, sky, moonAltitude } from "./air.ts";
import { seascape } from "./ocean.ts";
import { dayFraction } from "./atmosphereControls.ts";
const clock = (seconds: number) =>
  isFinite(seconds)
    ? new Date(Math.round(seconds) * 1000).toISOString().slice(11, 19)
    : "—";
const breath = (n: number) => {
  const u = clamp(n);
  return u * u * (3 - 2 * u);
};
import { orbit } from "./orbit.ts";
function twilight(p: Pad, alt: number, horizon: number, vacuum: boolean) {
  const { c, w } = p;
  const gain = vacuum ? 0.85 : breath((-alt - 1.5) / 7);
  if (!gain) return;
  c.fillStyle = "#fff7dd";
  for (let i = 1; i <= 125; i++) {
    const x = ((i * 0.618033) % 1) * w,
      y = ((i * i * 0.31291) % 1) * horizon * 0.91;
    c.globalAlpha =
      gain * (0.19 + 0.77 * ((i * 0.737) % 1)) * (1 - y / horizon);
    c.fillRect(x, y, i % 5 ? 1 : 1.7, i % 5 ? 1 : 1.7);
  }
  c.globalAlpha = 1;
}
function dial(p: Pad, a: ReturnType<typeof solar>, set: boolean) {
  const { s, w, h, c } = p;
  if (!p.labels || h < 125) return;
  const x = w * 0.18,
    l = 0.64 * w,
    y = h * 0.945;
  const t = (sec: number) => x + l * (0.5 + sec / 5400);
  p.line(
    [
      [x, y],
      [x + l, y],
    ],
    "#fffefcbf",
    1,
  );
  for (const [v, col] of [
    [a.clear, paper],
    [a.air, "#ffbc63"],
  ] as const) {
    const px = t((v - a.base) * (set ? 1 : -1));
    if (px >= x && px <= x + l) p.dot([px, y], 4, col, "#412c44");
  }
  p.dot([t(s.clock), y], 5.8, plum, paper);
  c.globalAlpha = 1;
}
function limb(p: Pad) {
  const { w, h, c, s } = p,
    set = p.id === "C2",
    moon = !!s.moon && set;
  const a = solar(s, set),
    extent = s.lens === 1 ? 0.068 : s.lens === 2 ? 0.54 : 0.27;
  const alt = moon ? moonAltitude(s, a.H) : a.altitude;
  const shift = moon
    ? (s.refraction * (s.gradient ?? 34)) / (60 * (1 + 0.48 * Math.max(0, alt)))
    : a.apparent - a.altitude;
  const apparent = alt + shift;
  const scale =
      h *
      (s.lens === 0
        ? Math.min(
            extent,
            (apparent > 0 ? 0.49 : 0.3) / Math.max(0.35, Math.abs(apparent)),
          )
        : s.lens === 1
          ? 0.042
          : extent),
    horizon = h * 0.584,
    x = 0.5 * w,
    y = horizon - apparent * scale;
  const r = (scale * (moon ? 15.5 : 16)) / 60;
  const visible = breath((horizon - y + r) / (2 * r));
  const daylight = sky({ sun: a.altitude, air: 1 });
  seascape(p, a.altitude, x, y, horizon, daylight.sky, visible);
  twilight(p, a.altitude, horizon, false);
  c.save();
  c.beginPath();
  c.rect(0, 0, w, horizon);
  c.clip();
  if (moon) {
    const fill = c.createRadialGradient(
      x - r * 0.45,
      y - r * 0.5,
      0.1,
      x,
      y,
      r,
    );
    fill.addColorStop(0, "#fffdf4");
    fill.addColorStop(0.83, "#e7e6df");
    fill.addColorStop(1, "#959ca4");
    p.dot([x, y], r, fill);
  } else {
    // Keep a hard limb, including near a grazing ray. Never smear the rim.
    const fill = c.createLinearGradient(x, y - r, x, y + r);
    fill.addColorStop(0, "#fff4c1");
    fill.addColorStop(0.25, "#fff4c1");
    fill.addColorStop(1, daylight.sun);
    p.dot([x, y], r, fill);
  }
  c.restore();
  if (p.trace) {
    if (s.study === 1 || s.study === 4)
      limbSection(p, alt, apparent, moon, set && !moon);
    else orbit(p, alt, apparent, set && !moon, moon);
  } else {
    if (s.refraction && p.labels && Math.abs(alt * scale) < 0.35 * h) {
      const trueY = horizon - alt * scale;
      c.setLineDash([4, 4]);
      p.dot([x, trueY], r, "transparent", paper);
      c.setLineDash([]);
      if (!s.compare || h > 145)
        p.tag("True centre", [x + r + 68, trueY], plum);
    }
    if (!s.compare && w > 500 && h > 195)
      p.tag("Sea horizon", [w * 0.12, horizon + 20]);
    const title = moon
      ? "Full Moon · east"
      : (set ? "West" : "East") + " · " + clock(43200 + a.H);
    p.tag(title, [w * (s.compare ? 0.78 : 0.16), 23]);
    if (w > 560 && !s.compare)
      p.tag(
        s.lens === 1 ? "Wide horizon" : s.lens === 2 ? "Rim ×2" : "Limb view",
        [w * 0.87, 23],
      );
    if (!moon) dial(p, a, set);
  }
  const vis = apparent + (moon ? 15.5 : 16) / 60 >= -1e-9;
  p.desc = moon
    ? "Moonrise example · " + (vis ? "Moon visible" : "Moon below horizon")
    : (a.visible ? "Rim visible" : "Below horizon") +
      " · " +
      (!s.refraction && Number.isFinite(a.clear)
        ? "Geometric time"
        : Number.isFinite(a.shift)
          ? fmt(a.shift, 0) + " s " + (set ? "later" : "earlier")
          : "No paired crossing");
  p.detail =
    (moon ? "East · near-full Moon · " : "") +
    "Centre " +
    fmt(alt * 60) +
    "′ · apparent " +
    fmt(apparent * 60) +
    "′" +
    (moon
      ? " · illustrative full Moon only"
      : " · air " +
        clock(43200 + (set ? 1 : -1) * a.air) +
        " / off " +
        clock(43200 + (set ? 1 : -1) * a.clear));
  if (s.lens === 2 && Math.abs(apparent * scale) > h * 0.39)
    p.detail += " · try the wide lens";
}
function limbSection(
  p: Pad,
  alt: number,
  apparent: number,
  moon: boolean,
  west: boolean,
) {
  const { s, c, w, h } = p;
  const sign = west ? -1 : 1;
  const opacity = (s.opacity ?? 75) / 100;
  const eye: P = [w * (west ? 0.84 : 0.16), h * 0.575];
  const L = w * 0.66 * sign;
  const mag =
    h *
    Math.min(0.235, 0.24 / Math.max(0.12, Math.abs(alt), Math.abs(apparent)));
  const trace = (t: number): P => [
    eye[0] + L * t,
    eye[1] - mag * (alt * t + (apparent - alt) * t * (1 - t)),
  ];
  const real: P = trace(1),
    virtual: P = [real[0], eye[1] - mag * apparent];
  c.save();
  c.fillStyle = "rgba(238,247,249," + (0.22 + 0.66 * opacity) + ")";
  c.fillRect(0, 0, w, h);
  const surface = (t: number): P => [
    eye[0] + L * t,
    eye[1] + h * (0.018 + 0.41 * t * t),
  ];
  function band(level: number, col: string) {
    const strip = seq(100, (i) => surface(i / 67 - 0.25));
    c.beginPath();
    c.moveTo(strip[0][0], h);
    for (const [x, y] of strip) c.lineTo(x, y - level);
    c.lineTo(strip.at(-1)![0], h);
    c.closePath();
    c.fillStyle = col;
    c.fill();
  }
  const z = s.altLayer ?? 3;
  const dz = 0.014 * h;
  for (let i = 6; i > 0; i--) band(i * 4 * dz, "#78b9c719");
  band((z + 1) * dz, "#fcbb6854");
  band(z * dz, "#c5e7ed94");
  band(0, "#174c6799");
  const n = 1 + 0.00029 * Math.exp(-z / 8.4);
  c.restore();
  p.line([eye, [real[0] + sign * w * 0.1, eye[1]]], ink, 1.5, [3, 6]);
  p.line([eye, real], "#56473c", 1, [2, 5]);
  if (s.refraction && s.step !== 1) p.line([eye, virtual], teal, 2, [7, 6]);
  const path = seq(89, (i) => trace(1 - i / 88));
  const v = s.step === 1 ? path.slice(0, 45) : path;
  p.line(v, "#fff9e8", 5);
  p.line(v, plum, 2.5, [], true);
  if ((s.motion ?? 0) > 0)
    p.dot(
      v[Math.floor(((s.motion * 0.36) % 1) * v.length)],
      4,
      "#ffd56a",
      plum,
    );
  p.dot(real, 10, moon ? "#ffffed" : "#ffbe69", plum);
  if (s.refraction && s.step !== 1) p.dot(virtual, 9, "transparent", teal);
  p.dot(eye, 6, teal, paper);
  p.tag("Observer", [eye[0], eye[1] + 27]);
  p.tag("True " + (moon ? "Moon" : "Sun"), [real[0], real[1] + 25], plum);
  if (s.refraction && s.step !== 1)
    p.tag("Apparent", [virtual[0], virtual[1] - 25], teal);
  p.tag((west ? "West" : "East") + " · angles enlarged", [w * 0.5, 22], ink);
  if (h > 170)
    p.tag(fmt(z, 1) + " km · n ≈ " + fmt(n, 6), [w * 0.5, h - 20], ink);
  if (w > 665 && h > 215) {
    const left = w * 0.5 - Math.min(w * 0.155, 212),
      W = Math.min(w * 0.31, 424);
    const H = Math.min(0.236 * h, 110),
      Y = 43;
    // The inspection window covers a variable depth around the
    // selected layer while the neighbouring atmosphere stays visible.
    const scale = s.layerScale ?? 1;
    const lower = Math.max(0, z - 4 / scale),
      upper = lower + 8 / scale;
    p.box(left, Y, W, H, "#fffefcec", 12);
    const a = 1 + 0.00029 * Math.exp(-lower / 8.4),
      b = 1 + 0.00029 * Math.exp(-upper / 8.4);
    const point = (km: number): P => [
      left +
        W * (0.14 + 0.72 * ((1 + 0.00029 * Math.exp(-km / 8.4) - b) / (a - b))),
      Y + H * (0.82 - (0.65 * (km - lower)) / (upper - lower)),
    ];
    p.line(
      seq(49, (i) => point(lower + ((upper - lower) * i) / 48)),
      teal,
      2.2,
    );
    const selected = point(z);
    p.line(
      [
        [left + W * 0.08, selected[1]],
        [left + W * 0.92, selected[1]],
      ],
      plum,
      1,
      [4, 4],
    );
    p.dot(selected, 4, plum, paper);
    p.tag(
      fmt(upper, 1) + " km",
      [left + W * 0.81, Y + H * 0.19],
      ink,
      "transparent",
    );
    p.tag("n →", [left + W * 0.2, Y + H * 0.78], teal, "transparent");
    p.tag("Layer ×" + fmt(scale, 2), [w * 0.16, 22], teal);
  }
}
function spectralInstruments(
  p: Pad,
  light: ReturnType<typeof sky>,
  visible: number,
) {
  const { w, h, s, c } = p;
  if (!s.spectrum && s.spectrum !== undefined) return;
  const small = h < 175;
  const bh = Math.max(30, Math.min(78, h * 0.225));
  for (let j = 0; j < 2; j++) {
    const left = w * (j ? 0.524 : 0.076),
      l = w * 0.4,
      y = h - 8;
    p.box(left, y - bh, l, bh, "#0e1f30ce", Math.min(11, bh * 0.28));
    const x = left + l * 0.05,
      bw = (0.9 * l) / 61;
    light.power.forEach(({ w: wave, direct, scattered }, i) => {
      const value = j ? direct * visible : scattered * 3;
      c.fillStyle = tint(wave);
      c.fillRect(
        x + bw * i,
        y - 5,
        bw + 0.68,
        -(bh - (small ? 11 : 29)) * clamp(value),
      );
    });
    if (p.trace) {
      const pos = x + ((s.wave - 400) / 5 + 0.5) * bw;
      p.line(
        [
          [pos, y - bh + 22],
          [pos, y - 3],
        ],
        paper,
        1.2,
      );
    }
    if (!small)
      p.tag(
        j ? "Direct beam" : "Sky patch ×3",
        [left + l / 2, y - bh + 13],
        paper,
        "transparent",
      );
  }
}
function scatterPanel(
  p: Pad,
  light: ReturnType<typeof sky>,
  elevation: number,
  visible: number,
) {
  const { w, h, c, s } = p,
    opacity = clamp((s.opacity ?? 75) / 100);
  const f = (x: number, y: number): P => [x * w, y * h];
  const parcel = light.power[Math.round((s.wave - 400) / 5)];
  const west = !!s.west;
  const X = (t: number) => (west ? 1 - t : t);
  const eye = f(X(0.43), 0.646);
  const atom = f(X(0.215), 0.45 - (0.27 * s.parcel) / 8.4);
  const source = f(X(0.85), 0.61 - 0.445 * clamp(elevation / 75));
  c.fillStyle = "rgba(243,248,250," + (0.29 + 0.63 * opacity) + ")";
  c.fillRect(0, 0, w, h);
  const color = tint(s.wave);
  p.line([eye, [source[0], eye[1]]], ink, 1, [5, 6]);
  if (visible) {
    p.line([source, eye], paper, 5);
    p.line([source, eye], plum, 2.4, [], true);
    const pulse = ((s.motion ?? 0) * 0.28) % 1;
    const mark = (a: P, b: P, t: number, col: string) =>
      p.dot(
        [a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t],
        4.2,
        col,
        ink,
      );
    mark(source, eye, pulse, "#ffdd8c");
    if (s.air) {
      p.line([source, atom], "#1b2939", 4);
      p.line([source, atom], color, 2, [], true);
      if (s.step !== 1) {
        p.line([atom, eye], "#1b2939", 4);
        p.line([atom, eye], color, 1.8, [], true);
      }
      if (pulse < 0.6) mark(source, atom, pulse / 0.6, color);
      else if (s.step !== 1) mark(atom, eye, (pulse - 0.6) / 0.4, color);
      p.dot(atom, 6, color, ink);
      p.tag(
        fmt(s.parcel, 2) + " km · " + s.wave + " nm",
        [atom[0], atom[1] - 27],
        teal,
      );
    }
    p.dot(source, 10, light.sun, ink);
    p.tag("Direct", [source[0], source[1] - 29], plum);
  } else p.tag("Earth blocks the direct beam", [w * 0.5, h * 0.37], plum);
  p.dot(eye, 6, teal);
  p.tag("Eye", [eye[0], eye[1] + 24]);
  if (w > 600)
    p.tag(
      s.air ? "Scattering · schematic" : "No air parcel",
      [w * 0.5, 20],
      ink,
    );
  return parcel;
}
function scattering(p: Pad) {
  const { c, w, h, s } = p;
  const elevation = s.sun,
    light = sky(s);
  const apparent =
    elevation +
    s.refraction * (34 / 60) * Math.exp(-Math.max(elevation, 0) / 6);
  const x = w * (0.07 + 0.86 * dayFraction(s)),
    horizon = 0.584 * h;
  const r = Math.min(h * (s.skyMode ? 0.064 : 0.042), s.skyMode ? 34 : 22);
  const limb = 16 / 60;
  // Magnify both the disc and the first angular radius of its motion.
  // The rim then crosses at precisely the same angle used for the graph.
  const a = Math.abs(apparent);
  const y =
    horizon -
    Math.sign(apparent) *
      (r * clamp(a / limb) + (h * 0.394 * Math.max(0, a - limb)) / (75 - limb));
  const cut = clamp(apparent / limb, -1, 1);
  const visibility =
    (Math.acos(-cut) + cut * Math.sqrt(1 - cut * cut)) / Math.PI;
  seascape(p, elevation, x, y, horizon, light.sky, visibility);
  twilight(p, elevation, horizon, !s.air);
  c.save();
  c.beginPath();
  c.rect(0, 0, w, horizon);
  c.clip();

  const rgb = light.sun.match(/\d+/g)!.map(Number);
  const peak = Math.max(...rgb, 1);
  p.dot(
    [x, y],
    r,
    "rgb(" + rgb.map((v) => Math.round((v * 255) / peak)).join(",") + ")",
    "#fff8",
  );
  c.restore();
  if (p.trace) {
    const a =
      s.study === 1 || s.study === 4
        ? scatterPanel(p, light, apparent, visibility)
        : (orbit(p, elevation, apparent, !!s.west),
          light.power[Math.round((s.wave - 400) / 5)]);
    p.detail =
      s.wave +
      " nm · τ " +
      fmt((a.rayleigh + a.aerosol) * light.mass, 3) +
      " · parcel source " +
      fmt(a.parcel, 4) +
      " · direct " +
      fmt(a.direct * visibility * 100) +
      "%";
  } else {
    const label =
      elevation < -9
        ? "Night"
        : elevation < -4
          ? "Blue hour"
          : elevation < 0
            ? "Twilight"
            : elevation < 7
              ? "Golden hour"
              : elevation < 17
                ? s.west
                  ? "Evening"
                  : "Morning"
                : elevation > 65
                  ? "Midday"
                  : s.west
                    ? "Afternoon"
                    : "Daylight";
    if (!s.compare)
      p.tag(
        (s.skyMode ? "Red sky · " : "") + label + " · " + fmt(elevation) + "°",
        [w * (s.west ? 0.18 : 0.82), 24],
      );
    p.detail =
      "450 nm received " +
      fmt(light.power[10].direct * visibility * 100, 2) +
      "% · 650 nm " +
      fmt(light.power[50].direct * visibility * 100) +
      "% · enlarged disc";
  }
  spectralInstruments(p, light, visibility);
  p.desc = s.air
    ? visibility
      ? "Air path " + fmt(light.mass) + " × vertical"
      : "Sun below horizon"
    : "No scattered skylight";
}
export function sun(p: Pad) {
  if (p.id === "C7") scattering(p);
  else limb(p);
}
