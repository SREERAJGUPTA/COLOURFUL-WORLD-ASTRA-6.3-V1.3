import { Pad, pictures } from "./draw.ts";
import { clamp } from "./light.ts";

// The photograph supplies a fixed coast, cloud shapes and fine marine detail.
// Wave phases, normals, light direction, exposure and the specular lane are
// derived each frame. Disc contact and all measurements are drawn afterwards.
const vs = `#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(p.x,1.-p.y);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const fs = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 frag;
uniform sampler2D plate, openSea;
uniform vec4 view, crop, light, colour;
uniform vec3 skylight;
uniform float airless, port, waterline;
float luma(vec3 v){return dot(v,vec3(.222,.707,.071));}
vec2 slope(vec2 p,float time){
 vec4 a=p.x*vec4(.17,-.42,.59,-.78)+p.y*vec4(.96,.87,.65,.55);
 vec4 k=vec4(2.55,5.15,9.17,15.33);
 vec4 wave=sin(a*k + time*vec4(1.14,-1.45,2.07,2.98));
 return vec2(dot(wave,vec4(.12,-.28,.29,-.32)),dot(wave,vec4(.52,.36,.25,.15)));
}
void main(){
 float asp=view.x, t=view.y, horizon=view.z;
 float alt=light.x, west=light.y, haze=light.z, moon=light.w;
 vec2 sun=colour.xy;
 float occ=colour.z, day=colour.w;
 float d=uv.y-horizon;
 vec2 dir=vec2((uv.x-sun.x)*asp,uv.y-sun.y);
 float radius=length(dir);
 float hot=1.-smoothstep(1.,21.,alt);
 float twilight=1.-smoothstep(1.,10.,-alt);
 float dark=1.-smoothstep(0.,8.,-alt);
 float blueHour=smoothstep(0.,5.,-alt);
 float x=uv.x-.5;
 vec2 tex=vec2(.5+crop.x*x,crop.w+crop.y*d);
 vec2 sea=vec2(.5+crop.z*x,waterline+view.w*d);
 // Clouds drift more slowly near the horizon. No displacement of waterline.
 tex.x+=sin(t*.019)*.021*smoothstep(.00,.41,-d);
 vec3 cloud=texture(plate,tex).rgb;
 vec3 coast=texture(openSea,sea).rgb;
 float chroma=luma(cloud);
 vec3 gold=mix(vec3(1.,.68,.39),vec3(1.,.47,.19),west);
 vec3 blue=vec3(.037,.095,.225);
 vec3 c;
 if(d<0.){
  float z=clamp(-d/horizon,0.,1.);
  vec3 cool=mix(vec3(.51,.70,.89),skylight,.57);
  vec3 sky=mix(coast,cool,mix(.25,.72,z))*(1.08-.17*z);
  vec3 cloudDay=vec3(.97,.98,1.);
  float cloudShape=clamp((.745-chroma)*1.9,0.,1.);
  // Retain the plate's cloud relief in noon light, removing its warm cast.
  sky=mix(sky,cloudDay,cloudShape*.28*(1.-smoothstep(44.,73.,alt)));
  sky=mix(sky,vec3(.94,.85,.75),haze*.57);
  vec3 coloured=cloud*(.88+.18*dark);
  // Fade the plate's central warmth when the model Sun moves laterally.
  // The irradiated cloud edge and the shadowed edge respond to azimuth.
  float off=abs(sun.x-.5)*2.;
  float baseWarm=exp(-abs(x)*4.3);
  float selfShade=clamp((.67-chroma)*1.34,0.,1.);
  float direction=clamp(dir.x*1.7,-1.,1.);
  coloured*=1.-off*baseWarm*.22;
  coloured*=1.-selfShade*.09*direction*(1.-moon);
  coloured=mix(coloured,vec3(.18,.29,.49)+cloud*vec3(.36,.37,.38),moon);
  vec3 dusk=mix(vec3(.013,.025,.071),blue*(1.43-.62*z),twilight);
  dusk+=cloud*vec3(.22,.24,.39)*twilight;
  coloured=mix(coloured,dusk,blueHour);
  c=mix(coloured,sky,1.-hot);
  c+=gold*exp(-radius*4.)*.20*hot*twilight*(1.-moon);
  c=mix(c,vec3(.008,.012,.02),airless);
  // Illuminated aerosol around the apparent source.
  vec3 halo=mix(mix(gold,vec3(1.,.95,.86),day*.87),vec3(.45,.57,.79),moon);
  c+=halo*(exp(-radius*10.)*(.45-.21*day)+exp(-radius*2.8)*.081)*occ*(1.-airless);
  c+=vec3(.95,.87,.82)*exp(d*85.)*.13*twilight*(1.-airless);
  c=mix(c,coast,port);
 }else{
  float depth=1./(d+.035);
  vec2 pos=vec2(asp*x*depth,depth*2.48);
  vec2 surf=slope(pos,t);
  vec2 chop=slope(pos*2.1+vec2(17.,13.),t*1.41);
  surf+=.44*chop;
  float water=clamp(d*6.,0.,1.);
  float glitter=surf.y*.044+surf.x*.022;
  vec3 albedo=mix(cloud,coast,1.-hot);
  albedo=mix(albedo,coast*vec3(.33,.37,.47),moon);
  vec3 night=mix(vec3(.006,.017,.047),vec3(.073,.145,.23),twilight);
  night+=vec3(.12,.15,.22)*chroma*twilight;
  c=mix(albedo,night,blueHour);
  c=c*(.93+.08*day)+glitter*vec3(.70,.88,1.)*(.32+.68*dark)*water;
  c=mix(c,coast+glitter*vec3(.43,.58,.70)*water,port);
  // Along the projected reflection, wave slopes fragment the light column.
  float band=dir.x+surf.x*(.023+d*.085);
  float attenuation=exp(-abs(band)/(.014+d*.12));
  float tint=exp(-abs(dir.x)*4.9);
  float facet=smoothstep(-.23,.73,surf.y+chop.x*.35);
  float reflectance=attenuation*(.23+1.3*facet*facet)+tint*.16;
  vec3 reflection=mix(mix(gold,vec3(.96,.97,.99),day),vec3(.6,.76,1.),moon);
  c+=reflection*occ*reflectance*(1.-port);
  c=mix(c,c*vec3(.21,.23,.29),airless);
 }
 frag=vec4(clamp(c,0.,1.),1.);
}`;
type Ocean = ReturnType<typeof createPlateShader>;
export function createPlateShader(fragment: string, onRestore: () => void) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    alpha: fragment !== fs,
    depth: false,
    antialias: false,
    stencil: false,
  });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader) ?? "Shader error");
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) ?? "Shader link");
  gl.useProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const textures = new Map<HTMLImageElement, WebGLTexture>();
  const bind = (name: string, image: HTMLImageElement, unit: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    let tex = textures.get(image);
    if (!tex) {
      tex = gl.createTexture()!;

      gl.bindTexture(gl.TEXTURE_2D, tex);
      // Upload decoded RGBA once. Some accelerated Chromium image uploads
      // return a zero texture until an asynchronously decoded WebP is painted.
      const copy = document.createElement("canvas");
      copy.width = image.naturalWidth;
      copy.height = image.naturalHeight;
      const ctx = copy.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, copy.width, copy.height);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        pixels,
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      );
      gl.generateMipmap(gl.TEXTURE_2D);
      if (gl.getError() !== gl.NO_ERROR) {
        gl.deleteTexture(tex);
        throw Error("Plate upload unavailable");
      }
      textures.set(image, tex);
    } else gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(uniform(name), unit);
  };
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
  });
  canvas.addEventListener("webglcontextrestored", onRestore);
  return { canvas, gl, bind, uniform };
}
let ocean: Ocean | undefined;
export function seascape(
  p: Pad,
  alt: number,
  sx: number,
  sy: number,
  horizon: number,
  sky: string,
  visibility: number,
  port = false,
) {
  const { w, h, c, s } = p;
  const west = +((p.id === "C2" && !s.moon) || (p.id === "C7" && !!s.west));
  const name = west ? "evening" : "dawn",
    photo = pictures.get(name),
    sea = pictures.get(port ? "strait" : "sea");
  const waterline = port ? 507.5 / 809 : 0.584;
  const ho = west ? 563 / 887 : 537 / 887;
  const vacuum = p.id === "C7" && s.air === 0;
  if (
    (!port && (!photo?.complete || !photo.naturalWidth)) ||
    !sea?.complete ||
    !sea.naturalWidth
  ) {
    p.missing = true;
    p.fill("#dceaf5");
    return;
  }
  const im = port ? sea : photo!;
  try {
    if (ocean === undefined)
      ocean = createPlateShader(fs, () => {
        ocean = undefined;
      });
    if (ocean && !ocean.gl.isContextLost()) {
      const { canvas, gl, bind, uniform } = ocean;
      const width = Math.round(
        Math.min(
          s.quality === 2 ? 1920 : s.quality === 1 ? 800 : 1280,
          w * (s.guided ? 1.75 : 1),
        ),
      );
      const height = Math.round((width * h) / w);
      if (width !== canvas.width || height !== canvas.height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      bind("plate", im, 0);
      bind("openSea", sea, 1);
      const crop = (img: HTMLImageElement, target: number) => {
        const k = Math.max(
          w / img.width,
          horizon / (img.height * target),
          (h - horizon) / (img.height * (1 - target)),
        );
        return [w / (k * img.width), h / (k * img.height)];
      };
      const [px, py] = crop(im, ho),
        [ax, ay] = crop(sea, waterline);
      gl.uniform4f(uniform("view"), w / h, s.motion ?? 0, horizon / h, ay);
      gl.uniform4f(uniform("crop"), px, py, ax, ho);
      gl.uniform4f(
        uniform("light"),
        alt,
        west,
        s.air === 2 ? clamp((s.haze ?? 0.13) * 2.5) : 0,
        s.moon ?? 0,
      );
      gl.uniform4f(
        uniform("colour"),
        sx / w,
        sy / h,
        visibility,
        clamp(alt / 12),
      );
      gl.uniform1f(uniform("port"), +port);
      gl.uniform1f(uniform("waterline"), waterline);
      gl.uniform1f(uniform("airless"), +vacuum);
      gl.uniform3fv(
        uniform("skylight"),
        (sky.match(/\d+/g) ?? ["100", "145", "230"]).map((e) => +e / 255),
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      c.drawImage(canvas, 0, 0, w, h);
      return;
    }
  } catch (error) {
    console.warn("Static ocean fallback", error);
    ocean = null;
  }
  p.gpu = false;
  p.photo(port ? "strait" : name, port ? waterline : ho, horizon / h);
  if (!port) {
    c.globalAlpha = clamp(alt / 18);
    p.photo("sea", 0.584, horizon / h);
    c.globalAlpha = 1;
    c.fillStyle = vacuum
      ? "#02050a"
      : "rgba(3,14,44," + clamp(-alt / 8, 0, 0.85) + ")";
    c.fillRect(0, 0, w, vacuum ? horizon : h);
  }
}
