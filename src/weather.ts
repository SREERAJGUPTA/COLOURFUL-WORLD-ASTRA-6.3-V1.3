import { makeRenderer } from "./renderer.ts";
import * as T from "three";
import { Pad, pictures } from "./draw.ts";
import { rad } from "./light.ts";
let gl: T.WebGLRenderer | undefined,
  off = false;
const room = new T.Scene(),
  camera = new T.Camera();
const clock = { value: 0 },
  frame = { value: new T.Vector2() },
  bounds = { value: new T.Vector2() };
const sky = new T.ShaderMaterial({
  depthTest: false,
  uniforms: { clock, frame, plate: { value: null as T.Texture | null } },
  vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `uniform sampler2D plate;uniform float clock;uniform vec2 frame;varying vec2 u;
void main(){
vec2 v=vec2(.5,.25)+(u-vec2(.5,.246))*frame;
float d=clamp((.25-v.y)*5.,0.,1.);
float swell=sin(94.*v.y-1.26*clock+3.1*sin(v.x*18.+clock*.4));
v.y+=d*(.003*swell+.0016*sin(v.y*202.+clock*1.54+v.x*14.));
v.x+=.023*smoothstep(.32,.74,v.y)*sin(clock*.053+.24*v.y);
vec3 col=texture2D(plate,v).rgb;col+=.06*d*smoothstep(.62,1.,col.b)*swell;
gl_FragColor=vec4(col,1.);}`,
});
room.add(new T.Mesh(new T.PlaneGeometry(2, 2), sky));
const shower = new T.InstancedMesh(
  new T.PlaneGeometry(1, 1),
  new T.ShaderMaterial({
    depthTest: false,
    transparent: true,
    uniforms: { clock, bounds },
    vertexShader: `uniform float clock;varying vec2 q;varying float z;
    void main(){
     float i=float(gl_InstanceID)+1.;z=fract(i*.767913);q=uv;
     float t=clock*(.30+.95*z), y=fract(i*.618034+t);
     float x=fract(i*.431798+.041*t);
     gl_Position=vec4(vec2(x*2.-1.,1.03-y*2.06)+vec2(position.x*(.001+.0015*z)-position.y*.0018,position.y*(.009+.036*z)),0.,1.);
    }`,
    fragmentShader: `varying vec2 q;varying float z;uniform vec2 bounds;
  void main(){if(gl_FragCoord.x<bounds.x||gl_FragCoord.x>bounds.y)discard;
   float a=(1.-abs(q.x-.5)*2.)*sin(q.y*3.14159);
   gl_FragColor=vec4(.91,.97,1.,a*(.18+.37*z));}`,
  }),
  1500,
);
shower.frustumCulled = false;
room.add(shower);
export function shore(p: Pad, k: number) {
  const { s, c, w, h } = p,
    photo = pictures.get("shower");
  if (!off && photo?.naturalWidth)
    try {
      if (!gl) {
        gl = makeRenderer({ alpha: false });
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          off = true;
        });
        gl.domElement.addEventListener(
          "webglcontextrestored",
          () => (off = false),
        );
      }
      const tex = sky.uniforms.plate;
      if (tex.value?.image !== photo) {
        tex.value?.dispose();
        tex.value = new T.Texture(photo);
        tex.value.needsUpdate = true;
      }
      const d = Math.min(
        c.getTransform().a,
        (s.quality === 1 ? 850 : s.quality === 2 ? 2200 : 1580) / w,
      );
      if (
        gl.domElement.width !== Math.floor(w * d) ||
        gl.domElement.height !== Math.floor(h * d)
      )
        gl.setSize(w * d, h * d, false);
      const ratio = Math.max(w / photo.width, h / photo.height) * 1.053;
      frame.value.set(w / (photo.width * ratio), h / (photo.height * ratio));
      clock.value = s.motion;
      const limit = (w * 0.5 + (k * Math.atan(-s.observer / 1500)) / rad) * d;
      bounds.value.set(s.mask === 2 ? limit : 0, s.mask === 1 ? limit : w * d);
      shower.count = s.mask === 3 ? 0 : s.quality === 1 ? 420 : 1150;
      gl.render(room, camera);
      c.drawImage(gl.domElement, 0, 0, w, h);
      return;
    } catch {
      off = true;
    }
  p.gpu = false;
  p.photo("shower", 0.75, 0.754);
}
