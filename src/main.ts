import "./style.css";
import "./atelier.css";
import { reading } from "./references.ts";
import { monitor, adaptive, tiers } from "./performance.ts";
import { advanceDay, scrubDay } from "./atmosphereControls.ts";
import { dropTools } from "./lessons.ts";
import { sound, tick } from "./sound.ts";
import { slides, showing } from "./viewer.ts";
import { Presentation, VolumeX, Volume2 } from "lucide";
import { guide } from "./guide.ts";
import {
  BookOpen,
  SlidersHorizontal,
  Maximize,
  ChevronDown,
  Eye,
  Waypoints,
  Columns2,
  RotateCcw,
  Pause,
  Play,
  Rotate3d,
  ArrowRight,
  MoveHorizontal,
  X,
  FastForward,
  Scan,
  createElement,
} from "lucide";
import { lessons, initial, type Control } from "./lessons.ts";
import {
  benchAngle,
  clamp,
  type Params,
  index,
  bow,
  solveBench,
  samples,
  tint,
} from "./light.ts";
import { Pad, pictures, prism, plum, teal } from "./draw.ts";
import { onLoss, resetGPU } from "./studio.ts";
import { scene } from "./scenes.ts";
const $ = <T extends HTMLElement = HTMLElement>(q: string) =>
  document.querySelector<T>(q)!;
const icon = (i: typeof X) => createElement(i).outerHTML;
const btn = (act: string, text: string, i?: typeof X) =>
  '<button data-act="' +
  act +
  '" aria-label="' +
  text +
  '" title="' +
  text +
  '">' +
  (i ? icon(i) : "") +
  "<span>" +
  text +
  "</span></button>";
const cv = $<HTMLCanvasElement>("canvas"),
  c = cv.getContext("2d")!,
  dialog = $<HTMLDialogElement>("dialog"),
  area = $("#area"),
  handle = $("#handle"),
  article = $("article");
const settings = {
  reduced: matchMedia("(prefers-reduced-motion:reduce)").matches,
  labels: true,
  large: false,
  cinematic: true,
  muted: true,
  music: 16,
  ambience: 35,
  effects: 30,
  freeze: false,
  opacity: 75,
  quality: 0,
};
try {
  Object.assign(settings, JSON.parse(localStorage.getItem("lumina.1") || "{}"));
} catch {}
// A reloaded page always needs a new user gesture to enable sound.
settings.muted = true;
const save = () => {
  try {
    localStorage.setItem("lumina.1", JSON.stringify(settings));
  } catch {}
};
type Session = {
  s: Params;
  view: number;
  paused: boolean;
  fixed: number;
  variable: number;
};
const states: Record<string, Session> = {};
let id = "",
  session: Session,
  s: Params,
  question = lessons.B2,
  controls: Control[],
  frame: Pad,
  folded = true;
let travel = 0,
  lastZoom = 1,
  lastAt = 0;
let request = 0,
  prev = 0,
  intro = 0,
  align = 0,
  from: Params = {},
  lastMessage = 0,
  version = 0;

let turn: { at: number; start: number; delta: number } | undefined;
let drag:
  | {
      id: number;
      x: number;
      y: number;
      start: number;
      key: string;
      owner: HTMLElement;
      moved: boolean;
    }
  | undefined;
const views = ["Experience", "Trace", "Compare"],
  isBench = () => /^B[123]$/.test(id),
  isDrop = () => /^B[45]$/.test(id),
  isStar = () => /^C[56]$/.test(id);
$("#flower").innerHTML = Array.from(
  { length: 5 },
  (_, j) =>
    '<path transform="rotate(' +
    j * 72 +
    ')" d="M0 0Q-12 -12 -2 -18L0 -15L2 -18Q12 -12 0 0" fill="' +
    ["#ac5778", "#d793a5", "#80435d", "#d891a2", "#a35778"][j] +
    '"/>',
).join("");
for (const [act, i] of Object.entries({
  notes: BookOpen,
  settings: SlidersHorizontal,
  full: Maximize,
  close: X,
}))
  $("[data-act=" + act + "]").innerHTML = icon(i);
$("#views").innerHTML = views
  .map((v, j) => btn("view" + j, v, [Eye, Waypoints, Columns2][j]))
  .join("");
