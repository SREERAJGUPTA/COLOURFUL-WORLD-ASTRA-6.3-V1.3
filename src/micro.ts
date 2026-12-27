import { Pad, pictures, teal, plum, paper, fmt } from "./draw.ts";
import {
  bow,
  drop,
  clamp,
  add,
  dir,
  dot,
  sub,
  rad,
  rot,
  index,
  tint,
  seq,
  waves,
  samples,
  type P,
} from "./light.ts";
import { contributingDrop, bowProfile } from "./rain.ts";
import { studio, projection } from "./studio.ts";
const pathAngle = (a: P, b: P) =>
  Math.atan2(a[0] * b[1] - a[1] * b[0], dot(a, b));
// An optional display transform exaggerates angular differences about the
// probe. Keep every interface point on the sphere and retain raw data.
export function displayRay(
  reference: ReturnType<typeof drop>,
  r: ReturnType<typeof drop>,
  factor: number,
) {
  if (factor === 1) return r.points;
  const pts = r.points
    .slice(0, -1)
    .map((q, j) =>
      j < 2 ? q : rot(q, (factor - 1) * pathAngle(reference.points[j], q)),
    );
  pts.push(
    add(
      pts.at(-1)!,
      rot(r.d, (factor - 1) * pathAngle(reference.d, r.d)),
      1.65,
    ),
  );
  return pts;
}
type Cache = { key: string; cv: HTMLCanvasElement; lens: HTMLCanvasElement };
const cache = new Map<number, Cache>();
export function inspect(p: Pad) {
  const { c, w, h, s } = p;
  if (s.paired && p.id === "B5") {
    const stack = w < h * 1.5,
      W = stack ? w : w / 2,
      H = stack ? h / 2 : h;
    const pair = [1, 2].map((order, i) => {
      const v = new Pad(
        c,
        W,
        H,
        { ...s, paired: 0, order, impact: bow(index(s.wave, 2), order).impact },
        p.id,
        true,
        p.labels,
      );
      c.save();
      c.translate(stack ? 0 : i * W, stack ? i * H : 0);
      c.beginPath();
      c.rect(0, 0, W, H);
      c.clip();
      inspect(v);
      c.restore();
      return v;
    });
    p.box(
      stack ? 0 : W - 1,
      stack ? H - 1 : 0,
      stack ? w : 2,
      stack ? 2 : h,
      paper,
      0,
    );
    p.gpu = pair.every((v) => v.gpu);
    p.missing = pair.some((v) => v.missing);
    p.desc = "One and two reflections · matched at " + s.wave + " nm";
    p.detail = pair
      .map((v) => v.detail.split(" · ").slice(-2).join("  "))
      .join("   /   ");
    return;
  }
  const { order, wave, impact } = s,
    n = index(wave, 2),
    a = bow(n, order),
    selected = contributingDrop(s, a.radius);
  const ray = drop(n, order, impact),
    ideal = drop(n, order, a.impact);
  const size = Math.min(w / 4.32, h / (order === 1 ? 3.47 : 3.14)) * s.zoom,
    centre: P = [w * 0.568, h * (order === 2 ? 0.438 : 0.337)];
  const f = (u: P) => add(centre, u, size);
  const sky = pictures.get("shower");
  const key = [
    w,
    h,
    s.quality,
    sky?.complete && sky.naturalWidth,
    c.getTransform().a,
  ].join("/");
  let bg = cache.get(order);
  if (!bg || bg.key !== key) {
    const cv = document.createElement("canvas"),
      r = Math.min(2, c.getTransform().a);
    cv.width = w * r;
    cv.height = h * r;
    const ctx = cv.getContext("2d")!;
    ctx.scale(r, r);
    const b = new Pad(ctx, w, h, s, p.id, true, true);
    b.fill("#152838");
    b.photo("shower", 0.75, 0.62, 1.37);
    const g = ctx.createRadialGradient(...centre, 0, ...centre, w * 0.7);
    g.addColorStop(0, "#08193188");
    g.addColorStop(1, "#0b142bd6");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const v = projection(w, h, false, false, 1);
    const lens = document.createElement("canvas"),
      D = Math.ceil((size / s.zoom) * 2 + 4),
      M = D / 2;
    lens.width = lens.height = Math.ceil(D * r);
    const l = lens.getContext("2d")!;
    l.scale(r, r);
    p.gpu = studio(
      l,
      D,
      D,
      { ...v, cx: M, cy: M, scale: M - 2 },
      s,
      undefined,
      "drop",
      sky,
    );
    if (!p.gpu)
      new Pad(l, D, D, s, p.id, true, false).dot([M, M], M - 2, "#37769880");
    bg = { key, cv, lens };
    if (p.gpu && sky?.naturalWidth && sky.complete) cache.set(order, bg);
  }
  p.missing = !sky?.naturalWidth;
  if (s.study === 1) {
    p.photo("shower", 0.75, 0.754);
    p.fill("#0d254d77");
  } else if (s.study === 4) p.fill("#162638");
  else c.drawImage(bg.cv, 0, 0, w, h);
  const half = size + 2 * s.zoom;
  if (s.study !== 4)
    c.drawImage(
      bg.lens,
      centre[0] - half,
      centre[1] - half,
      2 * half,
      2 * half,
    );
  p.dot(centre, size, "#082a4947", "#dfedf7");
  c.save();
  const strength = clamp((s.opacity ?? 75) / 75);
  c.globalAlpha = strength;
  const points = ray.points.map(f),
    multiple = s.rays === 1 || s.rays === 2 || s.rays === 0;
  const boost = multiple ? s.boost : 1;
  const until = s.step ? s.step + 1 : undefined;
  const color = tint(wave);
  const p0 = points[1],
    start: P = [Math.min(w * 0.035, p0[0] - 10), p0[1]];
  if (s.rays === 4)
    for (let b of seq(22, (i) => 0.025 + i * 0.046)) {
      const t = drop(n, order, b);
      c.globalAlpha = 0.44 * strength;
      p.line(t.points.slice(0, until).map(f), color, 1.25);
      c.globalAlpha = strength;
    }
  const aperture = f(add(ray.points.at(-2)!, ideal.d, 1.65));
  const miss = Math.abs(pathAngle(ideal.d, ray.d)) / rad;
  if (p.labels || s.rays === 5) {
    ray.points.slice(1, -1).forEach((q, j) => {
      if (s.step && j >= s.step) return;
      p.line([centre, f(add(q, q, 0.25))], "#effaffb8", 1.2, [4, 4]);
    });
  }
  const path = points.slice(0, until);
  p.line([start, p0], multiple ? "#fffcec" : color, 3.6);
  p.line(path.slice(1), "#0b172e7a", 5);
  if (multiple) {
    const lines = s.rays === 2 ? samples : waves;
    for (const wl of lines) {
      const q = drop(index(wl, 2), order, impact);
      const ps = displayRay(ray, q, boost).slice(1, until).map(f);
      c.globalAlpha =
        (s.rays === 0 ? 0.16 : s.rays === 2 ? 0.94 : 0.57) * strength;
      if (ps.length > 1) {
        p.line(ps, tint(wl), s.rays === 2 ? 2.2 : 2);
        if (s.motion && s.rays === 1 && wl % 30 === 0) {
          const t = (s.motion * 0.78) % (path.length - 1),
            i = Math.floor(t) - 1;
          if (i >= 0 && ps[i + 1])
            p.dot(add(ps[i], sub(ps[i + 1], ps[i]), t - i - 1), 2.85, tint(wl));
        }
      }
    }
    c.globalAlpha = strength;
    if (s.rays === 0 && path.length > 1)
      p.line(path.slice(1), "#fffbeaab", 1.7);
  } else p.line(path.slice(1), color, 3.4);
  if (
    s.study === 1 ||
    s.rays === 5 ||
    (multiple && p.labels && !s.step && miss <= 0.5 && w > 550)
  ) {
    p.line([points.at(-2)!, aperture], paper, 1.1, [3, 5]);
    p.dot(aperture, 7, paper, plum);
    p.tag(selected.visible ? "Eye · ±0.5°" : "Reference axis", [
      aperture[0] - 80,
      aperture[1] - 25,
    ]);
  }
  for (let j = 1; j < path.length; j++) {
    const prev = j === 1 ? start : path[j - 1],
      next = path[j];
    const v = sub(next, prev),
      m = add(prev, v, 0.52),
      angle = Math.atan2(v[1], v[0]);
    p.line(
      [add(m, dir(angle + 2.55), 7), m, add(m, dir(angle - 2.55), 7)],
      paper,
      1.75,
    );
    if (j < points.length - 1) p.dot(next, 3.4, paper, teal);
  }
  c.restore();
  if (s.motion && path.length > 1) {
    const t = (s.motion * 0.78) % (path.length - 1),
      j = Math.floor(t);
    const a = j ? path[j] : start;
    p.dot(add(a, sub(path[j + 1], a), t - j), 4.4, paper, "#27384c");
  }
  if (!s.guided) {
    p.tag(
      order === 1
        ? "Primary · 1 partial reflection"
        : "Secondary · 2 partial reflections",
      [w * 0.77, 24],
      teal,
    );
    if (h > 210) {
      const sourceLabel = multiple ? "Sunlight →" : wave + " nm →";
      const offset = order === 2 ? 28 : p0[1] < 48 ? 25 : -24;
      p.tag(sourceLabel, [w * 0.13, p0[1] + offset]);
    }
    if (w > 610 && h > 240)
      p.tag(
        "i " +
          fmt(Math.asin(impact) / rad) +
          "°    r " +
          fmt(Math.asin(impact / n) / rad) +
          "°",
        [w * 0.16, h - 26],
        teal,
      );
  }
  if (boost === 1 && s.motion && w > 820 && h > 240 && !s.guided)
    p.tag("Light slowed for teaching", [w * 0.85, h - 24], paper, "#0f1c30b0");
  if (boost > 1)
    p.tag(
      "Teaching spread ×" + boost + " · readings true",
      [w * 0.68, h - 22],
      plum,
      paper,
      true,
    );
  p.desc = !selected.visible
    ? selected.reason + " · model drop only"
    : miss <= 0.5
      ? "Selected ray reaches the eye"
      : "Ray misses by " + fmt(miss, 2) + "°";
  p.detail =
    wave +
    " nm · ray " +
    fmt(Math.acos(clamp(-ray.d[0], -1, 1)) / rad, 2) +
    "° · power " +
    fmt(ray.power * 100, 2) +
    "%";
}

