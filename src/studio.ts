import { makeRenderer } from "./renderer.ts";
import mount from "./goniometer.json";
import barrel from "./barrel.json";
import * as T from "three";
import {
  type P,
  prismPose,
  type Params,
  rad,
  rot,
  seq,
  type solveBench,
} from "./light.ts";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
let renderer: T.WebGLRenderer | undefined,
  failed = false;
export function resetGPU() {
  renderer?.dispose();
  renderer = undefined;
  failed = false;
}
export let notifyLoss = () => {};
export function onLoss(f: () => void) {
  notifyLoss = f;
}
const glass = new T.ShaderMaterial({
  uniforms: {
    room: { value: null as T.Texture | null },
    toBench: { value: new T.Matrix4() },
    fixture: { value: false },
    viewSize: { value: new T.Vector2() },
    eta: { value: 0.66 },
    shutter: { value: 0 },
  },
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  vertexShader: `uniform mat4 toBench; uniform bool fixture; varying vec3 N; varying vec3 p;
void main(){N=normalize(normalMatrix*normal); p=fixture ? (toBench*modelMatrix*vec4(position,1.)).xyz : position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz)); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D room; uniform vec2 viewSize; uniform float eta; uniform float shutter;varying vec3 N;varying vec3 p;
void main(){
vec3 n=normalize(N); vec3 r=reflect(vec3(0.,0.,-1.),n);
float f=pow(1.-abs(n.z),2.4);
float u=(p.x*9.+p.y*4.+p.z*2.)/(1.+length(p)*4.)+r.x*.65;
float spec=smoothstep(.12,.34,cos(u*3.))*.24 + smoothstep(.96,1.,cos(u*7.+r.y*2.))*.48;
if(shutter!=0.){
 float dz=fwidth(gl_FragCoord.z);
 float dv=clamp(shutter*u,-2.*fwidth(u),2.*fwidth(u));
 if(dz<.0002){
 for(int i=1;i<=3;i++){
 float t=u+dv*(float(i)/3.-.5);
 spec+=smoothstep(.12,.34,cos(t*3.))*.24+smoothstep(.96,1.,cos(t*7.+r.y*2.))*.48;
 }
 spec*=.25;
 }
}
float strip=pow(abs(dot(n,normalize(vec3(-.4,.8,.45)))),18.);
vec3 col=mix(vec3(.18,.4,.5),vec3(.82,.95,.99),.45+.35*r.y+.2*sin(u*4.));
col+=spec+strip+f*.55;
vec2 uv=gl_FragCoord.xy/viewSize;
vec3 transmitted=refract(vec3(0.,0.,-1.),faceforward(n,vec3(0.,0.,-1.),n),eta);
vec3 body=texture2D(room,clamp(uv+transmitted.xy*.14,.001,.999)).rgb;
vec3 reflection=texture2D(room,vec2(.5+.49*sin(u+r.x*3.),.85+.14*r.y)).rgb;
float edge=pow(1.-abs(n.z),4.);
col=body*.56+reflection*vec3(.51,.63,.72)+col*.28+vec3(.61,.84,1.)*(edge+.35*spec);
gl_FragColor=vec4(col,.61+.31*f+.1*spec);
}`,
});
const metal = new T.MeshStandardMaterial({
  color: 0xbcb9b7,
  metalness: 0.25,
  roughness: 0.32,
});
const black = new T.MeshStandardMaterial({
  color: 0x313741,
  metalness: 0.22,
  roughness: 0.27,
});
const white = new T.MeshStandardMaterial({ color: 0xfdf8ef, roughness: 0.5 });
const lamp = new T.MeshBasicMaterial({ color: 0xfff4bf });
const water = new T.ShaderMaterial({
  uniforms: {
    environment: { value: null as T.Texture | null },
    spin: { value: 0 },
  },
  vertexShader: `varying vec3 normalV;
 void main(){normalV=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D environment; uniform float spin; varying vec3 normalV;
 vec3 sampleSky(vec3 d){
   float x=atan(d.x,-d.z)*.16+.5;
   return texture2D(environment,vec2(x,clamp(.31+.64*d.y,.005,.995))).rgb;
 }
 void main(){
   vec3 n=normalize(normalV);
   vec3 I=vec3(0.,0.,-1.);
   vec3 r=reflect(I,n);
   vec3 t=refract(I,n,1./1.333);
   vec3 n2=normalize(n-2.*dot(n,t)*t);
   t=refract(t,-n2,1.333);
   float F=.0204+.9796*pow(1.-max(0.,n.z),5.);
   vec3 color=mix(sampleSky(t)*vec3(.52,.71,.82),sampleSky(r),min(.96,F*1.7+.12));
   float glint=pow(max(0.,dot(r,normalize(vec3(-.72+spin,.84,.3)))),55.);
   float halo=smoothstep(.84,1.,-r.y)*smoothstep(-.4,.4,r.x);
   color+=glint*vec3(1.,1.,.95)+halo*vec3(.3,.43,.48)+F*vec3(.35,.55,.62);
   gl_FragColor=vec4(color,1.);
 }`,
});
const brass = new T.MeshStandardMaterial({
  color: 0xcfa165,
  roughness: 0.25,
  metalness: 0.46,
});
const parts = (model: typeof barrel) =>
  model.map((part) => {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(part.xyz, 3));
    geo.setIndex(part.idx);
    geo.computeVertexNormals();
    return {
      geo,
      mat: (
        { black, steel: metal, brass, lens: lamp } as Record<string, T.Material>
      )[part.material],
    };
  });
