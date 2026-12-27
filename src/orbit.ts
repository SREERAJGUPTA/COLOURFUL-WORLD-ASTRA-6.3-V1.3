import { makeRenderer } from "./renderer.ts";
import * as T from "three";
import { Pad, pictures, paper, fmt } from "./draw.ts";
import { dir, add, rad, clamp, seq, tint, type P } from "./light.ts";
import { sky } from "./air.ts";
const geo = new T.SphereGeometry(1, 108, 72);
const shader = new T.ShaderMaterial({
  uniforms: {
    img: { value: null as T.Texture | null },
    lamp: { value: new T.Vector3(1, 0, 0) },
    earth: { value: 1 },
    gas: { value: 1 },
  },
  vertexShader: `varying vec2 U;varying vec3 N;void main(){N=normalMatrix*normal;U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 U;varying vec3 N;uniform sampler2D img;uniform vec3 lamp;uniform float earth,gas;
 void main(){
 vec3 n=normalize(N);float d=dot(n,lamp);
 vec3 col=texture2D(img,U).rgb;float edge=pow(1.-max(0.,n.z),2.);
 float day=smoothstep(-.13,.35,d);
 vec3 dusk=mix(vec3(.06,.09,.17),vec3(.93,.57,.36),day);
 col*=mix(dusk,vec3(1.),smoothstep(.04,.58,d));
 col*=.57+.5*max(0.,d);
 col+=gas*earth*(vec3(.11,.4,.79)*edge*(.27+.92*day)+vec3(.75,.34,.2)*pow(1.-abs(d),12.)*edge);
 gl_FragColor=vec4(col,1.);
 }`,
});
const globe = new T.Mesh(geo, shader),
  scene = new T.Scene(),
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 8);
cam.position.z = 3;
scene.add(globe);
let gl: T.WebGLRenderer | undefined,
  unavailable = false;
