import { chamber } from "./air.ts";
import { Pad, pictures, paper, fmt } from "./draw.ts";
import { clamp, dir, add, rad, tint, type P } from "./light.ts";
export function shaft(p: Pad) {
  const { s, w, h, c } = p;
  const room = s.setting === 2,
    car = s.setting === 3;
  const im = pictures.get(car ? "motor" : "library");
  if (!im?.naturalWidth) {
    p.missing = true;
    return;
  }
  const W = Math.max(w, h * 2.4),
    H = W / 2.4,
    X = car ? -(W - w) * 0.38 : -(W - w) * 0.105,
    Y = (h - H) * 0.5;
  c.drawImage(im, X, Y, W, H);
  const power = chamber(s),
    strength = clamp(power.side * 5);
  const origins: P[] = car
    ? [
        [0.377, 0.583],
        [0.388, 0.583],
        [0.424, 0.582],
      ]
    : [[0.137, 0.27]];
  c.save();
  c.globalCompositeOperation = "screen";
  origins.forEach(([u, v], i) => {
    const x = X + W * u,
      y = Y + H * v,
      dx = w - x,
      dy = room ? h * 0.72 : dx * (i === 2 ? 0.035 : 0.11);
    const a = Math.atan2(dy, dx),
      L = Math.hypot(dx, dy);
    c.save();
    c.translate(x, y);
    c.rotate(a);
    const beam = car ? "#d0e7ff" : "#ffe0a4";
    const wide = car ? 0.13 : 0.2,
      start = room ? H * 0.103 : 5;
    for (let j = 0; j < 25; j++) {
      const z = 0.36 + j / 23,
        end = start + L * wide * z;
      const g = c.createLinearGradient(0, 0, L, 0);
      g.addColorStop(0, beam);
      g.addColorStop(0.35, beam + "c0");
      g.addColorStop(1, beam + "08");
      c.fillStyle = g;
      c.globalAlpha = strength * (car ? 0.03 : 0.05);
      c.beginPath();
      c.moveTo(0, -start * z);
      c.lineTo(L, -end);
      c.lineTo(L, end);
      c.lineTo(0, start * z);
      c.fill();
    }
    const J = room ? 580 : 166;
    for (let j = 1; j < J; j++) {
      const t = (0.61397 * j + s.motion * 0.008) % 1,
        depth = (j * 0.7743) % 1,
        b =
          2 * ((j * 0.277 + 1 + 0.02 * Math.sin(s.motion * 0.62 + j)) % 1) - 1;
      c.globalAlpha =
        strength *
        Math.exp(-t * power.tau) *
        (1 - t) *
        (0.32 + 0.67 * depth) *
        (1 - b * b);
      p.dot([L * t, b * (start + wide * L * t)], 0.4 + depth ** 6 * 2.6, beam);
    }
    if (car) {
      const r = H * 0.13,
        g = c.createRadialGradient(0, 0, 1, 0, 0, r);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.1, "#eff8ffbb");
      g.addColorStop(1, "#daeaff00");
      c.globalAlpha = s.intensity * 0.01;
      p.dot([0, 0], r, g);
      p.dot([0, 0], H * 0.011, paper);
    }
    c.restore();
  });
  c.restore();
  p.tag(car ? "Fog · headlamps" : "Dust · daylight", [w * 0.76, h * 0.12]);
  p.desc =
    power.side > 0.01
      ? "Particles reveal the light path"
      : "Weak side scattering";
  p.detail =
    "Broadband illustration · " +
    s.wave +
    " nm probe · side " +
    fmt(power.side * 100, 2) +
    "%";
}
export function volume(
  p: Pad,
  left: P,
  right: P,
  side: number,
  tau: number,
  clear: boolean,
) {
  const { s, c } = p;
  const len = Math.hypot(right[0] - left[0], right[1] - left[1]),
    angle = Math.atan2(right[1] - left[1], right[0] - left[0]);
  const color = tint(s.wave),
    wide = s.camera === 4 ? 25 : 9;
  c.save();
  c.translate(...left);
  c.rotate(angle);
  c.globalCompositeOperation = "lighter";
  const g = c.createLinearGradient(0, 0, len, 0);
  for (let j = 0; j <= 8; j++)
    g.addColorStop(
      j / 8,
      color
        .replace("rgb", "rgba")
        .replace(")", "," + clamp(side * 2.9 * Math.exp((-j * tau) / 8)) + ")"),
    );
  c.fillStyle = g;
  for (let i = 1; i <= 8; i++) {
    c.globalAlpha = 0.14;
    const a = (wide * i) / 8;
    c.beginPath();
    c.moveTo(0, -a * 0.65);
    c.lineTo(len, -a * 1.22);
    c.lineTo(len, a * 1.22);
    c.lineTo(0, a * 0.65);
    c.fill();
  }
  if (!clear && side > 0.004) {
    c.fillStyle = paper;
    const count = s.quality === 1 ? 170 : s.camera === 4 ? 480 : 270;
    for (let j = 0; j < 6; j++) {
      c.beginPath();
      c.globalAlpha = clamp(side * 2.4 * (0.38 + 0.12 * j));
      for (let i = j; i < count; i += 6) {
        const theta = i * 4.82 + s.motion * 0.25,
          r = wide * (0.15 + ((0.84941 * i) % 1)),
          u = (i * 0.618 + 0.005 * s.motion) % 1,
          size =
            (s.camera === 4 ? 2 : 0.88) *
            (s.particle ? 1.5 : 0.73) *
            Math.exp(-u * tau * 0.5);
        c.moveTo(u * len + size, r * Math.cos(theta));
        c.arc(u * len, r * Math.cos(theta), size, 0, 2 * Math.PI);
      }
      c.fill();
    }
  }
  c.restore();
  if (s.camera === 4 && !clear && side > 0.004) {
    const q: P = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2];
    for (let i = 0; i < 20; i++) {
      const a = (i / 10) * Math.PI,
        weight = s.particle
          ? 0.59 / (1.41 - 1.28 * Math.cos(a)) ** 1.5
          : 1 + Math.cos(a) ** 2;
      const dest = add(q, dir(a), Math.min(102, weight * 37));
      c.globalAlpha = clamp(side * 4);
      p.line([q, dest], color, 1.8, [], true);
    }
    c.globalAlpha = 1;
    p.dot(q, s.particle ? 8 : 4, paper, color);
    const sensor = add(q, dir(s.angle * rad), Math.min(p.h * 0.31, 109));
    p.line([q, sensor], paper, 2, [4, 5], true);
    p.tag(s.angle + "° · detector", sensor);
  }
}
