import { Pad } from "./draw.ts";
import { type fan } from "./air.ts";
import { clamp } from "./light.ts";
// Remap only the small band containing turning rays. The camera plate
// stays at its native resolution. A continuous angular lookup avoids
// stripe seams when one angular cell covers several projector pixels.
let source: HTMLImageElement | undefined;
let raster: Uint8ClampedArray;
let buffer: HTMLCanvasElement;
let pixels: ImageData;

export function heatField(
  p: Pad,
  map: ReturnType<typeof fan>,
  im: HTMLImageElement,
  k: number,
  ho: number,
  range: number,
  px: number,
  horizon: number,
) {
  const { s, c, w } = p;
  const { rays, span } = map;
  const first = rays.find((r) => !r.ground && r.turn && r.a < 0);
  if (!first) return;
  const depth = -px * first.a;
  if (depth < 0.5) return;
  const width = Math.min(w, depth * 5.05 + 8);
  const scale = Math.min(1.5, 640 / width);
  const W = Math.ceil(width * scale),
    H = Math.ceil(depth * scale);
  try {
    if (renderHeat(p, map, im, k, ho, range, px, horizon, width, depth, W, H))
      return;
  } catch (error) {
    shader = null;
    console.warn("CPU heat fallback", error);
  }
  const sw = im.width,
    sh = im.height;
  if (source !== im) {
    const canvas = document.createElement("canvas");
    canvas.width = sw;
    canvas.height = sh;
    const a = canvas.getContext("2d")!;
    a.drawImage(im, 0, 0);
    raster = a.getImageData(0, 0, sw, sh).data;
    source = im;
  }
  if (!buffer) buffer = document.createElement("canvas");
  if (!pixels || W !== buffer.width || H !== buffer.height) {
    buffer.width = W;
    buffer.height = H;
    pixels = new ImageData(W, H);
  }
  p.gpu = false;
  const t = s.motion ?? 0,
    strength = (clamp(s.heat / 45) * (s.gust ?? 65)) / 65;
  const out = pixels.data;
  out.fill(0);
  const n = rays.length - 1;
  const sourceHeight = (z: number) =>
    sh * (ho - (0.57 * Math.atan2(z - s.roadEye, range)) / 0.054);
  for (let y = 0; y < H; y++) {
    const d = (y + 0.5) / scale;
    const index = (0.5 - d / px / span) * n;
    const i = Math.max(0, Math.floor(index));
    const u = index - i,
      lo = rays[i],
      hi = rays[i + 1];
    if (lo.ground || !lo.turn) continue;
    const sy = sourceHeight(lo.z * (1 - u) + hi.z * u);
    const xMax = 2.22 * d + 5;
    const rel = d / depth;
    const horizonWeight = clamp(d / 4);
    const drift1 = Math.sin(0.54 * d + 1.63 * t) * 1.45;
    const drift2 = Math.cos(1.62 * d - 2.7 * t) * 0.8;
    const begin = Math.max(0, Math.floor(W * 0.5 - xMax * scale)),
      end = Math.min(W, Math.ceil(W * 0.5 + xMax * scale));
    for (let x = begin; x < end; x++) {
      const dx = (x + 0.5 - W * 0.5) / scale;
      const flow =
        Math.sin(0.16 * dx + drift1 - 0.4 * t) +
        0.56 * Math.cos(0.36 * dx + drift2 + 0.8 * t);
      const ripple = (drift1 + drift2 + flow) * strength;
      // Weaker fluctuations over the road edges represent a cooler
      // shoulder. Only the computed turning envelope can contribute sky.
      const side = clamp((1 - Math.abs(dx) / xMax) * 4 + 0.17 * flow);
      const contact = clamp((1 - rel) * 6 + flow * 0.21);
      const a = horizonWeight * side * contact * (0.72 + 0.052 * ripple);
      if (a <= 0) continue;
      const xx = clamp(sw * 0.5 + (dx + ripple * 1.15) / k, 0, sw - 2);
      const yy = clamp(sy + sh * 0.00195 * ripple, 0, sh - 2);
      const x0 = xx | 0,
        y0 = yy | 0;
      const j = (x0 + y0 * sw) * 4,
        l = j + sw * 4;
      const X = xx - x0,
        Y = yy - y0;
      const offset = (x + y * W) * 4;
      for (let m = 0; m < 3; m++)
        out[offset + m] =
          (raster[j + m] * (1 - X) + raster[j + 4 + m] * X) * (1 - Y) +
          (raster[l + m] * (1 - X) + raster[l + 4 + m] * X) * Y;
      out[offset + 3] = a * 255;
    }
  }
  buffer.getContext("2d")!.putImageData(pixels, 0, 0);
  c.drawImage(buffer, (w - width) / 2, horizon, width, depth);
}

