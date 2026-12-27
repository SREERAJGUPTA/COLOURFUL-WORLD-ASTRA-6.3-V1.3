import { initial, lessons } from "./lessons.ts";
import { type Params, solveBench, rad, bow, index, drop } from "./light.ts";
import { solar, chamber, sky, series, fan, airPath } from "./air.ts";
import { contributingDrop } from "./rain.ts";

type Trial = {
  key: string;
  values: [number, number];
  fixed?: Params;
  trace?: boolean;
  prompt: string;
  choices: [string, string];
  correct: 0 | 1;
  hint: string;
  measure: (s: Params) => string;
};
const percent = (n: number) => (100 * n).toFixed(2) + "%";
const solarTrial = (setting: boolean): Trial => ({
  key: "refraction",
  values: [0, 1],
  fixed: { clock: setting ? 68 : -68 },
  prompt: setting
    ? "68 seconds after geometric sunset, can refraction bring the rim into view?"
    : "68 seconds before geometric sunrise, what changes when light bends in air?",
  choices: setting
    ? ["The rim stays hidden", "The rim becomes visible"]
    : ["The rim comes into view", "The rim stays hidden"],
  correct: setting ? 1 : 0,
  hint: "The rim is 16 arcminutes above the centre. Compare its apparent height with the horizon at zero.",
  measure: (s) => {
    const event = solar(s, setting);
    const height = event.apparent * 60 + 16;
    return (
      (event.visible ? "Visible" : "Hidden") +
      " · upper rim " +
      (height > 0 ? "+" : "") +
      height.toFixed(1) +
      "′"
    );
  },
});
export const trials: Record<string, Trial> = {
  B1: {
    key: "apex",
    values: [39, 41],
    fixed: { inc: 0, glass: 2, distance: 270 },
    trace: true,
    prompt:
      "The beam enters straight. If the apex widens from 39° to 41°, what happens to the exit angle?",
    choices: ["It stays the same", "It increases"],
    correct: 1,
    hint: "Use the dotted normal at the second face. Turning that face changes the angle inside the glass.",
    measure: (s) =>
      "Exit angle " +
      (solveBench(s, false).probe.hits.at(-1)!.e / rad).toFixed(1) +
      "°",
  },
  B2: {
    key: "mode",
    values: [0, 1],
    prompt:
      "Replace white light with a single 550 nm beam. What reaches the screen?",
    choices: ["One green band", "A full spectrum"],
    correct: 0,
    hint: "A change in direction cannot create new frequencies. Count the colours entering the glass.",
    measure: (s) => {
      const r = solveBench(s, false);
      return r.spectrum.length === 1
        ? "550 nm only · no spread"
        : "Angular spread " + r.spread.toFixed(2) + "°";
    },
  },
  B3: {
    key: "block",
    values: [0, 1],
    fixed: { gap: 1, twist: 0 },
    prompt:
      "Both prisms are aligned. Will the centre still look white if the blue end is blocked?",
    choices: ["Yes, the rays are parallel", "No, a band is missing"],
    correct: 1,
    hint: "Direction and colour are different tests. Check which wavelengths reach the centre.",
    measure: (s) => {
      const r = solveBench(s, true);
      return (
        (r.overlap ? "Near white" : "Incomplete") +
        " · spread " +
        r.spread.toFixed(2) +
        "°"
      );
    },
  },
  B4: {
    key: "sun",
    values: [10, 30],
    fixed: { wave: 660 },
    prompt:
      "With the Sun behind you, does the red crown rise or fall as the Sun climbs 20°?",
    choices: ["It falls", "It rises"],
    correct: 0,
    hint: "The bow keeps the same radius around the point opposite the Sun. Track that point as the Sun rises.",
    measure: (s) =>
      "Crown " +
      (contributingDrop(s, bow(index(s.wave, 2), 1).radius).alt / rad).toFixed(
        1,
      ) +
      "° above horizon",
  },
  B5: {
    key: "order",
    values: [1, 2],
    trace: true,
    prompt:
      "At 550 nm, which branch carries less power out of a drop at its rainbow angle?",
    choices: ["One reflection", "Two reflections"],
    correct: 1,
    hint: "At each internal bounce, some light leaves the drop along a different path.",
    measure: (s) => {
      const n = index(s.wave, 2),
        a = bow(n, s.order);
      return percent(drop(n, s.order, a.impact).power) + " of incident power";
    },
  },
  B6: {
    key: "concentration",
    values: [0, 78],
    prompt:
      "Add particles to the test cell. What happens to the side detector?",
    choices: ["It receives more light", "It receives less light"],
    correct: 0,
    hint: "Follow the light that leaves the forward beam. Which way does the side detector face?",
    measure: (s) => "Side signal " + percent(chamber(s).side),
  },
  C1: solarTrial(false),
  C2: solarTrial(true),
  C3: {
    key: "heat",
    values: [0, 42],
    trace: true,
    prompt:
      "Keep looking slightly down. When the road heats the air, where does the sightline go?",
    choices: ["It still hits the road", "It turns up towards the sky"],
    correct: 1,
    hint: "Trace backwards from the eye. The hottest air lies just above the asphalt.",
    measure: (s) => {
      const r = airPath(s, false, s.look / 1000);
      return r.ground
        ? "Road at " + Math.round(r.x) + " m"
        : r.turn
          ? "Turns above the road"
          : "Direct path";
    },
  },
  C4: {
    key: "profile",
    values: [0, 1],
    prompt: "When looming raises this ship, must it turn upside down?",
    choices: ["It can stay upright", "It must invert"],
    correct: 0,
    hint: "Follow the same container and compare the order of the deck and hull.",
    measure: (s) =>
      "12 m mark at " + (fan(s, true).roots[0] * 1000).toFixed(2) + " mrad",
  },
  C5: {
    key: "strength",
    values: [82, 0],
    prompt:
      "The star shines steadily. If turbulence stops, what happens to the six-second brightness trace?",
    choices: ["It still fluctuates", "It becomes flat"],
    correct: 1,
    hint: "Separate the light emitted by the star from the amount reaching your eye through moving air.",
    measure: (s) => "Star fluctuation " + percent(series(s, s.time, 0).sd),
  },
  C6: {
    key: "size",
    values: [0, 36],
    prompt:
      "Keep the same moving air. What happens when a point becomes a 36″ planetary disc?",
    choices: ["Fluctuations get smaller", "Fluctuations stay identical"],
    correct: 0,
    hint: "Light from several patches reaches your eye together. Their peaks need not arrive at the same time.",
    measure: (s) =>
      "Planet fluctuation " + percent(series(s, s.time, s.size).sd),
  },
  C7: {
    key: "sun",
    values: [38, 0],
    prompt:
      "As the Sun sinks to the horizon, which colour survives better in the direct beam?",
    choices: ["Blue at 450 nm", "Red at 650 nm"],
    correct: 1,
    hint: "Compare the remaining fractions of the two wavelengths after a longer path in air.",
    measure: (s) => {
      const r = sky(s);
      const left = (nm: number) =>
        percent(r.power.find((p) => p.w === nm)!.direct);
      return "Blue " + left(450) + " · red " + left(650);
    },
  },
};
export function conditions(id: string) {
  const trial = trials[id];
  const [, name, , , , unit, options] = lessons[id].controls.find(
    ([key]) => key === trial.key,
  )!;
  return trial.values.map((v, i) => {
    const s: Params = { ...initial(id), ...trial.fixed, [trial.key]: v };
    if (id === "B5") s.impact = bow(index(s.wave, 2), s.order).impact;
    const label = options?.[v] ?? v + unit;
    return {
      s,
      name,
      label,
      letter: i ? "B" : "A",
      measurement: trial.measure(s),
    };
  });
}

export function explanation(id: string) {
  switch (id) {
    case "B1":
      return "Straight entry leaves the ray unchanged at the first face. Inside, it meets the second face at the apex angle. Increasing that angle brings the ray closer to the critical angle, so it emerges closer to the surface.";
    case "B2":
      return "The prism separates wavelengths already in the incoming light. A 550 nm beam can bend, but there is only one wavelength to emerge.";
    case "B4":
      return "The red cone keeps the same angular radius around the point opposite the Sun. When the Sun rises 20°, that point drops 20°. The crown follows it down.";
    case "B5":
      return "Some light escapes at each internal reflection. At these two rainbow angles, the branch with an extra reflection carries less power. These fractions refer to the traced rays.";
    default:
      return lessons[id].why;
  }
}