const textures = new Map<HTMLImageElement, T.Texture>();
const renders = new Map<string, HTMLCanvasElement>();
export function world(
  p: Pad,
  o: P,
  r: number,
  angle: number,
  earth: boolean,
  air = true,
) {
  const { s, c } = p,
    im = pictures.get(earth ? "gyre" : "belts");
  const D = Math.max(
    8,
    Math.min(
      s.quality === 1 ? 420 : 960,
      Math.ceil(r * 2 * c.getTransform().a),
    ),
  );
  if (!im?.naturalWidth) p.missing = true;
  if (!unavailable && im?.naturalWidth)
    try {
      const key = [earth, air, D, angle, im.src].join();
      let cached = renders.get(key);
      if (!cached) {
        if (!gl) {
          gl = makeRenderer({ antialias: true, alpha: true });
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            unavailable = true;
            renders.clear();
          });
          gl.domElement.addEventListener(
            "webglcontextrestored",
            () => (unavailable = false),
          );
        }
        if (gl.domElement.width !== D) gl.setSize(D, D, false);
        if (!textures.has(im)) {
          const tex = new T.Texture(im);
          tex.needsUpdate = true;
          textures.set(im, tex);
        }
        shader.uniforms.img.value = textures.get(im)!;
        shader.uniforms.lamp.value
          .set(Math.cos(angle), -Math.sin(angle), earth ? 0 : 5)
          .normalize();
        shader.uniforms.earth.value = +earth;
        shader.uniforms.gas.value = +air;
        globe.rotation.set(
          earth ? 0.74 : 0.02,
          earth ? 1.46 : 2.48,
          earth ? 0.19 : 0.07,
        );
        gl.render(scene, cam);
        cached = document.createElement("canvas");
        cached.width = cached.height = D;
        cached.getContext("2d")!.drawImage(gl.domElement, 0, 0);
        if (renders.size > 3) renders.delete(renders.keys().next().value!);
        renders.set(key, cached);
      }
      c.drawImage(cached, o[0] - r, o[1] - r, 2 * r, 2 * r);
      return;
    } catch {
      unavailable = true;
    }
  p.gpu = false;
  const g = c.createRadialGradient(
    o[0] + r * 0.34,
    o[1] - r * 0.33,
    0,
    ...o,
    r * 1.47,
  );
  g.addColorStop(0, earth ? "#5eb7d4" : "#ffe3c6");
  g.addColorStop(1, "#071626");
  p.dot(o, r, g);
}
export function orbit(
  p: Pad,
  alt: number,
  apparent: number,
  west: boolean,
  moon = false,
) {
  const { s, w, h, c } = p,
    scatter = p.id === "C7",
    light = sky(scatter ? s : { sun: alt, air: 1 }),
    air = scatter ? !!s.air : !!s.refraction;
  const sign = west ? -1 : 1,
    x = w * (west ? 0.69 : 0.31),
    y = h * (scatter ? 0.59 : 0.51);
  const R = Math.min(w * 0.27, h * 0.545),
    eye: P = [x, y],
    o: P = [x, y + R];
  const L = Math.min(
    w * 0.53,
    h * (scatter ? 0.43 / Math.max(0.28, Math.abs(Math.sin(alt * rad))) : 1.42),
  );
  const scale = scatter
    ? 1
    : Math.min(13, 16 / Math.max(1, Math.abs(alt), Math.abs(apparent)));
  const theta = (a: number) => (west ? Math.PI : 0) - sign * a * rad * scale;
  const sun = add(eye, dir(theta(alt)), L),
    virtual = add(eye, dir(theta(apparent)), L);
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#070e22");
  g.addColorStop(1, "#153457");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 1; i < 184; i++)
    p.dot(
      [((i * 0.74939) % 1) * w, ((i * i * 0.35111) % 1) * h],
      0.35 + ((i * 0.981) % 1) * 0.63,
      "#f0f1ff9c",
    );
  if (air) {
    const halo = c.createRadialGradient(...o, R - 2, ...o, R * 1.36);
    halo.addColorStop(0, "#dbf9ff");
    halo.addColorStop(0.14, "#44aaffad");
    halo.addColorStop(0.5, "#1979ff4d");
    halo.addColorStop(1, "#1867ac00");
    p.dot(o, R * 1.36, halo);
    for (let j = 1; j <= 5; j++)
      p.dot(o, R * (1 + 0.041 * j), "transparent", "#b8eaff27");
  }
  world(p, o, R, theta(alt), true, air);
  p.line(
    [
      [x - w * 0.63, y],
      [x + w * 0.63, y],
    ],
    "#c8eafb95",
    1.4,
    [5, 6],
  );
  const r = Math.min(15, w * 0.025),
    col = moon ? "#eeeef4" : light.sun;
  const aura = c.createRadialGradient(...sun, r, ...sun, r * 4);
  aura.addColorStop(0, "#ffbb68b0");
  aura.addColorStop(1, "#ffaf4800");
  if (!moon) p.dot(sun, r * 4, aura);
  p.dot(sun, r, col, "#fff1ba");
  const u = dir(theta(apparent)),
    curve = seq(97, (i) => {
      const t = 1 - i / 96;
      return [
        x + (sun[0] - x) * t + (x + u[0] * L - sun[0]) * t * (1 - t),
        y + (sun[1] - y) * t + (y + u[1] * L - sun[1]) * t * (1 - t),
      ] as P;
    });
  const visible = apparent >= -16 / 60;
  c.save();
  c.globalAlpha = (s.opacity ?? 75) * 0.01;
  if (scatter && visible && air) {
    for (const [i, wl] of [450, 550, 650].entries()) {
      const a = light.power[(wl - 400) / 5];
      const centre = add(
          o,
          dir(-Math.PI / 2 - sign * (0.16 + 0.135 * i)),
          R * (1 + 0.025 * s.parcel),
        ),
        color = tint(wl);
      c.globalAlpha = 0.3 + clamp(a.parcel * 7) * 0.7;
      p.line([sun, centre], color, 1.8, [], true);
      if (s.step !== 1)
        p.line(
          [centre, eye],
          color,
          1.2 + Math.min(4, 12 * a.rayleigh),
          [],
          true,
        );
      p.dot(centre, 3.4, color, paper);
    }
    c.globalAlpha = 1;
  }
  if (visible || !scatter) {
    p.line(
      s.step === 1 ? curve.slice(0, 48) : curve,
      visible ? "#ffdc85" : "#ffb08e",
      2.5,
      visible ? [] : [3, 6],
      true,
    );
    if (visible && s.motion)
      p.dot(
        curve[Math.floor(((s.motion * 0.31) % 1) * (s.step === 1 ? 47 : 96))],
        4,
        paper,
      );
  }
  if (apparent !== alt && s.step !== 1) {
    p.line([eye, virtual], "#8ff5e9", 1.5, [6, 5]);
    p.dot(virtual, r, "#7eead849", "#98fff1");
  }
  c.restore();
  p.dot(eye, 4, paper, "#47bea7");
  const bg = "#09162bc9";
  p.tag("Observer", [x, y + 27], paper, bg);
  if (w > 540) p.tag("Local horizon", [x - sign * w * 0.18, y - 19], paper, bg);
  p.tag(
    moon ? "Moon" : !visible ? "Below horizon" : "True Sun",
    [sun[0], sun[1] + r + 20],
    paper,
    bg,
  );
  if (apparent !== alt && s.step !== 1)
    p.tag("Apparent", [virtual[0], virtual[1] - r - 19], "#95fff7", bg);
  p.tag(
    scatter
      ? "Shell enlarged · 450 / 550 / 650 nm"
      : "Disc enlarged · angles ×" + fmt(scale),
    [w * 0.5, 21],
    paper,
    bg,
    true,
  );
  if (!scatter && w > 550)
    p.tag(
      "True " + fmt(alt, 2) + "°  ·  Apparent " + fmt(apparent, 2) + "°",
      [w * 0.72, h - 27],
      paper,
      bg,
    );
}