$("header .tools").insertAdjacentHTML(
  "afterbegin",
  btn("slides", "Visual atlas", Presentation) +
    '<button data-act="fps" aria-pressed="false">FPS</button>' +
    btn("sound", "Sound", VolumeX),
);
$("#views").after($("#heading"));
$("#stage").insertAdjacentHTML(
  "beforeend",
  '<output id="meters" hidden></output>',
);
function mixer(gesture = false) {
  const b = $("[data-act=sound]");
  b.innerHTML = icon(settings.muted ? VolumeX : Volume2);
  b.title = settings.muted ? "Sound · muted" : "Sound · on";
  b.setAttribute("aria-label", b.title);
  sound(id, settings, gesture, !!s.vacuum || (id === "C7" && s.air === 0));
}
function transition() {
  if (!settings.reduced && !settings.freeze) {
    cv.getAnimations().forEach((a) => a.cancel());
    cv.animate(
      [
        { opacity: 0.58, transform: "scale(1.018)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: 370, easing: "cubic-bezier(.22,.61,.36,1)" },
    );
  }
}
const load = (name: string, retry = false) => {
  if (pictures.has(name) && !retry) return;
  const im = new Image();
  pictures.set(name, im);
  im.onload = () => {
    void im.decode().then(dirty, dirty);
    dirty();
  };
  im.onerror = () => dirty();
  im.src = "./" + name + ".webp";
};
function assets() {
  for (let name of isBench()
    ? ["optics"]
    : isDrop()
      ? ["shower", "aerial"]
      : isStar()
        ? ["summit", "belts"]
        : id === "C3"
          ? ["road", "desert"]
          : id === "C4"
            ? ["strait", "vessel"]
            : id.startsWith("C")
              ? ["sea", "dawn", "evening", "gyre"]
              : ["forest", "library", "motor", "table"])
    load(name);
}
const fresh = (): Session => ({
  s: initial(id),
  view: 0,
  paused: settings.reduced || settings.freeze || /^C[127]$/.test(id),
  fixed: 0,
  variable: 0,
});
function route() {
  area.querySelector(".departure")?.remove();
  if (showing()) $<HTMLDialogElement>("#viewer").close();
  if (dialog.open) dialog.close();
  // Discard controls belonging to the previous experiment before syncing the new one.
  article.replaceChildren();
  stopDrag();
  travel = intro = align = lastAt = 0;
  prev = 0;
  turn = undefined;
  const hash = location.hash.slice(1).toUpperCase();
  id = Object.hasOwn(lessons, hash) ? hash : "B2";
  question = lessons[id];
  session = states[id] ??= fresh();
  s = session.s;
  document.title = id + " · " + question.title + " | Lumina Atelier";
  if (session.view === 1 && isDrop() && !settings.reduced && !settings.freeze)
    travel = performance.now();
  assets();
  mixer();
  transition();
  layout();
}
function panel() {
  controls = [...question.controls];
  if (isDrop() && !s.airborne)
    controls = controls.map((f) =>
      f[0] === "aim" ? ["aim", f[1], -90, 90, 1, "°"] : f,
    );
  if (isDrop() && session.view === 1)
    controls = [
      ["impact", "Impact b / R", 0.01, 0.998, 0.001, ""],
      question.controls[3],
      dropTools[0],
      dropTools[1],
      question.controls[0],
      ...question.controls.slice(1, 3),
      question.controls[5],
    ];
  if (id === "B5" && session.view === 1)
    controls.push(["order", "Reflections", 1, 2, 1, ""]);
  if (id === "B5" && session.view === 1)
    controls.push([
      "paired",
      "Both drops at caustic",
      0,
      1,
      1,
      "",
      ["Off", "On"],
    ]);
  if (isDrop() && session.view === 1 && s.paired)
    controls = controls.filter((f) => !["impact", "order"].includes(f[0]));
  if (session.view === 2) {
    const v = controls[session.variable] || controls[0];
    controls = [v];
  }
}
const value = (f: Control, v: number) =>
  f[6]?.[v] ?? Number(v.toFixed(3)) + f[5];
const keyValue = (v: number) => Number(v.toFixed(3));
function field([key, name, min, max, step, unit, opts]: Control) {
  const attrs =
    ' data-key="' +
    key +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    keyValue(s[key]) +
    '" aria-label="' +
    name +
    '"';
  return (
    '<div class="field"><div class="row"><label for="f-' +
    key +
    '">' +
    name +
    "</label>" +
    (opts
      ? ""
      : '<span class="val"><input type="number" ' +
        attrs +
        ">" +
        unit +
        "</span>") +
    "</div>" +
    (opts
      ? '<select id="f-' +
        key +
        '" ' +
        attrs +
        ">" +
        opts
          .map(
            (o, i) =>
              '<option value="' +
              i +
              '" ' +
              (s[key] === i ? "selected" : "") +
              ">" +
              o +
              "</option>",
          )
          .join("") +
        "</select>"
      : '<input id="f-' +
        key +
        '" type="range" class="' +
        key +
        '" ' +
        attrs +
        ">") +
    "</div>"
  );
}
function sync() {
  document.querySelectorAll<HTMLInputElement>("[data-key]").forEach((el) => {
    const v = s[el.dataset.key!];
    if (el !== document.activeElement || el.type !== "number")
      el.value = String(keyValue(v));
    el.style.setProperty(
      "--percent",
      ((v - Number(el.min)) / (Number(el.max) - Number(el.min))) * 100 + "%",
    );
  });
}
function layout() {
  panel();
  cv.classList.toggle("impact", isDrop() && session.view === 1);
  document.body.classList.toggle("still", settings.reduced || settings.freeze);
  document.body.classList.toggle("large", settings.large);
  $("#choose").innerHTML =
    "<b>" + id + "</b>" + question.title + icon(ChevronDown);
  $("#heading small").textContent =
    id === "B2" && !session.view
      ? "Lumina Atelier"
      : question.room + "  ·  " + question.level;
  $("h1").textContent = question.question;
  $("#stage").className = session.view || !isBench() ? "outside" : "";
  views.forEach((_, i) =>
    $("[data-act=view" + i + "]").setAttribute(
      "aria-pressed",
      String(session.view === i),
    ),
  );
  $("#controls").innerHTML = controls.slice(0, 3).map(field).join("");
  $("#controls").classList.toggle("folded", folded);
  $("#transport").innerHTML =
    btn(
      "pause",
      session.paused || settings.freeze
        ? /^C[12]$/.test(id)
          ? "Play " + s.rate + "×"
          : "Play"
        : "Pause",
      session.paused || settings.freeze ? Play : Pause,
    ) +
    (session.view === 1 ? btn("step", "Step", FastForward) : "") +
    btn("reset", "Reset view", Scan) +
    btn("restart", "Restart", RotateCcw);
  const a =
    session.view === 2
      ? btn("variable", "Compare variable")
      : id === "B3"
        ? btn("align", "Align prisms")
        : isDrop()
          ? btn("drop", session.view === 1 ? "Back to coast" : "Inspect drop")
          : id === "B6"
            ? btn("clear", "Clear both")
            : /^C[12]$/.test(id)
              ? btn("contact", "Rim contact")
              : isStar()
                ? btn("replay", "Replay seed")
                : id === "C4"
                  ? btn("invert", "Inversion")
                  : id === "C3"
                    ? btn("straight", "No heat")
                    : id === "C7"
                      ? btn("dusk", "At dusk")
                      : id === "B2"
                        ? btn("follow", "Follow colour")
                        : btn("normal", "Normal incidence");
  const alt =
    session.view === 2
      ? ""
      : isBench()
        ? btn("orient", "Prism orientation")
        : isDrop()
          ? btn("rainOptions", session.view ? "Drop settings" : "Sky settings")
          : id === "B6"
            ? btn(
                "forest",
                ["Forest", "Dusty room", "Headlamps", "Chamber"][s.setting],
              )
            : /^C[12]$/.test(id)
              ? btn("flip", id === "C1" ? "Sunset" : "Sunrise")
              : id === "C3"
                ? btn("terrain", s.terrain ? "Highway" : "Desert")
                : id === "C4"
                  ? btn("ghost", "Reference")
                  : id === "C7"
                    ? btn("red", "Red sky")
                    : btn("vacuum", s.vacuum ? "Restore air" : "Air off");
  $("#actions").innerHTML =
    a +
    alt +
    (!session.view && isStar()
      ? btn("scope", s.scope ? "Naked eye" : "Telescope")
      : !session.view && id === "C4"
        ? btn("lens", s.lens > 1 ? "Unaided" : "Binoculars")
        : "") +
    (id === "B6" && !s.setting && !session.view
      ? btn("camera", "Camera")
      : "") +
    btn("why", "Why?");
  if (/^C[12]$/.test(id) && !session.view)
    $("#transport").insertAdjacentHTML(
      "afterbegin",
      btn("previous", "−1 s") + btn("next", "+1 s"),
    );
  if (session.view === 1)
    $("#actions").insertAdjacentHTML(
      "afterbegin",
      btn("study", "Trace style", SlidersHorizontal),
    );
  $("#dial").hidden = !isBench() || session.view === 2;
  $("#overlay").hidden = !!session.view || !isBench();
  $("#overlay").setAttribute("aria-pressed", String(!!s.overlay));
  $("[data-act=more]").textContent =
    innerWidth <= 760 && folded ? "All controls" : "More controls";
  $("[data-act=link]").innerHTML =
    (isBench()
      ? "Explore the sky"
      : id === "C7"
        ? "Compare Tyndall"
        : id === "B6"
          ? "Compare sky"
          : isDrop()
            ? "Prism bench"
            : "Next experiment") + icon(ArrowRight);
  sync();
  dirty();
}
function dirty() {
  if (!request && !document.hidden && !showing())
    request = requestAnimationFrame(render);
}
onLoss(dirty);
function draw(
  params: Params,
  x: number,
  y: number,
  w: number,
  h: number,
  trace: boolean,
) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  if (trace && params.study === 3) {
    const z = params.zoomInspect || 1.48;
    c.translate(w * 0.5, h * 0.5);
    c.scale(z, z);
    c.translate(-w * (params.panX || 0.5), -h * (params.panY || 0.5));
  }
  const p = new Pad(
    c,
    w,
    h,
    params,
    id,
    trace,
    settings.labels && !(trace && params.study === 4),
  );
  if (isBench()) prism(p);
  else scene(p);
  c.restore();
  return p;
}
function render(now: number) {
  request = 0;
  const dt = prev ? Math.max(0, Math.min(0.125, (now - prev) / 1000)) : 0;
  prev = now;
  const awake = !showing() && !dialog.open && !settings.freeze;
  const playing = awake && !session.paused;
  if (playing && (!settings.reduced || isStar() || /^C[127]$/.test(id))) {
    if (
      !settings.reduced &&
      (session.view === 1 || id.startsWith("C") || id === "B6" || isDrop())
    ) {
      s.motion += Math.min(0.05, dt);
      dirty();
    }
    if (id === "C7") {
      advanceDay(s, dt);
      sync();
      dirty();
    }
  }
  s.quality = settings.quality || adaptive;
  s.opacity = settings.opacity;
  if (
    awake &&
    !settings.reduced &&
    session.paused &&
    /^C[127]$/.test(id) &&
    !s.stilled
  ) {
    s.motion += Math.min(0.05, dt);
    dirty();
  }
  if (isStar() && playing) {
    s.time += dt * (s.speed || 1);
    dirty();
  }
  if (/^C[12]$/.test(id) && playing) {
    const event = airModel.solar(s, id === "C2"),
      stop =
        (id === "C2" ? 1 : -1) *
        ((s.refraction ? event.air : event.clear) - event.base);
    const next = s.clock + dt * (s.rate || 4);
    if ((s.clock < stop && next >= stop) || next >= 2700) {
      s.clock = next >= 2700 ? 2700 : stop;
      session.paused = true;
      layout();
    } else {
      s.clock = next;
      sync();
      dirty();
    }
  }
  if (align) {
    const u = clamp((now - align) / 650),
      a = u * u * (3 - 2 * u);
    s.twist = from.twist * (1 - a);
    s.gap = 1 + (from.gap - 1) * (1 - a);
    if (u === 1) align = 0;
    else dirty();
    sync();
  }
  const w = area.clientWidth,
    h = area.clientHeight,
    dpr = Math.min(devicePixelRatio, [1.75, 1, 2, 1.25, 1.7][s.quality]);
  if (!w || !h) return;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  let zoom = s.zoom * (s.macro && session.view !== 2 ? 2.13 : 1);
  if (travel) {
    const u = clamp((now - travel) / 620);
    zoom = 0.23 + 0.77 * u * u * (3 - 2 * u);
    if (u < 1) dirty();
    else travel = 0;
  }
  if (intro) {
    const u = clamp((now - intro) / 1900);
    zoom = 1 + 1.6 * (1 - u) ** 4;
    if (u === 1) intro = 0;
    else dirty();
  }
  $("#skip").hidden = !intro;
  $("[data-act=pause]").hidden = !session.view && isBench() && !intro && !align;
  if (session.view === 1 && s.study === 2) {
    const stack = w < 700,
      W = stack ? w : w / 2,
      H = stack ? h / 2 : h;
    const a = draw({ ...s, compare: 1 }, 0, 0, W, H, false);
    const x = stack ? 0 : W,
      y = stack ? H : 0;
    frame = draw({ ...s, study: 0 }, x, y, W, H, true);
    frame.hot = frame.hot.map(([u, v]) => [u + x, v + y]);
    frame.gpu &&= a.gpu;
    frame.missing ||= a.missing;
    c.fillStyle = "#fff";
    c.fillRect(x - 1, y - 1, stack ? w : 2, stack ? 2 : h);
  } else if (session.view === 2) {
    const f = controls[0],
      stack = w < 610,
      W = stack ? w : w / 2,
      H = stack ? h / 2 : h;
    const a = draw(
      { ...s, compare: 1, [f[0]]: session.fixed },
      0,
      0,
      W,
      H,
      false,
    );
    frame = draw(
      { ...s, compare: 1 },
      stack ? 0 : W,
      stack ? H : 0,
      W,
      H,
      false,
    );
    const compareX = isStar() ? 0 : W * 0.16;
    a.tag(
      "A · " + value(f, session.fixed),
      [compareX, 22],
      teal,
      undefined,
      true,
    );
    c.save();
    c.translate(stack ? 0 : W, stack ? H : 0);
    frame.tag(
      "B · " + value(f, s[f[0]]),
      [compareX, 22],
      plum,
      undefined,
      true,
    );
    c.restore();
    c.fillStyle = "#fffefc";
    c.fillRect(
      stack ? 0 : W - 1,
      stack ? H - 1 : 0,
      stack ? w : 2,
      stack ? 2 : h,
    );
    frame.detail = "A · " + a.desc;
  } else {
    const shutter =
      intro && lastAt && settings.cinematic && !settings.reduced && now > lastAt
        ? clamp(
            ((zoom - lastZoom) * 4.2) / (now - lastAt) / zoom,
            -0.035,
            0.035,
          )
        : 0;
    lastAt = now;
    lastZoom = zoom;
    let state = s;
    if (turn) {
      const u = clamp((now - turn.at) / 540);
      if (u === 1) turn = undefined;
      else {
        state = {
          ...s,
          orientation: 3,
          rotation: turn.start + turn.delta * u * u * (3 - 2 * u),
        };
        dirty();
      }
    }
    frame = draw(
      {
        ...state,
        zoom,
        shutter,
        active: +!!(drag || turn || intro || travel || align),
      },
      0,
      0,
      w,
      h,
      session.view === 1,
    );
  }
  handle.hidden =
    !frame.action || session.view !== 0 || !settings.labels || !!s.macro;
  if (!handle.hidden) {
    if (handle.textContent !== frame.action)
      handle.innerHTML =
        icon(isBench() ? Rotate3d : MoveHorizontal) + frame.action;
    handle.style.left =
      clamp(
        w < 600 ? w * 0.43 : frame.target[0],
        handle.offsetWidth / 2 + 5,
        w - handle.offsetWidth / 2 - 5,
      ) + "px";
    handle.style.top =
      clamp(
        w < 600 && h > 300
          ? Math.min(h - 87, frame.target[1] + 22)
          : frame.target[1] + 29,
        40,
        h - 34,
      ) + "px";
  }
  if ($("#result").textContent !== frame.desc)
    $("#result").textContent = frame.desc;
  if ($("#detail").textContent !== frame.detail)
    $("#detail").textContent = frame.detail;
  $("#retry").hidden = !frame.missing;
  $("#fallback").hidden = frame.gpu;
  if (isBench())
    for (const b of document.querySelectorAll<HTMLElement>("[data-position]"))
      b.setAttribute(
        "aria-pressed",
        String(s.orientation === Number(b.dataset.position)),
      );
  if (isBench()) $("#dial output").textContent = benchAngle(s).toFixed(1) + "°";
  cv.setAttribute("aria-description", frame.desc + " " + frame.detail);
  cv.dataset.version = String(++version);
  monitor(
    now,
    cv,
    settings.quality,
    frame.gpu &&
      (isBench()
        ? session.view !== 1 || s.study === 1
        : id === "B6"
          ? !s.setting && !session.view
          : isDrop()
            ? !s.airborne || !!session.view
            : isStar()
              ? !!s.scope && !session.view
              : id === "C3"
                ? !!s.heat
                : true),
    dt === 0,
  );
}
function settle() {
  clearTimeout(lastMessage);
  lastMessage = window.setTimeout(
    () => ($("#announce").textContent = frame.desc + " " + frame.detail),
    380,
  );
}
function update(key: string, x: number) {
  const f = controls.find((f) => f[0] === key);
  if (!f || !Number.isFinite(x)) return;
  const v = +clamp(
    f[2] + Math.round((x - f[2]) / f[4]) * f[4],
    f[2],
    f[3],
  ).toFixed(5);
  if (key === "orientation" && s.orientation === v) return;
  turn = undefined;
  if (key === "orientation" && !settings.reduced && !settings.freeze) {
    const start = benchAngle(s),
      end = benchAngle({ ...s, orientation: v });
    turn = {
      at: performance.now(),
      start,
      delta: ((end - start + 540) % 360) - 180,
    };
  }
  if (key === "setting" && v) {
    s.medium = 5;
    s.particle = 1;
    s.remove = 0;
  }
  if (key === "camera") transition();
  if (key === "terrain" || key === "airborne" || key === "setting")
    transition();
  if (key === "macro") transition();
  if (key === "rotation") s.orientation = 3;
  if (key === "inc" && session.view !== 2 && s.orientation === 3)
    s.orientation = 0;
  if (key === "family" && v) {
    s.order = v;
    s.impact = bow(index(s.wave, 2), v).impact;
  }
  if (key === "order" && s.family) s.family = v;
  if (key === "airborne") {
    if (!v) s.aim = clamp(s.aim, -90, 90);
    const aim = article.querySelectorAll<HTMLInputElement>("[data-key=aim]");
    aim.forEach((el) => {
      el.min = v ? "-180" : "-90";
      el.max = v ? "180" : "90";
    });
  }
  if (key === "medium") s.particle = +(v === 2 || v >= 4);
  if (key === "sun" && id === "C7" && !session.paused) {
    session.paused = true;
    layout();
  }
  s[key] = v;
  if (key === "orientation" && v !== 3) s.rotation = benchAngle(s);
  if (key === "air" || key === "vacuum") mixer();
  if (key === "paired" || key === "airborne") layout();
  if (key === "wave" && isDrop()) s.impact = bow(index(v, 2), s.order).impact;
  if (key === "rate") layout();
  if (key === "clock" && !session.paused) {
    session.paused = true;
    const el = $("[data-act=pause]");
    el.innerHTML = icon(Play) + "<span>Play 4×</span>";
    el.setAttribute("aria-label", "Play 4×");
  }
  if (key === "order") {
    s.impact = bow(index(s.wave, 2), v).impact;
    s.step = 0;
  }
  travel = intro = align = 0;
  sync();
  dirty();
  settle();
}
document.addEventListener("input", (e) => {
  const el = e.target as HTMLInputElement;
  const k = el.dataset.mix as
    "music" | "ambience" | "opacity" | "quality" | "effects";
  if (k) {
    settings[k] = +el.value;
    if (el.nextElementSibling)
      el.nextElementSibling.textContent = el.value + "%";
    save();
    if (k === "ambience" || k === "music") mixer(true);
    dirty();
    return;
  }
  if (el.dataset.key && el.value !== "" && el.type !== "number")
    update(el.dataset.key, +el.value);
});
document.addEventListener("change", (e) => {
  const el = e.target as HTMLInputElement;
  if (el.dataset.key) {
    update(el.dataset.key, +el.value);
    el.value = String(keyValue(s[el.dataset.key]));
  }
});
function stopDrag() {
  const d = drag;
  drag = undefined;
  if (d) dirty();
  if (d && d.owner.hasPointerCapture(d.id)) d.owner.releasePointerCapture(d.id);
}
const touches = new Map<number, number[]>();
const separation = () => {
  const [a, b] = Array.from(touches.values());
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
};
cv.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "touch") return;
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size === 2) {
    stopDrag();
    for (const k of touches.keys()) cv.setPointerCapture(k);
  }
});
cv.addEventListener("pointermove", (e) => {
  if (!touches.has(e.pointerId)) return;
  const d = touches.size === 2 ? separation() : 0;
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (d > 2) {
    const z = separation() / d;
    if (session.view === 1 && s.study === 3)
      s.zoomInspect = clamp((s.zoomInspect || 1.48) * z, 1, 4);
    else if (isBench() || (isDrop() && session.view === 1))
      s.zoom = clamp(s.zoom * z, 0.68, 2.6);
    else if (id === "C4") s.lens = clamp(s.lens * z, 1, 3);
    else if (isStar()) s.scope = +(z > 1);
    dirty();
  }
});
for (const kind of ["pointerup", "pointercancel"])
  cv.addEventListener(kind, (e) =>
    touches.delete((e as PointerEvent).pointerId),
  );