// A one-row texture encodes the calculated source angle for each
// launch angle. It changes only when the optical conditions change.
// The GPU interpolates the field over the small affected region.
import { createPlateShader } from "./ocean.ts";
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 frag;
uniform sampler2D road, field;
uniform vec4 scene;
uniform vec4 projection;
void main(){
 float t=scene.x, strength=scene.y, depth=scene.z, width=scene.w;
 float d=uv.y*depth, x=(uv.x-.5)*width;
 float u=(.5-d/projection.x)*projection.y;
 ivec2 a=ivec2(max(0.,floor(u)),0);
 vec2 lo=texelFetch(field,a,0).xy;
 vec2 hi=texelFetch(field,a+ivec2(1,0),0).xy;
 float y=mix(lo.x,hi.x,fract(u));
 float drift=sin(.54*d+1.63*t)*1.45;
 float air=cos(1.62*d-2.7*t)*.8;
 float flow=sin(.16*x+drift-.4*t)+.56*cos(.36*x+air+.8*t);
 float ripple=(drift+air+flow)*strength;
 float side=clamp((1.-abs(x)/(2.22*d+5.))*4.+.17*flow,0.,1.);
 float contact=clamp((1.-uv.y)*6.+flow*.21,0.,1.);
 float a0=clamp(d*.25,0.,1.)*lo.y*side*contact*(.72+.052*ripple);
 vec2 sampleAt=vec2(.5+(x+ripple*1.15)*projection.z,y+.00195*ripple);
 vec3 colour=texture(road,sampleAt).rgb;
 frag=vec4(colour*a0,a0);
}`;
let shader: ReturnType<typeof createPlateShader> | undefined;
let table: WebGLTexture | undefined;
let lastField: ReturnType<typeof fan> | undefined;
let previousKey = "";
function renderHeat(
  p: Pad,
  map: ReturnType<typeof fan>,
  im: HTMLImageElement,
  k: number,
  ho: number,
  range: number,
  px: number,
  horizon: number,
  width: number,
  depth: number,
  W: number,
  H: number,
) {
  const { s, c, w } = p;
  if (shader === undefined)
    shader = createPlateShader(fragment, () => {
      shader = undefined;
      table = undefined;
      lastField = undefined;
    });
  if (!shader || shader.gl.isContextLost()) return false;
  const { gl, canvas, uniform, bind } = shader;
  if (W !== canvas.width || H !== canvas.height) {
    canvas.width = W;
    canvas.height = H;
    gl.viewport(0, 0, W, H);
  }
  bind("road", im, 0);
  gl.activeTexture(gl.TEXTURE1);
  if (!table) table = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, table);
  const key = [ho, range, s.roadEye].join();
  if (lastField !== map || key !== previousKey) {
    const row = new Float32Array(map.rays.length * 2);
    map.rays.forEach((r, i) => {
      row[i * 2] = ho - (0.57 * Math.atan2(r.z - s.roadEye, range)) / 0.054;
      row[i * 2 + 1] = +(r.turn && !r.ground);
    });
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RG32F,
      map.rays.length,
      1,
      0,
      gl.RG,
      gl.FLOAT,
      row,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    previousKey = key;
    lastField = map;
  }
  gl.uniform1i(uniform("field"), 1);
  gl.uniform4f(
    uniform("scene"),
    s.motion ?? 0,
    (clamp(s.heat / 45) * (s.gust ?? 65)) / 65,
    depth,
    width,
  );
  gl.uniform4f(
    uniform("projection"),
    px * map.span,
    map.rays.length - 1,
    1 / (k * im.width),
    0,
  );
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  c.drawImage(canvas, (w - width) / 2, horizon, width, depth);
  return true;
}
