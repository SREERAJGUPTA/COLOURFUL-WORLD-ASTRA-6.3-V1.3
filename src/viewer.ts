import { lessons } from "./lessons.ts";
import { Pad, prism } from "./draw.ts";
import { scene } from "./scenes.ts";
import { bow, index, clamp, type Params } from "./light.ts";
import "./viewer.css";
const refs: Record<string, number[]> = {
  B1: [1],
  B2: [2],
  B3: [4],
  B4: [8],
  B5: [8],
  B6: [17],
  C1: [21],
  C2: [21],
  C5: [24, 25],
  C6: [24, 25],
};
const captions: Record<number, string> = {
  1: "Measure the angles from each normal. The drawing is schematic.",
  2: "The coloured bands sample a continuous spectrum.",
  4: "Test the proposed alignment with the live detector. Check both direction and overlap.",
  8: "Different colours reach the eye from different drops. Use the drop section to count partial reflections.",
  17: "Compare the clear and scattering paths. Particle size is exaggerated.",
  21: "Compare the geometric Sun and its apparent image. The delay depends on the observing site.",
  24: "Apparent motion and intensity variation are distinct. The planet can also twinkle.",
  25: "Source animation · schematic. Compare the model’s intensity records under matched conditions.",
};
const sequence: Record<string, string> = {
  B1: "Rotate a prism and watch its normals.",
  B2: "Follow the selected wavelength across the screen.",
  B3: "Approach alignment and check the detector.",
  B4: "Follow one internal reflection. The marker shows light slowed for teaching.",
  B5: "Trace the second internal reflection. Motion is slowed for teaching.",
  B6: "Increase the concentration in a scattering cell.",
  C1: "Follow the upper limb across the horizon.",
  C2: "Look for the last refracted light.",
  C3: "Increase surface heating on the highway.",
  C4: "Watch an inversion produce multiple images.",
  C5: "A point source through moving air.",
  C6: "Compare a point and a disc in the same air.",
  C7: "Follow changes in direct and scattered light through the day.",
};
type Stroke = number[][];
type Sheet = {
  name: string;
  info: string;
  url: string;
  thumb?: string;
  kind?: "gif" | "video";
};
export const showing = () => !!document.querySelector("#viewer[open]");
export function slides(id: string, state: Params, done: () => void) {
  const dlg = document.createElement("dialog");
  dlg.id = "viewer";
  dlg.setAttribute("aria-label", lessons[id].title + " teaching slides");
  document.body.append(dlg);
  const button = (key: string, label: string, tip = label) =>
    '<button type="button" data-do="' +
    key +
    '" title="' +
    tip +
    '" aria-label="' +
    tip +
    '">' +
    label +
    "</button>";
  dlg.innerHTML =
    '<div class="shelf"><strong><small>Visual atlas</small> ' +
    id +
    " · " +
    lessons[id].title +
    "</strong>" +
    button("less", "−", "Zoom out") +
    button("fit", "Fit") +
    button("actual", "1∶1", "Actual size") +
    button("plus", "+", "Zoom in") +
    button("laser", "Laser") +
    button("pen", "Pen") +
    button("undo", "Undo") +
    button("clear", "Clear") +
    button("quiet", "Present") +
    button("full", "⛶", "Fullscreen") +
    button("close", "×", "Return to experiment") +
    '</div><div class="port"><div class="plane"><div class="media"></div><canvas class="ink"></canvas><i></i></div></div><div class="playback"></div><div class="caption"></div><div class="shelf deck"></div>' +
    button("exit", "Tools");
  const el = <T extends HTMLElement = HTMLElement>(q: string) =>
    dlg.querySelector<T>(q)!;
  const port = el(".port"),
    plane = el(".plane"),
    media = el(".media"),
    caption = el(".caption"),
    deck = el(".deck"),
    pb = el(".playback"),
    laser = el("i");
  const ink = el<HTMLCanvasElement>(".ink"),
    ctx = ink.getContext("2d")!;
  const sheets: Sheet[] = [];
  let dispose = () => {},
    current = 0,
    W = 1024,
    H = 512,
    x = 0,
    y = 0,
    z = 1,
    fit = 1,
    tool = "",
    gesture = 0,
    serial = 0;
  const points = new Map<number, number[]>(),
    marks: Stroke[][] = [];
  const s: Params = {
    ...state,
    step: 0,
    zoom: 1,
    quality: 2,
    guided: 0,
    compare: 0,
    study: 0,
    active: 0,
    shutter: 0,
  };
  if (id === "B4" || id === "B5")
    s.impact ||= bow(index(s.wave, 2), s.order).impact;
  function snapshot(trace: boolean, name: string) {
    const panel = document.createElement("canvas");
    panel.width = 2560;
    panel.height = 1280;
    const c = panel.getContext("2d")!;
    c.scale(2.5, 2.5);
    const p = new Pad(c, 1024, 512, s, id, trace, true);
    if (/^B[123]$/.test(id)) prism(p);
    else scene(p);
    sheets.push({
      name,
      info: p.desc + " · " + p.detail,
      url: panel.toDataURL("image/webp", 0.96),
    });
  }
  dlg.showModal();
  snapshot(false, "Observation");
  snapshot(true, "Ray diagram");
  for (const i of refs[id] || []) {
    const gif = i === 25;
    sheets.push({
      name: gif ? "Animation" : "Class slide",
      info: "Classroom collection · " + captions[i],
      url: gif
        ? "./star-cycle.gif"
        : "./class-" + i + ([4, 8, 17].includes(i) ? ".svg" : ".webp"),
      thumb: gif
        ? "./study-25.webp"
        : i === 4
          ? "./class-4.svg"
          : "./study-" + i + ".webp",
      kind: gif ? "gif" : undefined,
    });
  }
  sheets.push({
    name: "Film",
    url: "./motion-" + id + ".webm",
    thumb: "./motion-" + id + ".webp",
    info: "Model film · " + sequence[id],
    kind: "video",
  });
  deck.innerHTML =
    button("prev", "‹", "Previous slide") +
    sheets
      .map((m, i) =>
        button(
          "go" + i,
          '<img alt="" src="' + (m.thumb || m.url) + '">' + m.name,
          m.name,
        ),
      )
      .join("") +
    button("next", "›", "Next slide");
  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.strokeStyle = "#e73f67";
    ctx.lineWidth = Math.max(2, W / 420);
    for (const stroke of marks[current] || []) {
      ctx.beginPath();
      stroke.forEach(([u, v], i) => (i ? ctx.lineTo(u, v) : ctx.moveTo(u, v)));
      ctx.stroke();
    }
  }
  function place() {
    x = clamp(
      x,
      -Math.max(0, (W * z - port.clientWidth) / 2),
      Math.max(0, (W * z - port.clientWidth) / 2),
    );
    y = clamp(
      y,
      -Math.max(0, (H * z - port.clientHeight) / 2),
      Math.max(0, (H * z - port.clientHeight) / 2),
    );
    plane.style.transform =
      "translate(-50%,-50%) translate(" +
      x +
      "px," +
      y +
      "px) scale(" +
      z +
      ")";
    laser.style.transform = "translate(-50%,-50%) scale(" + 1 / z + ")";
  }
  function reset() {
    fit = Math.min(port.clientWidth / W, port.clientHeight / H);
    z = fit;
    x = y = 0;
    place();
  }
  function size(w: number, h: number) {
    W = ink.width = w;
    H = ink.height = h;
    plane.style.width = W + "px";
    plane.style.height = H + "px";
    reset();
    draw();
  }
  function zoom(k: number, a = 0, b = 0) {
    const next = clamp(k, Math.min(fit, 1), Math.max(4, fit * 8));
    x = a - ((a - x) * next) / z;
    y = b - ((b - y) * next) / z;
    z = next;
    place();
  }
  function remove() {
    serial++;
    dispose();
    dispose = () => {};
    pb.replaceChildren();
    media.replaceChildren();
    points.clear();
    laser.hidden = true;
  }
  const failed = () => {
    caption.textContent =
      "Media could not be decoded. The observation and ray diagram are available.";
  };
  async function select(i: number) {
    remove();
    current = (i + sheets.length) % sheets.length;
    marks[current] ??= [];
    const page = sheets[current],
      token = serial;
    deck
      .querySelectorAll("button")
      .forEach((b, j) =>
        b.setAttribute("aria-pressed", String(j === current + 1)),
      );
    caption.textContent =
      current + 1 + " / " + sheets.length + "   ·   " + page.info;
    deck
      .querySelector<HTMLElement>("[aria-pressed=true]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (!document.body.classList.contains("still"))
      media.animate(
        [
          { opacity: 0.25, transform: "scale(.989)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        { duration: 260, easing: "ease-out" },
      );
    const still = () => {
      const img = new Image();
      img.alt = page.name;
      img.onload = () => {
        if (token === serial) size(img.naturalWidth, img.naturalHeight);
      };
      img.onerror = failed;
      img.src = page.url;
      media.replaceChildren(img);
    };
    if (!page.kind) return still();
    pb.innerHTML =
      button("restart", "↺", "Replay") +
      button("back", "−1", "Previous frame") +
      button("play", "Play") +
      button("forward", "+1", "Next frame") +
      '<input type="range" aria-label="Seek" value="0" min="0" step="1"><output></output><select aria-label="Speed"><option>0.25</option><option>0.5</option><option selected>1</option><option>1.5</option><option>2</option></select>';
    const seek = el<HTMLInputElement>(".playback input"),
      speed = el<HTMLSelectElement>(".playback select"),
      label = el("output"),
      play = el("[data-do=play]");
    let playing = false;
    const set = (run: boolean) => {
      playing = run;
      play.textContent = run ? "Pause" : "Play";
      play.setAttribute("aria-label", play.textContent);
    };
    if (page.kind === "video") {
      const v = document.createElement("video");
      v.playsInline = true;
      v.preload = "auto";
      v.poster = page.thumb!;
      v.src = page.url;
      media.append(v);
      v.onloadedmetadata = () => {
        size(v.videoWidth, v.videoHeight);
        seek.max = String(Math.round(v.duration * 24) - 1);
      };
      v.ontimeupdate = () => {
        seek.value = String(Math.floor(v.currentTime * 24));
        label.textContent = v.currentTime.toFixed(1) + " s";
      };
      v.onended = v.onpause = () => set(false);
      v.onplay = () => set(true);
      v.onerror = failed;
      speed.onchange = () => {
        v.playbackRate = +speed.value;
      };
      seek.oninput = () => {
        v.currentTime = +seek.value / 24;
      };
      pb.insertAdjacentHTML(
        "beforeend",
        '<input type="range" aria-label="Video volume" min="0" max="1" step=".05" value="1">',
      );
      const vol = el<HTMLInputElement>('[aria-label="Video volume"]');
      vol.oninput = () => {
        v.volume = +vol.value;
      };
      pb.onclick = (e) => {
        const a = (e.target as HTMLElement).dataset.do;
        if (a === "play") v.paused ? void v.play() : v.pause();
        if (a === "back" || a === "forward") {
          v.pause();
          v.currentTime = clamp(
            (Math.floor(v.currentTime * 24 + 0.01) + (a === "back" ? -1 : 1)) /
              24,
            0,
            v.duration - 1 / 24,
          );
        }
        if (a === "restart") {
          v.currentTime = 0;
          void v.play();
        }
      };
      dispose = () => {
        v.pause();
        v.onerror = null;
        v.removeAttribute("src");
        v.load();
        pb.onclick = null;
      };
      return;
    }
    const Decoder = (window as any).ImageDecoder;
    if (!Decoder) {
      pb.replaceChildren();
      return still();
    }
    try {
      const data = await (await fetch(page.url)).arrayBuffer();
      if (token !== serial) return;
      const dec = new Decoder({ data, type: "image/gif" });
      const canvas = document.createElement("canvas"),
        g = canvas.getContext("2d")!;
      media.append(canvas);
      let timer = 0,
        last = 0,
        request = 0;
      dispose = () => {
        clearTimeout(timer);
        dec.close();
        pb.onclick = null;
      };
      await dec.tracks.ready;
      const n = dec.tracks.selectedTrack.frameCount;
      seek.max = String(n - 1);
      async function frame(k: number) {
        clearTimeout(timer);
        const num = ++request;
        last = (k + n) % n;
        try {
          const { image } = await dec.decode({ frameIndex: last });
          if (num === request && token === serial) {
            if (canvas.width !== image.displayWidth) {
              canvas.width = image.displayWidth;
              canvas.height = image.displayHeight;
              size(canvas.width, canvas.height);
            }
            g.drawImage(image, 0, 0);
            seek.value = String(last);
            label.textContent = last + 1 + " / " + n;
            if (playing)
              timer = window.setTimeout(
                () => frame(last + 1),
                Math.max(16, image.duration / 1000) / +speed.value,
              );
          }
          image.close();
        } catch {
          if (token === serial && num === request) failed();
        }
      }
      pb.onclick = (e) => {
        const a = (e.target as HTMLElement).dataset.do;
        if (!a) return;
        set(a === "restart" || (a === "play" && !playing));
        void frame(
          a === "restart"
            ? 0
            : last + (a === "forward" ? 1 : a === "back" ? -1 : 0),
        );
      };
      seek.oninput = () => {
        set(false);
        void frame(+seek.value);
      };
      void frame(0);
    } catch {
      if (token === serial) {
        pb.replaceChildren();
        still();
      }
    }
  }
  function action(a: string) {
    if (a === "close") dlg.close();
    if (a === "prev" || a === "next")
      void select(current + (a === "next" ? 1 : -1));
    if (a.startsWith("go")) void select(+a.slice(2));
    if (a === "fit") reset();
    if (a === "actual") zoom(1);
    if (a === "plus" || a === "less")
      zoom(z * (a === "plus" ? 1.35 : 1 / 1.35));
    if (a === "quiet" || a === "exit") dlg.classList.toggle("quiet");
    if (a === "full")
      void (
        document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen()
      ).catch(() => {});
    if (a === "laser" || a === "pen") {
      tool = tool === a ? "" : a;
      for (const name of ["pen", "laser"])
        el("[data-do=" + name + "]").setAttribute(
          "aria-pressed",
          String(name === tool),
        );
      laser.hidden = true;
    }
    if (a === "undo" || a === "clear") {
      if (a === "undo") marks[current].pop();
      else marks[current] = [];
      draw();
    }
  }
  dlg.onclick = (e) =>
    action((e.target as HTMLElement).closest("button")?.dataset.do || "");
  dlg.onkeydown = (e) => {
    if ((e.target as HTMLElement).matches("input,select")) return;
    const a: Record<string, string> = {
      ArrowLeft: "prev",
      ArrowRight: "next",
      "+": "plus",
      "=": "plus",
      "-": "less",
      "0": "fit",
      p: "pen",
      l: "laser",
      f: "quiet",
      z: "undo",
    };
    if (a[e.key]) {
      e.preventDefault();
      action(a[e.key]);
    }
  };
  const relative = (x: number, y: number) => {
    const r = port.getBoundingClientRect();
    return [x - r.left - r.width / 2, y - r.top - r.height / 2];
  };
  port.onwheel = (e) => {
    e.preventDefault();
    const [a, b] = relative(e.clientX, e.clientY);
    zoom(z * Math.exp(-e.deltaY * 0.0016), a, b);
  };
  port.ondblclick = (e) => {
    if (!tool) {
      const [a, b] = relative(e.clientX, e.clientY);
      zoom(z > fit ? fit : z * 2, a, b);
    }
  };
  function local(e: PointerEvent) {
    const r = plane.getBoundingClientRect();
    return [(e.clientX - r.left) / z, (e.clientY - r.top) / z];
  }
  function separation() {
    const [a, b] = Array.from(points.values());
    return Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1]));
  }
  let start: number[] | undefined;
  port.onpointerdown = (e) => {
    start =
      !points.size && !tool && z <= fit * 1.02
        ? [e.clientX, e.clientY]
        : undefined;
    port.setPointerCapture(e.pointerId);
    points.set(e.pointerId, [e.clientX, e.clientY]);
    if (points.size === 2) gesture = z / separation();
    else if (tool === "pen") marks[current].push([local(e)]);
  };
  port.onpointermove = (e) => {
    const old = points.get(e.pointerId),
      [u, v] = local(e);
    if (tool === "laser") {
      laser.hidden = false;
      laser.style.left = u + "px";
      laser.style.top = v + "px";
    }
    if (!old) return;
    points.set(e.pointerId, [e.clientX, e.clientY]);
    if (points.size >= 2) zoom(gesture * separation());
    else if (tool === "pen") {
      marks[current].at(-1)?.push([u, v]);
      draw();
    } else if (!tool) {
      x += e.clientX - old[0];
      y += e.clientY - old[1];
      place();
    }
  };
  port.onpointerleave = () => {
    laser.hidden = true;
  };
  port.onlostpointercapture =
    port.onpointerup =
    port.onpointercancel =
      (e) => {
        if (e.type === "pointerup" && start && points.size === 1) {
          const dx = e.clientX - start[0],
            dy = e.clientY - start[1];
          if (Math.abs(dx) > 55 && Math.abs(dx) > 1.8 * Math.abs(dy))
            action(dx > 0 ? "prev" : "next");
        }
        start = undefined;
        points.delete(e.pointerId);
      };
  const ro = new ResizeObserver(reset);
  ro.observe(port);
  const hadFull = !!document.fullscreenElement;
  dlg.onclose = () => {
    remove();
    ro.disconnect();
    dlg.remove();
    if (!hadFull && document.fullscreenElement) void document.exitFullscreen();
    done();
  };
  void select(0);
}