for (let el of [cv, handle]) {
  el.onpointerdown = (e) => {
    if (drag || !e.isPrimary || touches.size > 1) return;
    intro = travel = align = 0;
    turn = undefined;
    dirty();
    if (
      isBench() &&
      el === handle &&
      s.orientation &&
      id !== "B3" &&
      session.view !== 2
    ) {
      if (s.orientation !== 3) s.rotation = s.orientation === 1 ? 0 : 180;
      s.orientation = 3;
    }
    const key =
      isBench() && el === cv && session.view === 0 && e.pointerType === "touch"
        ? "orbit"
        : isBench() && s.orientation === 3 && id !== "B3" && session.view !== 2
          ? "rotation"
          : controls[0][0];
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      key,
      start: s[key],
      owner: el,
      moved: false,
    };
    el.setPointerCapture(e.pointerId);
  };
  el.onpointermove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (session.view === 1 && s.study === 3) {
      s.panX = clamp(
        (s.panX || 0.5) -
          (e.clientX - drag.x) / area.clientWidth / (s.zoomInspect || 1.48),
        0.26,
        0.74,
      );
      s.panY = clamp(
        (s.panY || 0.5) -
          (e.clientY - drag.y) / area.clientHeight / (s.zoomInspect || 1.48),
        0.26,
        0.74,
      );
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.moved = true;
      dirty();
      return;
    }
    let dx = e.clientX - drag.x;
    if (drag.key === "impact" && Math.abs(e.clientY - drag.y) > Math.abs(dx))
      dx = (e.clientY - drag.y) * (s.order === 1 ? -1 : 1);
    if (Math.abs(dx) < 3 && !drag.moved) return;
    drag.moved = true;
    if (id === "C7" && session.view === 0) {
      const box = cv.getBoundingClientRect();
      if (!session.paused) {
        session.paused = true;
        layout();
      }
      scrubDay(s, (e.clientX - box.left) / box.width);
      sync();
      dirty();
      settle();
      return;
    }
    const f = controls.find((f) => f[0] === drag!.key) || controls[0];
    update(
      drag.key,
      drag.start + (dx * (f[3] - f[2])) / Math.min(620, area.clientWidth * 0.8),
    );
  };
  el.onpointerup = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && el === handle) update(drag.key, drag.start + 2);
    if (!drag.moved && el === cv && session.view === 1 && /^C[34]$/.test(id)) {
      const rect = cv.getBoundingClientRect();
      let j = -1,
        d = 21;
      frame.hot.forEach(([x, y], i) => {
        const a = Math.hypot(e.clientX - rect.x - x, e.clientY - rect.y - y);
        if (a < d) {
          j = i;
          d = a;
        }
      });
      update(
        "look",
        j >= 0
          ? frame.choices[j]
          : ((id === "C4" ? 0.584 : 0.5) - (e.clientY - rect.y) / rect.height) *
              (id === "C4" ? 13 : 54),
      );
    }
    if (!drag.moved && el === cv && session.view === 0) {
      const rect = cv.getBoundingClientRect(),
        x = e.clientX - rect.x,
        y = e.clientY - rect.y;
      let d = 26,
        j = -1;
      frame.hot.forEach(([u, v], i) => {
        let l = Math.hypot(x - u, y - v);
        if (l < d) {
          d = l;
          j = i;
        }
      });
      if (j >= 0 && frame.choices[j]) {
        update("wave", frame.choices[j]);
        if (isDrop()) {
          s.step = 0;
          s.order = frame.families[j];
          s.impact = bow(index(s.wave, 2), s.order).impact;
          s.aim = frame.aims[j];
          s.focusX = x / rect.width;
          s.focusY = y / rect.height;
        }
        view(1);
      } else if (isDrop() || (isBench() && j >= 0)) {
        return stopDrag();
      } else if (isStar() || isBench()) view(1);
      else if (/^C[34]$/.test(id)) {
        update(
          "look",
          id === "C4"
            ? ((0.584 - y / rect.height) * 13) / (s.lens || 1)
            : (0.5 - y / rect.height) * 54,
        );
        view(1);
      } else if (id === "C7") {
        scrubDay(s, x / rect.width);
        session.paused = true;
        layout();
        settle();
      } else {
        const f = controls[0];
        update(f[0], f[2] + (x / rect.width) * (f[3] - f[2]));
      }
    }
    stopDrag();
  };
  el.onlostpointercapture = el.onpointercancel = stopDrag;
  el.onkeydown = (e) => {
    if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
      e.preventDefault();
      let f = controls[0];
      update(f[0], s[f[0]] + (e.key === "ArrowRight" ? 1 : -1) * f[4]);
    }
  };
}
window.onblur = stopDrag;
new ResizeObserver(() => {
  stopDrag();
  lastAt = 0;
  dirty();
}).observe(area);
document.addEventListener("visibilitychange", () => {
  prev = 0;
  mixer();
  if (document.hidden) {
    cancelAnimationFrame(request);
    request = 0;
  } else dirty();
});
function view(i: number) {
  if (
    i !== session.view &&
    !settings.reduced &&
    !settings.freeze &&
    cv.width > 1
  ) {
    const old = document.createElement("canvas");
    old.className = "departure";
    old.width = cv.width;
    old.height = cv.height;
    old.style.cssText =
      "position:absolute;inset:0;pointer-events:none;z-index:1";
    old.setAttribute("aria-hidden", "true");
    old.getContext("2d")?.drawImage(cv, 0, 0);
    if (isDrop() && i === 1)
      old.style.transformOrigin =
        (s.focusX || 0.5) * 100 + "% " + (s.focusY || 0.35) * 100 + "%";
    area.querySelector(".departure")?.remove();
    area.append(old);
    const anim = old.animate(
      [
        { opacity: 1, transform: "scale(1)" },
        {
          opacity: 0,
          transform:
            i === 1 ? (isDrop() ? "scale(2.3)" : "scale(1.09)") : "scale(.96)",
        },
      ],
      { duration: isDrop() ? 480 : 295, easing: "cubic-bezier(.3,.04,.24,1)" },
    );
    anim.onfinish = () => old.remove();
  }
  transition();
  if (i === 2 && session.view !== 2) {
    session.variable = /^C[12]$/.test(id) ? 1 : 0;
    const f = question.controls[session.variable];
    session.fixed = s[f[0]] === f[2] ? question.init[f[0]] || f[3] : f[2];
    if (id === "B4" || id === "B5") session.fixed = s.sun === 10 ? 32 : 10;
    if (isBench() && id !== "B3") session.fixed = s.inc === 50 ? 60 : 50;
  }
  if (i === 0 && isDrop() && !s.airborne) s.aim = clamp(s.aim, -90, 90);
  if (i === 1 && isDrop()) {
    s.order ||= id === "B5" ? 2 : 1;
    s.impact ||= bow(index(s.wave, 2), s.order).impact;
  }
  travel =
    i === 1 && isDrop() && !settings.reduced && !settings.freeze
      ? performance.now()
      : 0;
  session.view = i;
  layout();
}
function open(title: string, html: string) {
  dialog.classList.toggle(
    "tweak",
    html.includes("data-key=") || html.includes("data-mix="),
  );
  $("h2").textContent = title;
  article.innerHTML = html.replace(
    /(id|for)="f-([a-zA-Z0-9]+)"/g,
    (v, _a, k) =>
      document.getElementById("f-" + k)?.closest("#controls")
        ? v.replace("f-", "dialog-f-")
        : v,
  );
  sync();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function measures() {
  if (id !== "B3") return "";
  const r = solveBench(s, true),
    mid = r.patches[1];
  const chart = mid.weights
    .map(
      (v, i) =>
        '<rect x="' +
        i * 5 +
        '" y="' +
        (64 - v * 19) +
        '" width="5" height="' +
        v * 19 +
        '" fill="' +
        tint(400 + i * 5) +
        '"/>',
    )
    .join("");
  const xy = mid.xy.every(Number.isFinite)
    ? mid.xy.map((v) => v.toFixed(4)).join(", ")
    : "no signal";
  return (
    '<details open><summary>Central spectrum · 400–700 nm</summary><svg viewBox="0 0 305 68" role="img" aria-label="Received spectral power"><rect width="305" height="68" rx="3" fill="#242830"/>' +
    chart +
    '<path d="M0 11.75H305" stroke="white" stroke-dasharray="4,4"/></svg><p>Dashed line shows the clear beam. Centre xy (' +
    xy +
    "), reference (0.3333, 0.3333). Minimum band power at left, centre and right is " +
    r.patches.map((k) => ((k.min / 2.75) * 100).toFixed(0) + "%").join(" · ") +
    ". The centre needs over 43.6% per band and full beam coverage. Edges are sampled 1.8 mm from the centre.</p></details>"
  );
}
function notebook() {
  const pic = document.createElement("canvas");
  pic.width = 1960;
  pic.height = 980;
  pic.getContext("2d")!.scale(2, 2);
  const state = { ...s, step: 0, order: s.order || (id === "B5" ? 2 : 1) };
  if (isDrop())
    Object.assign(state, {
      impact: s.impact || bow(index(s.wave, 2), state.order).impact,
    });
  const p = new Pad(pic.getContext("2d")!, 980, 490, state, id, true, true);
  if (isBench()) prism(p);
  else scene(p);
  return (
    '<img alt="Labelled trace" src="' +
    pic.toDataURL() +
    '"><p>' +
    p.desc +
    " · " +
    p.detail +
    "</p>"
  );
}
function choose() {
  const groups: Record<string, string> = {
    B1: "The Spectrum Lab",
    B4: "Water and Light",
    C1: "The Atmospheric Observatory",
  };
  open(
    "Experiments",
    '<div class="rooms">' +
      Object.entries(lessons)
        .map(
          ([k, v]) =>
            (groups[k] ? "<h3>" + groups[k] + "</h3>" : "") +
            '<a class="' +
            (id === k ? "current" : "") +
            '" href="#' +
            k +
            '"><img src="./motion-' +
            k +
            '.webp" alt=""><b class="id">' +
            k +
            "</b>" +
            v.title +
            "</a>",
        )
        .join("") +
      "</div>",
  );
}
$("#choose").onclick = () => {
  tick(settings);
  choose();
};
$(".logo").onclick = (e) => {
  e.preventDefault();
  open(
    "Inside the Atelier",
    '<img src="./optics.webp" alt="The unoccupied optical table"><p>Look at the empty table. The prism, lamp, dial and every beam in the experiment are drawn separately. A ray changes direction at a face and carries a little less power after each transmission.</p><p>Try equal-energy light in the two-prism bench. Align the prisms, then open the enlarged detector. Three samples reveal why the centre can look white while the edges still show colour.</p><a href="#B3">Open the recombination bench</a>',
  );
};
$("#overlay").onclick = () => {
  s.overlay = +!s.overlay;
  layout();
};
$("#retry").onclick = () => {
  resetGPU();
  for (let name of pictures.keys()) load(name, true);
  dirty();
};
$("#skip").onclick = () => {
  intro = 0;
  dirty();
};
function soundPanel() {
  const slider = (
    k: "ambience" | "music" | "effects" | "opacity",
    label: string,
  ) =>
    '<label class="adjust">' +
    label +
    ' <input aria-label="' +
    label +
    '" type="range" data-mix="' +
    k +
    '" value="' +
    settings[k] +
    '"><output>' +
    settings[k] +
    "%</output></label>";
  open(
    "Sound",
    btn("mute", settings.muted ? "Enable sound" : "Mute all") +
      slider("ambience", "Ambience") +
      slider("effects", "Interactions") +
      slider("music", "Music") +
      "<p>Sound starts after you enable it. The level follows each room.</p>" +
      btn("silent", "Silent classroom") +
      btn("close", "Done"),
  );
}
function settingsPanel() {
  open(
    "Classroom settings",
    (["labels", "large", "reduced", "cinematic"] as const)
      .map(
        (key, i) =>
          "<p>" +
          btn(
            key,
            ["Labels", "Large text", "Reduced motion", "Cinematic blur"][i] +
              " · " +
              (settings[key] ? "On" : "Off"),
          ) +
          "</p>",
      )
      .join("") +
      '<label class="adjust">Trace opacity <input data-mix="opacity" aria-label="Trace opacity" type="range" min="10" max="100" value="' +
      settings.opacity +
      '"><output>' +
      settings.opacity +
      '%</output></label><label>Graphics <select aria-label="Graphics" data-mix="quality">' +
      tiers
        .map(
          (name, i) =>
            "<option " +
            (settings.quality === i ? "selected" : "") +
            ' value="' +
            i +
            '">' +
            name +
            "</option>",
        )
        .join("") +
      "</select></label><p>" +
      btn(
        "freeze",
        settings.freeze ? "Resume all motion" : "Freeze all motion",
      ) +
      btn("sound", "Sound") +
      "</p>" +
      btn("notes", "Notebook") +
      btn("reset", "Reset view") +
      btn("full", "Fullscreen"),
  );
}
document.addEventListener("click", (e) => {
  const el = e.target as HTMLElement,
    act = el.closest("button")?.dataset.act;
  if (el.closest("article a")) dialog.close();
  const pos = el.closest<HTMLElement>("[data-position]")?.dataset.position;
  if (pos || (act && act !== "mute" && act !== "silent")) tick(settings);
  if (pos) {
    update("orientation", Number(pos));
    return;
  }
  if (!act) return;
  turn = undefined;
  intro = travel = align = 0;
  dirty();
  if (act.startsWith("study-")) {
    s.study = Number(act.slice(6));
    dialog.close();
    transition();
    layout();
    return;
  }
  if (act.startsWith("view")) {
    view(+act.slice(-1));
    return;
  }
  if (act.startsWith("pick-")) {
    update("wave", +act.slice(5));
    dialog.close();
    if (isBench()) view(1);
    return;
  }
  if (act.startsWith("var-")) {
    session.variable = +act.slice(4);
    let f = question.controls[session.variable];
    session.fixed = s[f[0]];
    dialog.close();
    layout();
    return;
  }
  switch (act) {
    case "fps":
      $("#meters").hidden = !$("#meters").hidden;
      $("[data-act=fps]").setAttribute(
        "aria-pressed",
        String(!$("#meters").hidden),
      );
      prev = 0;
      return;
    case "macro":
      update("macro", +!s.macro);
      return;
    case "slides":
      dialog.close();
      slides(id, { ...s }, () => {
        prev = 0;
        dirty();
        $("[data-act=slides]").focus();
      });
      return;
    case "freeze":
      settings.freeze = !settings.freeze;
      save();
      prev = 0;
      settingsPanel();
      break;
    case "sound":
      soundPanel();
      return;
    case "mute":
    case "silent":
      settings.muted = act === "silent" || !settings.muted;
      save();
      mixer(true);
      soundPanel();
      return;
    case "orient":
      open(
        "Prism orientation",
        controls
          .filter((f) =>
            [
              "orientation",
              "rotation",
              "orbit",
              "tilt",
              "magnify",
              "macro",
              "flip",
              "shift",
            ].includes(f[0]),
          )
          .map(field)
          .join("") +
          "<p>The dial sets the beam angle from the normal to face AB. If the beam crosses a corner, read the incidence at the new face beside the result. Free rotation turns the prism independently. Trace looks straight down at the optical plane.</p>" +
          btn("close", "Done"),
      );
      return;
    case "rainOptions":
      open(
        session.view ? "Light in a drop" : "Observer and shower",
        controls.map(field).join("") +
          "<p>At 1×, all angles follow Snell’s law. Larger spreads separate colours for teaching. Readings stay physical. Moving dots show slowed light.</p>" +
          btn("close", "Done"),
      );
      return;
    case "study":
      open(
        "Trace style",
        [
          "Scientific cutaway",
          "Live scene & rays",
          "Split view",
          "Magnified inspection",
          "Simplified diagram",
        ]
          .map((v, i) =>
            btn("study-" + i, ((s.study || 0) === i ? "✓ " : "") + v),
          )
          .join("") +
          "<p>In magnified inspection, drag to pan. Use two fingers to zoom. The readings stay at the physical scale.</p>",
      );
      return;
    case "scope":
      update("scope", +!s.scope);
      transition();
      layout();
      return;
    case "lens":
      update("lens", s.lens > 1 ? 1 : 2);
      transition();
      layout();
      return;
    case "camera":
      update("camera", (s.camera + 1) % 5);
      return;
    case "forest":
      s.setting = (s.setting + 1) % 4;
      if (s.setting) {
        s.medium = 5;
        s.particle = 1;
        s.remove = 0;
      }
      if (session.view) view(0);
      transition();
      break;
    case "previous":
    case "next":
      session.paused = true;
      s.clock = clamp(s.clock + (act === "next" ? 1 : -1), -2700, 2700);
      break;
    case "flip": {
      const target = id === "C1" ? "C2" : "C1";
      states[target] = {
        ...fresh(),
        paused: true,
        view: session.view,
        s: {
          ...initial(target),
          lat: s.lat,
          dec: s.dec,
          refraction: s.refraction,
          gradient: s.gradient,
          lens: s.lens,
          clock: -s.clock,
        },
      };
      location.hash = target;
      return;
    }
    case "terrain":
      s.terrain = +!s.terrain;
      transition();
      break;
    case "vacuum":
      s.vacuum = +!s.vacuum;
      mixer();
      break;
    case "ghost":
      s.ghost = +!s.ghost;
      break;
    case "red":
      s.sun = 3;
      s.west = 1;
      s.skyMode = 1;
      session.paused = true;
      break;
    case "close":
      dialog.close();
      return;
    case "pause":
      s.stilled = 1;
      if (settings.freeze) {
        settings.freeze = false;
        save();
        session.paused = false;
      } else session.paused = !session.paused;
      prev = 0;
      break;
    case "step":
      s.stilled = 1;
      s.step =
        (s.step + 1) %
        ((isDrop()
          ? s.order + 2
          : id === "B3"
            ? 5
            : id === "B6" || isBench()
              ? 3
              : 2) +
          1);
      session.paused = true;
      break;
    case "restart":
    case "again":
      session = states[id] = fresh();
      s = session.s;
      mixer();
      dialog.close();
      break;
    case "reset":
      s.zoom = 1;
      s.panX = s.panY = 0.5;
      s.zoomInspect = 1.48;
      s.study = 0;
      if (id === "C4") s.lens = 1;
      if (isStar()) s.scope = 0;
      if (isBench()) {
        s.tilt = 43;
        s.orbit = 0;
        s.magnify = s.macro = 0;
      }
      view(0);
      dialog.close();
      return;
    case "why":
    case "notes":
      open(
        act === "why" ? "Why it happens" : question.title,
        "<small>" +
          id +
          " · " +
          question.level +
          "</small><h3>" +
          question.question +
          "</h3>" +
          (act === "notes" ? notebook() : "<p>" + frame.desc + "</p>") +
          "<p>" +
          question.why +
          "</p>" +
          measures() +
          "<details><summary>Deeper maths</summary>" +
          question.math +
          "</details>" +
          reading(id) +
          "<p><b>Try next</b> · " +
          question.transfer +
          "</p>" +
          (question.slide
            ? '<details><summary>Class slide · schematic reference</summary><img src="./study-' +
              question.slide +
              '.webp" alt="' +
              question.title +
              ' classroom reference"><p>Use the live trace for directions and measurements. ' +
              (isStar()
                ? "The source size is magnified. Planets can also twinkle."
                : isDrop()
                  ? "Each marked drop represents a different line of sight."
                  : "") +
              "</p></details>"
            : "") +
          (act === "why"
            ? btn("notes", "Open notebook")
            : btn("print", "Print notebook")),
      );
      return;
    case "print":
      window.print();
      return;
    case "guide":
      open("Guided question", "");
      guide(id, article, (state, trace) => {
        dialog.close();
        s = session.s = state;
        session.paused = true;
        view(trace ? 1 : 0);
        cv.focus();
        settle();
      });
      return;
    case "more":
      if (innerWidth <= 760 && folded) {
        folded = false;
        break;
      }
      open(
        "Experiment controls",
        controls.map(field).join("") +
          (controls.some((f) => f[0] === "wave")
            ? "<p>Teaching samples</p>" +
              samples
                .map((v, j) =>
                  btn(
                    "pick-" + v,
                    [
                      "Violet",
                      "Indigo",
                      "Blue",
                      "Green",
                      "Yellow",
                      "Orange",
                      "Red",
                    ][j] +
                      " · " +
                      v,
                  ),
                )
                .join("")
            : "") +
          (innerWidth <= 760 ? btn("fold", "Collapse controls") : "") +
          btn("close", "Done"),
      );
      return;
    case "fold":
      dialog.close();
      folded = true;
      break;
    case "variable":
      open(
        "Hold A here and vary B",
        question.controls.map(([k, n], i) => btn("var-" + i, n)).join(""),
      );
      return;
    case "settings":
      settingsPanel();
      return;
    case "labels":
    case "large":
    case "reduced":
    case "cinematic":
      settings[act] = !settings[act];
      save();
      settingsPanel();
      break;
    case "full":
      dialog.close();
      if (document.fullscreenElement) document.exitFullscreen();
      else
        document.documentElement
          .requestFullscreen()
          ?.catch(() =>
            open("Fullscreen", "Use your browser’s fullscreen command."),
          );
      return;
    case "align":
      Object.assign(s, {
        orientation: 0,
        inc: 50,
        apex: 60,
        flip: 0,
        shift: 0,
        remove: 0,
        block: 0,
      });
      if (settings.reduced) {
        s.twist = 0;
        s.gap = 1;
      } else {
        from = { ...s };
        align = performance.now();
      }
      break;
    case "follow": {
      const d = (states.B4 ??= { ...fresh(), s: initial("B4") });
      d.s.wave = s.wave;
      d.s.order = 1;
      d.s.impact = bow(index(s.wave, 2), 1).impact;
      d.view = 1;
      location.hash = "B4";
      return;
    }
    case "drop":
      view(session.view === 1 ? 0 : 1);
      return;
    case "contact": {
      s.moon = 0;
      const { solar } = airModel;
      const a = solar(s, id === "C2");
      s.clock =
        (id === "C2" ? 1 : -1) * ((s.refraction ? a.air : a.clear) - a.base);
      if (!isFinite(s.clock)) s.clock = 0;
      session.paused = true;
      break;
    }
    case "replay":
      s.time = 6;
      prev = 0;
      session.paused = false;
      break;
    case "clear":
      s.intensity = 100;
      s.angle = 90;
      s.particle = 0;
      s.path = 20;
      s.concentration = 0;
      s.remove = 0;
      break;
    case "dusk":
      s.west = 1;
      session.paused = true;
      s.sun = 0;
      break;
    case "normal":
      s.orientation = 0;
      s.inc = 0;
      s.apex = 41;
      s.glass = 2;
      s.height = 0;
      s.distance = 270;
      break;
    case "straight":
      s.heat = 0;
      break;
    case "invert":
      s.profile = 2;
      s.eye = 6;
      s.km = 8;
      s.inversion = 16;
      s.inversionDepth = 1.7;
      s.jump = 12;
      break;
    case "link":
      location.hash = isBench()
        ? "B4"
        : isDrop()
          ? "B2"
          : id === "B6"
            ? "C7"
            : id === "C7"
              ? "B6"
              : Object.keys(lessons)[Object.keys(lessons).indexOf(id) + 1];
      return;
  }
  layout();
  if (["pause", "step", "restart"].includes(act))
    $("[data-act=" + act + "]").focus();
});
import * as airModel from "./air.ts";
dialog.onclose = () => {
  if (!dialog.open) article.replaceChildren();
  prev = 0;
  dirty();
};
window.onhashchange = route;
route();
handle.onclick = (e) => {
  if (!e.detail) update(controls[0][0], s[controls[0][0]] + 1);
};
if (!location.hash && !settings.reduced && !settings.freeze)
  intro = performance.now();
document.fonts.ready.then(dirty);
