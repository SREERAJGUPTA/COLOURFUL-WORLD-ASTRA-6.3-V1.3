import { lessons } from "../src/lessons.ts";
import fs from "node:fs";
const dir = "docs/v3/";
const info = JSON.parse(fs.readFileSync(dir + "recordings.json"));
const ids = Object.keys(lessons);
const captions = JSON.parse(fs.readFileSync(dir + "captions.json"));
const scenes = ids.map((id) => {
  const [label, unit, observation, detail, caption] = captions[id];
  const { lo, hi } = info[id];
  return {
    id,
    title: lessons[id].title,
    ask: lessons[id].question,
    change: label + " · " + lo + unit + " → " + hi + unit,
    observation,
    detail: detail + ".jpg",
    caption,
  };
});
const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lumina Atelier · visual review</title>
<style>
*{box-sizing:border-box}body{background:#fcf8f4;color:#30242c;font:1rem/1.55 system-ui;margin:auto;padding:3vw;max-width:1600px}h1,h2{font:500 clamp(28px,4vw,62px)/1.05 Georgia;letter-spacing:-.04em;margin:8px 0}
h2{font-size:clamp(23px,3vw,43px)}p{margin:8px 0 16px;color:#5c4955}
small,b{color:#8b3455;letter-spacing:.15em;text-transform:uppercase;font-size:12px}
nav{display:flex;flex-wrap:wrap;gap:5px;margin:12px 0}
button,a{background:#fffefc;color:#783957;display:inline-flex;align-items:center;font:600 14px system-ui;border-radius:26px;border:1px solid #e5d6d8;padding:0 17px;min-height:44px;text-decoration:none;cursor:pointer}
button:hover,a:hover{background:#fbe8ec}button[aria-pressed=true]{background:#773652;color:white}
div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-top:20px}figure{margin:0;min-width:0}
figure img,video{display:block;border-radius:17px;width:100%;box-shadow:0 4px 20px #36142013}
figcaption{padding:0 4px 9px;color:#75405b;font-size:.89rem}figure a{border:0;padding:0}figure a img{object-fit:contain;max-height:73vh}
section{margin:22px 0 0;padding-top:20px;border-top:1px solid #e6d9d8}
#clip{margin:0 auto;max-width:1160px}#pair.detail{display:block;max-width:1160px;margin-inline:auto}#pair.detail img{max-height:unset}#observation{font-family:Georgia,serif;font-size:clamp(18px,2vw,24px);max-width:52em;color:#4a273b} button:focus-visible,a:focus-visible{outline:3px solid #1b766c;outline-offset:1px}
#pair.phone{max-width:900px;margin-inline:auto}
@media(max-width:730px){div{grid-template-columns:1fr}button{padding-inline:14px}}
</style>
<small>Optics · Wings B &amp; C</small><h1>Lumina Atelier <em>3.0</em></h1>
<p>Compare the archived local build with the rebuild. Select a still to inspect the original capture.</p>
<nav id="routes" aria-label="Experiment">${scenes.map((s, i) => '<button data-k="' + i + '">' + s.id + "</button>").join("")}</nav>
<section><h2></h2><p id="ask"></p>
<nav id="modes" aria-label="Review mode">${["Experience", "Trace", "Compare", "Phone", "Interaction", "In detail"].map((s, i) => '<button data-m="' + i + '">' + s + "</button>").join("")}<a id="live">Open local experiment ↗</a></nav>
<div id="pair"></div>
<figure id="clip"><figcaption></figcaption><video controls playsinline muted preload="metadata"></video>
<p id="observation"></p><p>Each frame comes from the running app after a control input. The control and readouts are recaptioned below the stage. The five-second playback uses a 24 fps encoding clock. See the separate performance report for real-time results.</p></figure>
</section>
<script>
const records=${JSON.stringify(scenes)},d=document,one=q=>d.querySelector(q),pair=one('#pair'),film=one('video')
let a=Math.max(0,records.findIndex(r=>r.id===location.hash.slice(1))),m=0
const embedded=null,urls=new Map()
function source(path){
 if(!embedded)return path
 if(!urls.has(path)){
  const bytes=Uint8Array.from(atob(embedded[path]),x=>x.charCodeAt(0))
  urls.set(path,URL.createObjectURL(new Blob([bytes],{type:path.endsWith('webm')?'video/webm':'image/jpeg'})))
 }
 return urls.get(path)
}
function photo(path,title){
 const src=source(path)
 return '<figure><figcaption>'+title+'</figcaption><a href="'+src+'" target="_blank" rel="noopener"><img src="'+src+'" alt="'+records[a].id+' · '+title+'"></a></figure>'
}
function draw(){
 const s=records[a];one('h2').textContent=s.id+' · '+s.title;one('#ask').textContent=s.ask;one('#live').href='http://127.0.0.1:4173/#'+s.id
 for(const b of d.querySelectorAll('[data-k]'))b.setAttribute('aria-pressed',String(+b.dataset.k===a))
 for(const b of d.querySelectorAll('[data-m]'))b.setAttribute('aria-pressed',String(+b.dataset.m===m))
 film.pause();one('#clip').hidden=m!==4;pair.style.display=m===4?'none':m===5?'block':'grid';pair.className=m===3?'phone':m===5?'detail':''
 if(m===5){pair.innerHTML=photo(s.detail,s.caption);return}
 if(m===4){film.src=source(s.id+'.webm');film.setAttribute('aria-label',s.title+' · '+s.change);one('#clip figcaption').textContent=s.change;one('#observation').textContent=s.observation;return}
 const path=s.id+['','-trace','-compare','-390'][m]+'.jpg'
 pair.innerHTML=['before/screens/','../screens/'].map((src,i)=>photo(src+path,i?'After · V3':'Before · V2')).join('')
}
d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k)a=+b.dataset.k;else m=+b.dataset.m;draw()});draw()
</script></html>`;
for (const id of ids)
  for (const suff of ["", "-trace", "-compare", "-390"])
    for (const root of ["before/screens/", "../screens/"])
      fs.accessSync(dir + root + id + suff + ".jpg");
fs.writeFileSync(dir + "Review.html", html);

if (process.argv.includes("--portable")) {
  const files = {};
  function add(path) {
    files[path] = fs.readFileSync(dir + path).toString("base64");
  }
  for (const s of scenes) {
    add(s.id + ".webm");
    add(s.detail);
    for (const suffix of ["", "-trace", "-compare", "-390"])
      for (const prefix of ["before/screens/", "../screens/"])
        add(prefix + s.id + suffix + ".jpg");
  }
  fs.writeFileSync(
    "Lumina-V3-Review.html",
    html.replace(
      "const embedded=null",
      "const embedded=" + JSON.stringify(files),
    ),
  );
}