export function aerial(p: Pad) {
  const { s, c, w, h } = p;
  p.photo("aerial");
  p.box(0, 0, w, h, "#09284935", 0);
  const o: P = [w / 2, h / 2],
    k = (Math.min(w, h) * 0.46) / ((p.id === "B5" ? 55 : 44) * rad);
  for (let order = 1; order <= (p.id === "B5" ? 2 : 1); order++) {
    if (s.mask === 3 || (s.family && s.family !== order)) continue;
    for (let band of bowProfile(order)) {
      const width = Math.max(1.25, k * 0.006),
        radius = band.radius * k;
      c.globalAlpha = clamp((15 * band.strength * band.step * k) / width);
      c.beginPath();
      if (!s.mask) c.arc(...o, radius, 0, 2 * Math.PI);
      else {
        let connected = false;
        for (let j = -180; j <= 180; j += 2) {
          const q = contributingDrop(s, band.radius, j),
            pt = add(o, dir((j - 90) * rad), radius);
          if (!q.visible) {
            connected = false;
            continue;
          }
          if (connected) c.lineTo(...pt);
          else c.moveTo(...pt);
          connected = true;
        }
      }
      c.strokeStyle = band.color;
      c.lineWidth = width;
      c.stroke();
    }
    c.globalAlpha = 1;
    for (const wave of samples) {
      const radius = bow(index(wave, 2), order).radius;
      for (let aim = -180; aim < 180; aim += 2) {
        if (!contributingDrop(s, radius, aim).visible) continue;
        p.hot.push(add(o, dir((aim - 90) * rad), radius * k));
        p.choices.push(wave);
        p.families.push(order);
        p.aims.push(aim);
      }
    }
  }
  const a = bow(index(s.wave, 2), s.order),
    q = contributingDrop(s, a.radius);
  p.dot(o, 3, paper);
  p.tag("Antisolar · −" + s.sun + "°", [o[0], o[1] + 24]);
  if (q.visible)
    p.dot(
      add(o, dir((s.aim - 90) * rad), k * a.radius),
      6,
      tint(s.wave),
      paper,
    );
  p.desc = p.hot.length
    ? "Aircraft · looking away from the Sun"
    : "No rain on this sightline";
  p.detail =
    "Eye 2 km high · rain 1 km away · " +
    (q.visible ? "drop height " + fmt(q.z, 0) + " m" : q.reason);
}
export function construction(p: Pad, radius: number) {
  const { w, h, s } = p;
  const W = Math.min(w * 0.49, 315),
    H = Math.min(h * 0.5, W * 0.67);
  const o: P = [w - W * 0.56, h - H * 0.46 - 10];
  p.box(w - W - 10, h - H - 10, W, H, "#131e30dc");
  const r = Math.min(W * 0.41, H * 0.41),
    v = dir(s.sun * rad),
    a = dir(s.sun * rad),
    top = dir(s.sun * rad - radius);
  const q = add(o, top, r);
  p.line([add(o, v, -r), o], "#ffdc91", 2, [], true);
  p.line([o, add(o, a, r)], paper, 1.1, [4, 4]);
  p.line([o, q], tint(s.wave), 2.5);
  p.line([add(q, a, -r), q], paper, 1.7, [], true);
  p.line([q, o], paper, 1, [], true);
  p.line(
    seq(21, (i) => add(o, dir(s.sun * rad - (i * radius) / 20), r * 0.34)),
    paper,
    1.3,
  );
  p.dot(o, 4, paper);
  p.dot(q, 4, "#abe0ff");
  p.tag(
    "Eye · " + fmt(radius / rad) + "°",
    [o[0], o[1] + H * 0.25],
    paper,
    "transparent",
  );
}
