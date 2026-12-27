import { shaft, volume } from "./shafts.ts";
import { shore } from "./weather.ts";
import { inspect, aerial, construction } from "./micro.ts";
import { mediaNames } from "./lessons.ts";
import { atmosphere } from "./atmosphere.ts";
import { Pad, pictures, ink, teal, plum, paper, fmt } from "./draw.ts";
import {
  bow,
  drop,
  rad,
  dir,
  clamp,
  seq,
  index,
  waves,
  tint,
  add,
  sub,
  dot,
  unit,
  type P,
} from "./light.ts";
import { bowProfile, contributingDrop } from "./rain.ts";
import { studio, projection } from "./studio.ts";
import {
  fan,
  profile,
  airPath,
  solar,
  sky,
  chamber,
  series,
  flux,
} from "./air.ts";
export function scene(p: Pad) {
  p.fill("#fbf9f5");
  switch (p.id) {
    case "B4":
    case "B5":
      rain(p);
      break;
    case "B6":
      cells(p);
      break;
    default:
      atmosphere(p);
  }
}
const arcs = new Map<string, { pad: Pad; img: HTMLCanvasElement }>();
function rain(p: Pad) {
  const { s, c, w, h } = p,
    second = p.id === "B5",
    order = s.order;
  const n = index(s.wave, 2),
    a = bow(n, order),
    crown = a.radius / rad - s.sun,
    selected = contributingDrop(s, a.radius);
  if (p.trace) return inspect(p);
  if (s.airborne) return aerial(p);

  // A cylindrical panorama keeps the horizon level. Project each solved
  // direction independently, including the marker and all pickable bands.
  const horizon = h * 0.754;
  const k = Math.min((h * 0.7) / (second ? 54 : 44), w / (second ? 116 : 98));
  const origin: P = [w / 2, horizon + k * s.sun];
  const project = (point: ReturnType<typeof contributingDrop>): P => [
    w / 2 + (k * point.az) / rad,
    horizon - (k * point.alt) / rad,
  ];
  const marker = project(selected);
  shore(p, k);
  if (s.mask !== 3) {
    const d = c.getTransform().a,
      key = [w, h, d, s.sun, s.mask, s.family, s.observer, second, s.band].join(
        ":",
      );
    let arc = arcs.get(key);
    if (!arc) {
      const img = document.createElement("canvas");
      img.width = Math.ceil(w * d);
      img.height = Math.ceil(h * d);
      const ctx = img.getContext("2d")!;
      ctx.scale(d, d);
      const pad = new Pad(ctx, w, h, s, p.id, false, false);
      paint(pad, ctx);
      arc = { pad, img };
      if (arcs.size > 2) arcs.delete(arcs.keys().next().value!);
      arcs.set(key, arc);
    }
    c.drawImage(arc.img, 0, 0, w, h);
    const { hot, choices, families, aims } = arc.pad;
    Object.assign(p, { hot, choices, families, aims });
  }
  function paint(p: Pad, c: CanvasRenderingContext2D) {
    c.save();
    c.beginPath();
    c.rect(0, 0, w, horizon);
    c.clip();
    // Keep the background sky in Alexander's band. Only the inner side
    // of the primary and outer side of the secondary receive this diffuse light.
    const azX = (x: number) =>
      w / 2 + (k * Math.atan((x - s.observer) / 1500)) / rad;
    const start = azX(s.mask === 2 ? 0 : -2300),
      end = azX(s.mask === 1 ? 0 : 2300);
    c.beginPath();
    c.rect(start, 0, end - start, horizon);
    c.clip();
    for (let family = 1; family <= (second ? 2 : 1); family++) {
      if (s.family && s.family !== family) continue;
      const rim = bow(index(410, 2), family).radius;
      const edge = seq(181, (i) => project(contributingDrop(s, rim, i - 90)));
      const path = new Path2D();
      if (family === 2) path.rect(0, 0, w, horizon);
      path.moveTo(...edge[0]);
      for (const pt of edge) path.lineTo(...pt);
      path.lineTo(edge.at(-1)![0], horizon + h);
      path.lineTo(edge[0][0], horizon + h);
      path.closePath();
      if (family === 1) c.fillStyle = "#f0f8ff25";
      else {
        const edgeFade = c.createRadialGradient(
          ...origin,
          (k * rim) / rad,
          ...origin,
          k * (rim / rad + 9),
        );
        edgeFade.addColorStop(0, "#edf7ff1a");
        edgeFade.addColorStop(1, "#edf7ff00");
        c.fillStyle = edgeFade;
      }
      if (!second || s.band) c.fill(path, "evenodd");
      for (const band of bowProfile(family)) {
        const width = Math.max(1.3, 0.35 * k);
        c.strokeStyle = band.color;
        c.lineWidth = width;
        c.globalAlpha = clamp(
          (17 * band.strength * band.step * k) / (rad * width),
        );
        c.beginPath();
        let active = false;
        for (let angle = -90; angle <= 90; angle += 1.5) {
          const q = contributingDrop(s, band.radius, angle);
          if (!q.visible && !(q.alt >= -1.5 * rad && q.alt <= 0)) {
            active = false;
            continue;
          }
          if (active) c.lineTo(...project(q));
          else c.moveTo(...project(q));
          active = true;
        }
        c.stroke();
      }
      c.globalAlpha = 1;
      for (const wave of [410, 450, 480, 530, 575, 605, 660]) {
        const radius = bow(index(wave, 2), family).radius;
        for (let angle = -90; angle <= 90; angle++) {
          const q = contributingDrop(s, radius, angle);
          if (!q.visible) continue;
          p.hot.push(project(q));
          p.choices.push(wave);
          p.families.push(family);
          p.aims.push(angle);
        }
      }
    }
    c.restore();
  }
  if (second && s.intensities && !s.compare) {
    const W = Math.min(w * 0.47, 283),
      x = w - W - 9,
      y = h - 113;
    p.box(x, y, W, 106, "#111c30e3", 14);
    for (const j of [1, 2]) {
      const values = waves.map((wl) => {
        const n = index(wl, 2);
        return drop(n, j, bow(n, j).impact).power;
      });
      const v = index(s.wave, 2);
      p.line(
        values.map((power, i) => [
          x + 12 + ((W - 24) * i) / 60,
          y + 99 - 730 * power,
        ]),
        j === 1 ? "#ffe08a" : "#8adbff",
        2,
      );
      p.tag(
        j + " ×  " + fmt(100 * drop(v, j, bow(v, j).impact).power, 2) + "%",
        [x + W * (j === 1 ? 0.25 : 0.75), y + 19],
        j === 1 ? "#ffe08a" : "#8adbff",
        "transparent",
        true,
      );
    }
    const tx = x + 12 + ((W - 24) * (s.wave - 400)) / 300;
    p.line(
      [
        [tx, y + 32],
        [tx, y + 100],
      ],
      tint(s.wave),
      2,
    );
  }
  if (s.anti && p.labels) {
    p.line(
      [
        [w / 2, horizon],
        [w / 2, Math.min(h, origin[1])],
      ],
      paper,
      1.4,
      [5, 4],
    );
    p.dot(origin, 5, plum, paper);
    p.tag("Antisolar · −" + s.sun + "°", [
      w / 2,
      Math.min(h - 20, origin[1] + 25),
    ]);
  }
  if (selected.visible && p.labels) {
    p.dot(marker, 7, tint(s.wave), paper);
    const offset = marker[1] > 47 ? -28 : 28;
    if (!s.compare || h > 185)
      p.tag(
        s.wave +
          " nm" +
          (s.observer ? " · x " + fmt(selected.x, 0) + " m" : ""),
        [marker[0], marker[1] + offset],
      );
  }
  p.tag("Sun behind you · " + s.sun + "°", [w * 0.18, h * 0.91]);
  if (s.construction && !s.compare) construction(p, a.radius);
  if (w > 530 && p.labels && selected.visible && crown > 3 && !s.compare) {
    const x = w / 2 + 18,
      y = horizon - k * crown;
    p.line(
      [
        [x - 5, y],
        [x + 5, y],
        [x, y],
        [x, horizon],
        [x - 5, horizon],
        [x + 5, horizon],
      ],
      "#ffffffcd",
      1.25,
      [4, 3],
    );
    p.tag(fmt(crown) + "°", [x + 35, (horizon + y) / 2]);
  }
  p.desc = !p.hot.length
    ? "No bow in visible rain"
    : (order === 2 ? "Secondary · red inside" : "Primary · red outside") +
      " · crown " +
      fmt(crown) +
      "°";
  p.detail =
    "Radius " +
    fmt(a.radius / rad, 2) +
    "° · " +
    (selected.visible
      ? "Drop x " +
        fmt(selected.x, 0) +
        " m · height " +
        fmt(selected.z, 0) +
        " m"
      : selected.reason);
}
const cellsCache = new Map<string, HTMLCanvasElement>();
function equipment(p: Pad, v: ReturnType<typeof projection>) {
  const { c, w, h, s } = p,
    scale = c.getTransform().a;
  const key = [
    w,
    h,
    scale,
    s.camera,
    s.yaw,
    s.path,
    s.remove,
    s.medium,
    s.concentration,
    s.quality,
  ].join("/");
  let img = cellsCache.get(key);
  if (!img) {
    img = document.createElement("canvas");
    img.width = Math.ceil(w * scale);
    img.height = Math.ceil(h * scale);
    const ctx = img.getContext("2d")!;
    ctx.scale(scale, scale);
    if (!studio(ctx, w, h, v, s, undefined, "cells")) return false;
    if (cellsCache.size >= 3)
      cellsCache.delete(cellsCache.keys().next().value!);
    cellsCache.set(key, img);
  }
  c.drawImage(img, 0, 0, w, h);
  return true;
}
function cells(p: Pad) {
  const { w, h, s, c } = p,
    v = projection(w, h, false, p.trace, 1);
  v.angle = 0;
  const cam = p.trace ? 0 : s.camera || 0;
  s.yaw = [0, 1.265, 0, -1.01, 0][cam];
  v.tilt = p.trace ? 0 : [0.46, 0.18, 0.06, 0.26, 0][cam];
  v.scale =
    Math.min(w / 0.508, h / 0.326) * (cam === 4 ? 1.93 : cam === 1 ? 1.12 : 1);
  v.cx = w * 0.49;
  v.cy = h / 2 - (cam === 4 ? 0.072 * v.scale : 0);
  const f = ([x, y]: P, z = 0): P => [
    v.cx + (x * Math.cos(s.yaw) + z * Math.sin(s.yaw)) * v.scale,
    v.cy +
      (y * Math.cos(v.tilt) -
        (z * Math.cos(s.yaw) - x * Math.sin(s.yaw)) * Math.sin(v.tilt)) *
        v.scale,
  ];
  const grad = c.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#0c1421");
  grad.addColorStop(0.8, "#24354b");
  grad.addColorStop(1, "#141c29");
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);
  if (s.setting && !p.trace) {
    if (s.setting >= 2) return shaft(p);
    p.photo("forest");
    const r = chamber(s);
    const source: P = [w * 0.27, h * 0.13];
    c.save();
    c.globalCompositeOperation = "screen";
    for (let i = 0; i < 16; i++) {
      const x = (0.12 + 0.79 * (i / 15) ** 0.79) * w;
      const end: P = [x, h * 1.1],
        dx = (0.003 + 0.04 * (1 + Math.sin(i * 9))) * w;
      const beam = c.createLinearGradient(...source, ...end);
      beam.addColorStop(0, paper);
      beam.addColorStop(0.42, tint(s.wave));
      beam.addColorStop(1, "#ffffff00");
      c.globalAlpha = clamp(r.side * 9) * (0.34 + 0.23 * Math.cos(i * 3));
      c.beginPath();
      c.moveTo(...source);
      c.lineTo(...end);
      c.lineTo(x + dx, end[1]);
      c.closePath();
      c.fillStyle = beam;
      c.fill();
    }
    c.globalAlpha = clamp(r.side * 6);
    for (let i = 0; i < 94; i++) {
      const t = 0.06 + 0.97 * ((i * 0.649 + 0.023 * s.motion) % 1);
      const x = source[0] + (0.47 * Math.sin(i * 5) + 0.29) * t * w;
      p.dot([x, source[1] + t * h], 0.6 + 0.6 * (1 + Math.cos(i)), "#fffce3cc");
    }
    c.restore();
    p.tag("Forest · " + s.wave + " nm", [w * 0.78, h * 0.87]);
    p.desc =
      r.side > 0.01
        ? "Scattering reveals the path"
        : "Very little light reaches the side";
    p.detail =
      mediaNames[s.medium] +
      " · " +
      s.angle +
      "° · relative signal " +
      fmt(r.side * 100) +
      "%";
    return;
  }
  if (!p.trace || s.study === 1) {
    p.photo("table");
    if (!cam || cam === 2)
      for (const y of [-0.072, 0.072]) {
        for (const [x, width] of [
          [0, 0.147],
          [-0.188, 0.038],
          [0.15, 0.035],
        ]) {
          const q = f([x, y], -0.055);
          c.save();
          c.shadowColor = "#000000be";
          c.shadowBlur = 13;
          c.shadowOffsetY = 6;
          p.box(
            q[0] - width * v.scale,
            q[1] - 0.034 * v.scale,
            2 * width * v.scale,
            0.073 * v.scale,
            "#08101caf",
            8,
          );
          c.restore();
        }
      }
    p.gpu = equipment(p, v);
  }
  const half = (s.path ?? 20) / 200;
  const color = tint(s.wave);
  for (let j = 0; j < 2; j++) {
    const clear = !j,
      y = j ? 0.072 : -0.072,
      { T, side, tau } = chamber(s, clear),
      removed = j && s.remove;
    const left = f([-half, y]),
      right = f([half, y]),
      end = f([0.15, y]);
    if (p.trace || !p.gpu) {
      if (!removed) {
        p.box(
          left[0],
          left[1] - 0.033 * v.scale,
          2 * half * v.scale,
          0.066 * v.scale,
          "#a3ced43b",
          3,
        );
        p.line(
          [
            f([-half, y - 0.033]),
            f([half, y - 0.033]),
            f([half, y + 0.033]),
            f([-half, y + 0.033]),
            f([-half, y - 0.033]),
          ],
          paper,
          1.5,
        );
      }
      p.path([f([-0.21, y]), left, right, end], paper);
      if (!removed) {
        const sensor = f(add([0, y], dir((s.angle ?? 90) * rad), 0.056));
        c.save();
        c.globalAlpha = (s.opacity ?? 75) / 100;
        if (side > 0 && (!s.step || s.step >= 2))
          p.path([f([0, y]), sensor], color);
        c.restore();
        p.dot(sensor, 5, paper, teal);
      }
    } else if (!removed) {
      volume(p, left, right, side, tau, clear);
    }
    c.globalAlpha = T;
    c.save();
    c.shadowColor = color;
    c.shadowBlur = 16;
    p.dot(end, 5, color);
    p.dot(end, 2, paper);
    c.restore();
    c.globalAlpha = 1;
    if (cam === 4 && clear) continue;
    p.tag(
      clear ? "Clear water" : removed ? "Removed" : mediaNames[s.medium],
      [
        w * 0.15,
        s.compare
          ? Math.max(clear ? 55 : 90, left[1])
          : left[1] - 0.046 * v.scale,
      ],
      teal,
    );
    p.tag(
      (s.port ? "Direct " : "Side ") + fmt((s.port ? T : side) * 100, 1) + "%",
      [w * 0.89, left[1] - 0.04 * v.scale],
    );
  }
  if (cam)
    p.tag(
      [
        "",
        "Along the beam",
        "Side view",
        "Screen view",
        s.particle
          ? "Forward scattering · qualitative"
          : "Small particle · angular pattern",
      ][cam],
      [w / 2, 22],
    );
  const r = chamber(s);
  p.desc = s.remove
    ? "Test cell removed · no side path"
    : s.port
      ? "Transmitted " + fmt(r.T * 100) + "%"
      : "Side signal " + fmt(r.side * 100) + "% relative";
  p.detail =
    s.angle +
    "° · " +
    s.path +
    " cm · τ " +
    fmt(r.tau, 3) +
    " · direct " +
    fmt(r.T * 100) +
    "%" +
    (s.particle ? " · qualitative" : "");
}
