type Mix = { muted: boolean; ambience: number; music: number; effects: number };
let audio: AudioContext | undefined;
let unlock = false,
  current = "",
  version = 0;
type Track = { src: AudioBufferSourceNode; gain: GainNode };
let score: Track | undefined, room: Track | undefined;
const wavs = new Map<string, Promise<AudioBuffer>>();
function file(name: string) {
  if (!wavs.has(name))
    wavs.set(
      name,
      fetch("./" + name + ".wav")
        .then((r) => r.arrayBuffer())
        .then((x) => audio!.decodeAudioData(x)),
    );
  return wavs.get(name)!;
}
function wind(where: string) {
  const b = audio!.createBuffer(1, 24000 * 11, 24000);
  const out = b.getChannelData(0);
  let x = 0,
    seed = 117;
  for (let i = 0; i < out.length; i++) {
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647 - 0.5;
    };
    const n = rand(),
      t = i / 24000;
    x = 0.97 * x + 0.03 * n;
    const ease = Math.min(1, i / 800, (out.length - i) / 800);
    let v = x;
    if (where === "lab") v = 0.18 * x + 0.002 * n;
    if (where === "rain")
      v = x * 0.42 + 0.054 * n + (0.002 > rand() + 0.5 ? n * 0.4 : 0);
    if (where === "night")
      v =
        0.4 * x +
        0.013 *
          Math.sin(2 * Math.PI * 3580 * t) *
          Math.max(0, Math.sin(10 * t)) ** 8 *
          Math.max(0, Math.sin(2 * t)) ** 2;
    out[i] =
      v * ease * (1.24 + 0.25 * Math.sin(2.28 * t) + 0.21 * Math.sin(4 * t));
  }
  return b;
}
function level(t: Track | undefined, v: number) {
  if (t && audio) t.gain.gain.setTargetAtTime(v, audio.currentTime, 0.14);
}
function stop(t?: Track) {
  if (t && audio) {
    level(t, 0);
    t.src.stop(audio.currentTime + 0.95);
    t.src.onended = () => {
      t.gain.disconnect();
      t.src.disconnect();
    };
  }
}
function make(b: AudioBuffer) {
  const gain = audio!.createGain(),
    src = audio!.createBufferSource();
  src.buffer = b;
  src.loop = true;
  gain.gain.value = 0;
  src.connect(gain);
  gain.connect(audio!.destination);
  src.start();
  return { src, gain };
}
let active: Track | undefined;
export function tick(mix: Mix) {
  if (
    !unlock ||
    !audio ||
    mix.muted ||
    !mix.effects ||
    document.hidden ||
    audio.state !== "running"
  )
    return;
  const v = version;
  void file("detent")
    .then((b) => {
      if (v !== version || !audio || mix.muted || document.hidden) return;
      if (active) active.src.stop();
      const note = (active = make(b));
      note.src.loop = false;
      note.gain.gain.value = mix.effects * 0.007;
      note.src.onended = () => {
        note.gain.disconnect();
        note.src.disconnect();
        if (active === note) active = undefined;
      };
    })
    .catch(() => {});
}
export function sound(id: string, mix: Mix, gesture = false, vacuum = false) {
  if (gesture) unlock = true;
  if (!unlock) return;
  if (mix.muted || document.hidden) {
    version++;
    stop(room);
    stop(score);
    active?.src.stop();
    room = score = undefined;
    current = "";
    return;
  }
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
    const where = /^C[1247]$/.test(id)
      ? "shore"
      : /^C[56]$/.test(id)
        ? "night"
        : /^B[45]$/.test(id)
          ? "rain"
          : id === "C3"
            ? "wind"
            : "lab";
    const token = ++version;
    if (where !== current) {
      stop(room);
      room = undefined;
      current = where;
    }
    function adjust() {
      level(
        room,
        vacuum
          ? 0
          : mix.ambience *
              (id === "C1"
                ? 0.0038
                : id === "C2"
                  ? 0.0052
                  : where === "rain"
                    ? 0.0038
                    : 0.006),
      );
      level(score, mix.music * 0.006);
    }
    adjust();
    if (!room)
      void (
        where === "shore" || where === "rain"
          ? file(where).catch(() => wind(where))
          : Promise.resolve(wind(where))
      )
        .then((b) => {
          if (token === version) {
            room = make(b);
            adjust();
          }
        })
        .catch(() => {
          current = "";
        });
    if (!score && mix.music)
      void file("sakura")
        .then((b) => {
          if (token === version) {
            score = make(b);
            adjust();
          }
        })
        .catch(() => {});
  } catch {
    mix.muted = true;
  }
}
