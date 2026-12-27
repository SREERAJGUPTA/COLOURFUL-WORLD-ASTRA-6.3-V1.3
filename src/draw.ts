import {
  type P,
  type Params,
  add,
  sub,
  dir,
  clamp,
  rad,
  rot,
  glassIndex,
  perp,
  sampleBench,
  tint,
  seq,
} from "./light.ts";
import { projection, studio } from "./studio.ts";
export const ink = "#202631",
  plum = "#75405B",
  teal = "#17666C",
  paper = "#fffefc";
export const fmt = (v: number, k = 1) =>
  Number.isFinite(v) ? v.toFixed(k) : "—";
export const pictures = new Map<string, HTMLImageElement>();
export class Pad {
  c: CanvasRenderingContext2D;
  w: number;
  h: number;
  s: Params;
  id: string;
  trace: boolean;
  labels: boolean;
  missing = false;
  gpu = true;
  desc = "";
  detail = "";
  action = "";
  target: P = [0, 0];
  hot: P[] = [];
  choices: number[] = [];
  families: number[] = [];
  aims: number[] = [];
  constructor(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    s: Params,
    id: string,
    trace: boolean,
    labels: boolean,
  ) {
    this.c = c;
    this.w = w;
    this.h = h;
    this.s = s;
    this.id = id;
    this.trace = trace;
    this.labels = labels;
  }
  fill(color: string) {
    this.c.fillStyle = color;
    this.c.fillRect(0, 0, this.w, this.h);
  }
  photo(name: string, horizon = 0.5, target = horizon, zoom = 1) {
    const im = pictures.get(name),
      { w, h, c } = this;
    if (!im?.naturalWidth) {
      this.missing = true;
      return;
    }
    const k =
      Math.max(
        w / im.width,
        (h * target) / (im.height * horizon),
        (h * (1 - target)) / (im.height * (1 - horizon)),
      ) * zoom;
    c.drawImage(
      im,
      (w - im.width * k) / 2,
      h * target - im.height * k * horizon,
      im.width * k,
      im.height * k,
    );
  }
  line(
    points: P[],
    color = ink,
    width = 2,
    dash: number[] = [],
    arrow = false,
  ) {
    const c = this.c;
    c.beginPath();
    points.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.setLineDash(dash);
    c.stroke();
    c.setLineDash([]);
    if (arrow && points.length >= 2) {
      const i = Math.floor(points.length * 0.5),
        a = points[i - 1],
        b = points[i],
        v = sub(b, a),
        m = add(a, v, 0.58),
        t = Math.atan2(v[1], v[0]);
      c.beginPath();
      [
        add(m, dir(t), 6),
        add(m, dir(t + 2.6), 6),
        add(m, dir(t - 2.6), 6),
      ].forEach((p) => c.lineTo(...p));
      c.fillStyle = color;
      c.fill();
    }
  }
  dot(p: P, r: number, color: string | CanvasGradient, stroke = "") {
    this.c.beginPath();
    this.c.arc(...p, r, 0, Math.PI * 2);
    this.c.fillStyle = color;
    this.c.fill();
    if (stroke) {
      this.c.strokeStyle = stroke;
      this.c.lineWidth = 1.5;
      this.c.stroke();
    }
  }
  box(x: number, y: number, w: number, h: number, color: string, r = 9) {
    const c = this.c;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
  }
  tag(str: string, [x, y]: P, color = ink, bg = "#fffefcf2", force = false) {
    if (!this.labels && !force) return;
    const { c, w, h } = this,
      size =
        Math.min(19, Math.max(12, w / 83)) *
        Number(getComputedStyle(document.body).getPropertyValue("--size") || 1);
    c.font = "550 " + size + "px Inter";
    c.textAlign = "center";
    c.textBaseline = "middle";
    const tw = Math.min(w - 14, c.measureText(str).width + 22),
      th = size + 14;
    x = clamp(x, tw / 2 + 6, w - tw / 2 - 6);
    y = clamp(y, th / 2 + 5, h - th / 2 - 5);
    this.box(x - tw / 2, y - th / 2, tw, th, bg, th / 2);
    c.fillStyle = color;
    c.fillText(str, x, y + 1, tw - 14);
  }
  shadow([x, y]: P, rx: number, ry: number) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "#48373269");
    g.addColorStop(1, "#49363200");
    this.dot([0, 0], 1, g);
    c.restore();
  }
  path(ps: P[], color = teal) {
    ps.slice(1).forEach((p, j) => {
      if (!this.s.step || j < this.s.step)
        this.line([ps[j], p], color, 2.4, [], true);
    });
  }
}
export function prism(p: Pad) {
  const { w, h, c, s, trace, id } = p,
    pair = id === "B3",
    { rays: r, strip } = sampleBench(s, pair),
    { b, probe, spectrum } = r;
  const cut = trace && s.study !== 1;
  const v = projection(w, h, pair, cut, s.zoom, s),
    { project: f, scale } = v;
  p.fill("#fbf9f5");
  if (!cut) {
    p.photo("optics", 0.245, 0.215);
    p.fill("#08182833");
    if (pair && !s.remove) {
      const centre = add(add(b.second[0], b.second[1]), b.second[2]);
      p.shadow(
        f([centre[0] / 3, centre[1] / 3], -0.053),
        0.104 * scale,
        0.052 * scale,
      );
    }
    for (const [pt, radius] of [
      [[0, 0], 0.116],
      [add(b.source, b.direction, -0.031), 0.055],
      [b.screen, 0.085],
    ] as [P, number][])
      p.shadow(f(pt, -0.053), radius * scale, radius * scale * 0.53);
    p.gpu = studio(c, w, h, v, s, b, "prism", pictures.get("optics"));
  }
  const end = (x: number) => f(add(b.screen, perp(b.axis), x));
  if (cut || !p.gpu) {
    const fallback = !p.gpu && !trace;
    if (fallback) {
      const rim = f([0, 0], -0.04);
      p.dot(rim, scale * 0.085, "#192532d8", "#e2c69a");
    }
    c.fillStyle = "#dceceea6";
    for (let poly of pair && !s.remove ? [b.first, b.second] : [b.first]) {
      if (fallback) {
        for (let j = 0; j < 3; j++) {
          const a = poly[j],
            b = poly[(j + 1) % 3];
          const g = c.createLinearGradient(...f(a, -0.036), ...f(b, 0.036));
          g.addColorStop(0, "#72c4d4a8");
          g.addColorStop(0.6, "#ecfcff48");
          g.addColorStop(1, "#c9e7ffe5");
          p.line(
            [
              f(a, -0.036),
              f(b, -0.036),
              f(b, 0.036),
              f(a, 0.036),
              f(a, -0.036),
            ],
            "#d2f7ffbb",
            1.3,
          );
          c.fillStyle = g;
          c.fill();
        }
        c.fillStyle = "#abeaff44";
      }
      p.line(
        [...poly, poly[0]].map((e) => f(e)),
        fallback ? "#eaffff" : teal,
        2,
      );
      c.fill();
    }
    p.line([end(-0.09), end(0.09)], fallback ? paper : ink, 7);
    const source = f(b.source);
    c.save();
    c.translate(...source);
    c.rotate(Math.atan2(b.direction[1], b.direction[0]));
    p.box(-34, -10, 34, 20, ink, 4);
    c.restore();
  }
  if (!trace && !b.fixed) {
    const ticks = seq(181, (j) => dir(j * rad * 2));
    ticks.forEach((a, i) =>
      p.line(
        [
          f(add([0, 0], a, 0.083), -0.037),
          f(add([0, 0], a, i % 5 ? 0.082 : 0.079), -0.037),
        ],
        "#4a4645",
        i % 5 ? 0.6 : 1.2,
      ),
    );
  }
  const colors = strip.map((k) => k.color);
  const show = trace || s.overlay;
  if (show && (!trace || !s.step)) {
    const first = probe.points.slice(0, 2).map((e) => f(e));
    if (first.length === 2) {
      if (!trace) {
        c.save();
        c.globalCompositeOperation = "lighter";
        for (const width of [26, 14, 7]) {
          c.globalAlpha = 0.6 / width;
          p.line(first, s.mode === 1 ? tint(s.wave) : "#ffeed0", width);
        }
        c.restore();
      } else p.line(first, "#93816a77", 6);
      p.line(first, s.mode === 1 ? tint(s.wave) : "#fffef6", 3);
    }
    c.save();
    if (!trace && s.mode === 0) c.globalCompositeOperation = "lighter";
    for (let k of spectrum) {
      if (!k.flux) continue;
      const path = k.central.points.slice(1).map((e) => f(e));
      if (!trace && s.mode === 0) {
        for (let j = 1; j < path.length; j++) {
          const width = Math.max(2, scale * 0.001 * s.slit);
          const segment = path.slice(j - 1, j + 1);
          c.globalAlpha = 0.013 * k.flux;
          p.line(segment, tint(k.w), width + 9);
          c.globalAlpha = Math.min(
            1,
            k.flux * (j === 1 ? 0.068 : 0.44) * Math.max(1, scale / 2400),
          );
          p.line(segment, tint(k.w), width);
        }
        continue;
      }
      c.globalAlpha = trace && s.mode !== 1 ? 0.18 : 0.93;
      if (!trace && s.mode === 1) {
        c.save();
        c.shadowBlur = 9;
        c.shadowColor = tint(k.w);
        p.line(path, tint(k.w), 3.4);
        c.restore();
      } else p.line(path, tint(k.w), trace ? 1.2 : Math.max(2, scale * 0.0012));
    }
    c.restore();
    if (!trace && pair && r.overlap && r.spread < 0.01) {
      const q = probe.points.slice(1).map((e) => f(e));
      p.line(q, "#fffdf2", 2);
    }
  }
  if (colors.length) {
    const range = pair ? 0.012 : 0.026;
    colors.forEach((col, i) => {
      if (!col.match(/\d+/g)?.some((n) => +n > 62)) return;
      const u = add(b.screen, perp(b.axis), r.centre + range * (i / 239 - 0.5));
      p.line([f(u, -0.018), f(u, 0.018)], col, trace ? 3 : 1);
    });
  }
  if (trace) {
    const ps = probe.points.map((e) => f(e));
    c.save();
    c.globalAlpha = (s.opacity ?? 75) / 100;
    p.path(ps, plum);
    c.restore();
    probe.hits.forEach(({ p: point, n, i, e, tir, face }, j) => {
      if (s.step && j >= s.step) return;
      const u = f(point);
      p.line(
        [f(add(point, n, -0.05)), f(add(point, n, 0.05))],
        teal,
        1.6,
        [2, 4],
      );
      p.dot(u, 4, paper, teal);
      // Entry uses the incoming normal. Emergence is measured in the
      // outside medium, from the opposite normal to the outgoing ray.
      const exit =
        j === probe.hits.length - 1 && !tir && j > 0 && probe.count > 0;
      const adjacent = ps[exit ? j + 2 : j];
      if (!adjacent) return;
      const a = Math.atan2(adjacent[1] - u[1], adjacent[0] - u[0]),
        N = f(add(point, n, exit ? -0.05 : 0.05)),
        b = Math.atan2(N[1] - u[1], N[0] - u[0]);
      const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a));
      p.line(
        seq(31, (k) =>
          add(u, dir(a + (diff * k) / 30), Math.min(40, scale * 0.016)),
        ),
        plum,
        1.3,
      );
      if (!pair || !j || j === probe.hits.length - 1)
        p.tag(
          tir
            ? "Internal reflection"
            : (exit ? "Exit " : "Entry ") +
                ["AB", "BC", "CA"][face] +
                " · " +
                fmt((exit ? e : i) / rad) +
                "°",
          s.guided
            ? [u[0] + (j ? 40 : -66), u[1] + (j ? 68 : -65)]
            : [u[0] + (j ? 16 : -32), u[1] + (j ? 52 : -60)],
          teal,
        );
    });
    if (s.motion > 0 && !s.guided) {
      const count = Math.min(ps.length - 1, s.step || Infinity);
      const t = (s.motion * 0.8) % count,
        j = Math.floor(t);
      if (count > 0)
        p.dot(add(ps[j], sub(ps[j + 1], ps[j]), t - j), 4.3, paper, plum);
    }
    if (h > 260 && !s.guided && w > 600)
      p.tag(
        s.study === 1
          ? "Projected view · true readings"
          : s.motion > 0
            ? "Slowed light · dotted normals"
            : "Principal plane · dotted normals",
        [w * 0.19, 26],
      );
  } else {
    p.target = f(pair ? [0.068, 0.088] : [-0.01, 0.087], -0.043);
    p.action = pair
      ? "Turn second prism"
      : s.orientation
        ? "Rotate freely"
        : "Turn the prism";
  }
  if (s.macro && h > 200)
    p.tag("Glass close-up · physical spread", [w / 2, 28], ink, paper, true);
  if (pair && r.overlap && r.spread < 0.01 && !trace && h > 225 && !s.compare) {
    p.tag(
      "White centre · 61 bands",
      [w * 0.69, h * (s.magnify ? 0.16 : 0.77)],
      paper,
      teal,
    );
    if (s.magnify) {
      const x = w * 0.5;
      r.patches.forEach((k, i) =>
        p.dot([x + (i - 1) * 29, h * 0.18], 12, k.color, paper),
      );
      p.tag("Left · centre · right", [x, h * 0.18 + 37]);
    }
  }
  const sw = s.magnify
      ? Math.min(w * 0.64, 530)
      : Math.min(270, Math.max(115, w * 0.27)),
    sh = w < 720 ? 50 : 76,
    left = w - sw - 18,
    top = s.guided ? 7 : s.magnify ? h - sh - 66 : w < 720 ? 7 : 16;
  if (!trace && p.labels && (h > 190 || s.guided)) {
    p.box(left, top, sw, sh, "#121e29e8", 13);
    const x = left + 13,
      y = top + sh - 26,
      l = sw - 26;
    colors.forEach((col, i) => {
      c.fillStyle = col;
      c.fillRect(x + (l * i) / 240, y, l / 240 + 1, 14);
    });
    p.tag(
      colors.length ? (pair ? "Centre · 12 mm" : "Screen · 26 mm") : "No spot",
      [left + sw / 2, top + (sh - 26) * 0.5],
      paper,
      "transparent",
    );
    if (s.magnify && colors.length) {
      p.box(left, top - 75, sw, 74, "#121e29ed", 12);
      const plot: P[] = spectrum.map((k) => [
        x + (l * (k.w - 400)) / 300,
        top - 9 - 29 * k.flux,
      ]);
      if (plot.length === 1) p.dot(plot[0], 4, tint(s.wave));
      else p.line(plot, "#ffdfb9", 1.75);
      p.tag(
        "Violet    ·    Transmission    ·    Red",
        [left + sw / 2, top - 56],
        paper,
        "transparent",
      );
    }
    p.hot = seq(colors.length, (i) => [x + (l * i) / 240, y + 7] as P);
    p.choices = strip.map((k) => k.wave);
  }
  const first = probe.hits[0],
    last = probe.hits.at(-1);
  p.desc = pair
    ? r.overlap
      ? r.spread < 0.01
        ? "Directions aligned · near-white overlap"
        : "Near-white centre · directions differ"
      : !colors.length
        ? "No light reaches the screen"
        : s.block
          ? "Blue is missing · incomplete spectrum"
          : s.remove
            ? "Second prism removed"
            : r.spread < 0.01
              ? "Parallel · footprints separate"
              : "Colours spread by " + fmt(r.spread, 2) + "°"
    : (probe.status === "Transmitted"
        ? id === "B1"
          ? "Refraction " + fmt(first.e / rad) + "°"
          : s.mode === 1
            ? "One wavelength"
            : s.glass === 2
              ? "No dispersion"
              : "Violet bends more than red"
        : " " + probe.status) +
      "  ·  " +
      s.wave +
      " nm";
  p.detail = pair
    ? "Spread " +
      fmt(r.spread, 4) +
      "° · centre Δxy " +
      fmt(r.patches[1].delta, 4) +
      " · weakest band " +
      fmt((r.patches[1].min / 2.75) * 100, 1) +
      "%"
    : (first
        ? ["AB", "BC", "CA"][first.face] + " · i " + fmt(first.i / rad) + "° · "
        : "") +
      "n = " +
      fmt(glassIndex(s.wave, s.glass), 5) +
      (probe.count > 0 && last && !last.tir
        ? "   ·   Exit " +
          fmt(last.e / rad) +
          "°   ·   Deviation " +
          fmt(probe.angle / rad) +
          "°"
        : "   ·   No resolved exit");
}