const barrelParts = parts(barrel),
  stageParts = parts(mount);
// Local coordinates on a one-unit rounded box. A curved meniscus, the
// grazing-angle reflection and the background extinction are decorative.
// src/air.ts is the only source of chamber readings.
const liquid = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { density: { value: 0 }, tea: { value: 0 } },
  vertexShader: `varying vec3 local;varying vec3 N;void main(){
    local=position;N=normalize(normalMatrix*normal);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader: `varying vec3 local;varying vec3 N;uniform float density,tea;
  void main(){
    vec3 n=normalize(N);
    float f=.02+.98*pow(1.-abs(n.z),5.);
    vec3 q=reflect(vec3(0.,0.,-1.),n);
    float bank=min(.5-abs(local.x),.5-abs(local.y));
    float meniscus=exp(-max(0.,bank)*50.)*smoothstep(.44,.5,local.z);
    float stripe=cos(11.*local.x+3.6*local.y+2.1*q.x);
    float rim=pow(abs(stripe),17.)*.22+f*.7+meniscus*.46;
    vec3 fluid=mix(vec3(.19,.49,.58),vec3(.98,.73,.33),tea);
    fluid=mix(fluid,vec3(.86,.88,.82),density*.74);
    float depth=.43+.47*(.5+local.z);
    vec3 col=fluid*depth+vec3(.6,.94,1.)*rim+.09*stripe;
    gl_FragColor=vec4(col,clamp(.23+density*.45+rim,.16,.91));
  }`,
});
const sample = liquid.clone();
const cellWall = glass.clone();
cellWall.fragmentShader =
  cellWall.fragmentShader.split("vec2 uv=")[0] +
  "gl_FragColor=vec4(col,.055+.33*f+.016*spec+.16*abs(r.x));}";
cellWall.fragmentShader = cellWall.fragmentShader
  .replace("spec+strip+f*.55", "spec*.38+strip+f*.65")
  .replace(
    ".30+.45*f+.14*spec+.12*abs(r.x)",
    ".055+.33*f+.016*spec+.16*abs(r.x)",
  );
const rim = new T.LineBasicMaterial({
  color: 0xeaffff,
  transparent: true,
  opacity: 0.82,
});
const dark = new T.LineBasicMaterial({
  color: 0x486072,
  transparent: true,
  opacity: 0.55,
});
const cache = new Map<string, T.BufferGeometry>();
function geom(key: string, create: () => T.BufferGeometry) {
  if (!cache.has(key)) cache.set(key, create());
  return cache.get(key)!;
}
const sphere = geom("drop", () => new T.SphereGeometry(1, 80, 48));
const cylinder = geom("cylinder", () => new T.CylinderGeometry(1, 1, 1, 96));
const box = geom("box", () => new RoundedBoxGeometry(1, 1, 1, 2, 0.035));
type Bench = ReturnType<typeof solveBench>["b"];
export function projection(
  w: number,
  h: number,
  pair: boolean,
  top: boolean,
  zoom: number,
  s?: Params,
) {
  const upright = s?.orientation === 1 || s?.orientation === 2;
  const scale =
    Math.min(
      w / (pair ? 0.638 : top ? 0.718 : 0.655),
      h /
        (upright ? 0.403 : top ? (pair ? 0.315 : 0.492) : pair ? 0.346 : 0.37),
    ) * zoom;
  const angle =
      rad *
      ((upright || top ? 0 : pair ? -8 : -30) + (top ? 0 : s?.orbit || 0)),
    tilt = top ? 0 : rad * (upright ? (s?.tilt ?? 43) * 0.27 : (s?.tilt ?? 43));
  const cx = w * (s?.macro ? 0.5 : 0.423),
    cy =
      h *
      (s?.macro
        ? 0.51
        : upright
          ? s?.orientation === 2
            ? 0.59
            : 0.41
          : top
            ? pair
              ? 0.406
              : 0.288
            : 0.478);
  const project = (p: P, z = 0): P => {
    const [x, y] = rot(p, angle);
    return [
      cx + scale * x,
      cy + scale * (y * Math.cos(tilt) - z * Math.sin(tilt)),
    ];
  };
  return { scale, angle, tilt, cx, cy, project };
}
type View = ReturnType<typeof projection>;
// Keep the camera, light rig and render lists alive between optical adjustments.
const sc = new T.Scene(),
  g = new T.Group();
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.001, 20);
camera.position.z = 5;
const key = new T.DirectionalLight(0xfff4e8, 2.2),
  back = new T.DirectionalLight(0xe6faff, 2.4);
key.position.set(-3, 4, 3);
back.position.set(3, 2, -2);
sc.add(g, key, back, new T.HemisphereLight(0xfffdf5, 0xb6bbcf, 1.64));

function bevel(half: number, rise: number) {
  const outline = new T.Shape([
    new T.Vector2(-half, 0),
    new T.Vector2(0, rise),
    new T.Vector2(half, 0),
  ]);
  const body = new T.ExtrudeGeometry(outline, {
    depth: 0.072,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.00085,
    bevelThickness: 0.001,
    steps: 1,
  });
  return {
    body,
    edge: new T.EdgesGeometry(body, 12),
    border: new T.EdgesGeometry(body, 26),
  };
}
const profiles = new Map<string, ReturnType<typeof bevel>>();
function profile(half: number, rise: number) {
  const key = half.toFixed(10) + "/" + rise.toFixed(10);
  const previous = profiles.get(key);
  if (previous) return previous;
  // The two prisms share the same cut. Bound memory during apex sweeps.
  if (profiles.size >= 6) {
    const [old, model] = profiles.entries().next().value!;
    for (const geom of Object.values(model)) geom.dispose();
    profiles.delete(old);
  }
  const model = bevel(half, rise);
  profiles.set(key, model);
  return model;
}

export function studio(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  v: View,
  s: Params,
  b?: Bench,
  mode = "prism",
  sky?: HTMLImageElement,
) {
  if (failed) return false;
  try {
    if (!renderer) {
      renderer = makeRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.domElement.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        failed = true;
        notifyLoss();
      });
      renderer.domElement.addEventListener("webglcontextrestored", () => {
        failed = false;
        notifyLoss();
      });
    }
    g.clear();
    const r = renderer,
      { cx, cy, scale, angle, tilt } = v;
    glass.uniforms.shutter.value = s.shutter || 0;
    const ratio = Math.min(
      2,
      Math.max(devicePixelRatio, c.getTransform().a),
      (s.quality === 1 ? 840 : s.quality === 2 ? 2200 : s.active ? 980 : 1700) /
        w,
    );
    if (
      r.domElement.width !== Math.floor(w * ratio) ||
      r.domElement.height !== Math.floor(h * ratio)
    )
      r.setSize(w * ratio, h * ratio, false);
    glass.uniforms.viewSize.value.set(r.domElement.width, r.domElement.height);
    glass.uniforms.eta.value = 1 / [1.52, 1.62, 1.5][s.glass || 0];
    if (b && sky?.naturalWidth && glass.uniforms.room.value?.image !== sky) {
      glass.uniforms.room.value?.dispose();
      const tex = new T.Texture(sky);
      tex.needsUpdate = true;
      glass.uniforms.room.value = tex;
    }
    camera.left = -cx / scale;
    camera.right = (w - cx) / scale;
    camera.top = cy / scale;
    camera.bottom = (cy - h) / scale;
    camera.updateProjectionMatrix();
    g.rotation.set(-tilt, mode === "cells" ? s.yaw || 0 : 0, -angle, "XYZ");
    function mesh(
      geo: T.BufferGeometry,
      mat: T.Material,
      x: number,
      y: number,
      z: number,
      a = 1,
      b = 1,
      d = 1,
    ) {
      const o = new T.Mesh(geo, mat);
      o.position.set(x, -y, z);
      o.scale.set(a, b, d);
      g.add(o);
      return o;
    }
    function disc(
      x: number,
      y: number,
      z: number,
      diam: number,
      depth: number,
      mat = metal,
    ) {
      const o = mesh(cylinder, mat, x, y, z, diam / 2, depth, diam / 2);
      o.rotation.x = Math.PI / 2;
      return o;
    }
    function lampAt(x: number, y: number, k = 1) {
      for (const { geo, mat } of barrelParts)
        mesh(geo, mat, x, y, 0, k, k, k).rotation.z = b
          ? -Math.atan2(b.direction[1], b.direction[0])
          : 0;
    }
    glass.uniforms.fixture.value = !!b;
    if (b) {
      // Keep the original lab coordinates for the reflection field.
      g.updateMatrix();
      glass.uniforms.toBench.value.copy(g.matrix).invert();
      glass.uniforms.toBench.value.elements[14] += 0.036;
    }
    function prism(ps: P[]) {
      const { x, y, heading, flip, half, rise } = prismPose(ps);
      const { body, edge, border } = profile(half, rise);
      const solid = new T.Mesh(body, glass);
      solid.position.set(x, y, -0.036);
      solid.rotation.z = heading;
      solid.scale.y = flip;
      solid.add(
        new T.LineSegments(edge, rim),
        new T.LineSegments(border, dark),
      );
      g.add(solid);
    }
    if (b) {
      if (b.fixed) {
        const y = Math.max(...b.first.map((v) => v[1]));
        mesh(box, black, 0, y + 0.003, 0, 0.136, 0.006, 0.083);
        mesh(box, brass, 0, y + 0.007, 0, 0.138, 0.002, 0.081);
        const foot = new T.Group();
        for (const { geo, mat } of stageParts) foot.add(new T.Mesh(geo, mat));
        foot.position.y = -y + 0.028;
        foot.rotation.x = -Math.PI / 2;
        g.add(foot);
        if (s.orientation === 2)
          for (const k of [-1, 1])
            mesh(
              box,
              metal,
              k * 0.008,
              y - 0.004,
              0,
              0.008,
              0.013,
              0.078,
            ).rotation.z = k * 0.44;
      } else for (const { geo, mat } of stageParts) mesh(geo, mat, 0, 0, 0);
      prism(b.first);
      lampAt(...b.source);
      if (b.pair && !s.remove) {
        const x = b.second.reduce((a, p) => a + p[0], 0) / 3,
          y = b.second.reduce((a, p) => a + p[1], 0) / 3;
        mesh(box, metal, x, y, -0.044, 0.133, 0.12, 0.012).rotation.z =
          -s.twist * rad;
        prism(b.second);
      }
      const [x, y] = b.screen,
        a = Math.atan2(b.axis[1], b.axis[0]);
      mesh(box, metal, x, y, -0.046, 0.034, 0.197, 0.009).rotation.z = -a;
      mesh(
        box,
        black,
        x + 0.004 * Math.cos(a),
        y + 0.004 * Math.sin(a),
        0.018,
        0.006,
        0.193,
        0.128,
      ).rotation.z = -a;
      mesh(box, white, x, y, 0.018, 0.005, 0.184, 0.12).rotation.z = -a;
    } else if (mode === "drop") {
      const env = water.uniforms.environment;
      if (sky?.naturalWidth && env.value?.image !== sky) {
        env.value?.dispose();
        env.value = new T.Texture(sky);
        env.value.needsUpdate = true;
      }
      water.uniforms.spin.value = 0.14 * Math.sin((s.motion || 0) * 0.48);
      mesh(sphere, sky?.naturalWidth ? water : glass, 0, 0, 0);
    } else
      for (let j = 0; j < 2; j++) {
        const y = j ? 0.072 : -0.072;
        const path = (s.path ?? 20) * 0.01;
        lampAt(-0.153, y, 1.03);
        mesh(box, black, 0, y, -0.049, 0.276, 0.093, 0.006);
        mesh(box, metal, 0, y, -0.045, 0.268, 0.087, 0.004);
        mesh(box, black, 0, y, -0.043, 0.261, 0.078, 0.002);
        for (const side of [-1, 1])
          disc(side * 0.132, y, -0.043, 0.006, 0.003, brass);
        if (!j || !s.remove) {
          const density = s.medium >= 2 ? s.concentration * 0.01 : 0;
          sample.uniforms.density.value = density;
          sample.uniforms.tea.value =
            s.medium === 1 ? s.concentration * 0.01 : 0;
          mesh(
            box,
            j ? sample : liquid,
            0,
            y,
            -0.005,
            path - 0.005,
            0.062,
            0.068,
          );
          mesh(box, cellWall, 0, y, -0.04, path, 0.066, 0.004);
          for (const side of [-1, 1]) {
            mesh(box, cellWall, 0, y + side * 0.032, 0.001, path, 0.002, 0.084);
            mesh(
              box,
              cellWall,
              side * (path / 2 - 0.001),
              y,
              0.001,
              0.002,
              0.062,
              0.084,
            );
            mesh(box, cellWall, 0, y + side * 0.032, 0.043, path, 0.003, 0.003);
          }
          mesh(box, cellWall, 0, y, 0.0295, path - 0.004, 0.062, 0.0015);
          const outline = new T.LineSegments(
            geom(
              "cellEdges",
              () => new T.EdgesGeometry(new T.BoxGeometry(0.2, 0.066, 0.084)),
            ),
            rim,
          );
          outline.scale.x = path / 0.2;
          outline.position.y = -y;
          g.add(outline);
        }
        mesh(box, black, 0.15, y, -0.045, 0.035, 0.082, 0.008);
        mesh(box, metal, 0.156, y, 0, 0.006, 0.076, 0.091);
        mesh(box, white, 0.15, y, 0, 0.005, 0.075, 0.09);
      }
    r.render(sc, camera);
    c.drawImage(r.domElement, 0, 0, w, h);
    g.clear();
    return true;
  } catch (e) {
    console.warn("Scientific fallback", e);
    failed = true;
    return false;
  }
}
