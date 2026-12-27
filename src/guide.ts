import { lessons } from "./lessons.ts";
import { type Params } from "./light.ts";
import { trials, conditions, explanation } from "./trials.ts";
import { Pad, prism, pictures } from "./draw.ts";
import { scene } from "./scenes.ts";

// Guided comparisons are isolated, frozen observations. Only an explicit
// Explore action copies one of them to the live experiment.
export function guide(
  id: string,
  host: HTMLElement,
  apply: (s: Params, trace: boolean) => void,
) {
  const lesson = lessons[id],
    trial = trials[id],
    pair = conditions(id);
  const sheet = host.closest("dialog")!;
  const root = document.createElement("section");
  root.className = "trial";
  host.replaceChildren(root);
  let prediction = -1;
  const button = (action: string, text: string, cls = "") =>
    '<button type="button" class="' +
    cls +
    '" data-trial="' +
    action +
    '">' +
    text +
    "</button>";
  const heading =
    "<small>" +
    id +
    " · " +
    lesson.title +
    '</small><h3 tabindex="-1">' +
    trial.prompt +
    "</h3>";
  const row = (i: number, tested: boolean) => {
    const item = pair[i];
    return (
      "<figure><figcaption><b>" +
      item.letter +
      "</b>" +
      item.name +
      " · " +
      item.label +
      (tested ? button("explore" + i, "Explore " + item.letter) : "") +
      '</figcaption><canvas role="img" data-shot="' +
      i +
      '"></canvas>' +
      (tested ? "<strong>" + item.measurement + "</strong>" : "") +
      "</figure>"
    );
  };
  function draw() {
    if (!root.isConnected || !sheet.open) return;
    root.querySelectorAll<HTMLCanvasElement>("canvas").forEach((cv) => {
      const item = pair[Number(cv.dataset.shot)];
      const w = Math.max(300, Math.round(cv.clientWidth)),
        h = Math.round(Math.min(245, Math.max(182, w * 0.52)));
      cv.width = w * 2;
      cv.height = h * 2;
      const c = cv.getContext("2d")!;
      c.scale(2, 2);
      const p = new Pad(
        c,
        w,
        h,
        { ...item.s, guided: 1 },
        id,
        !!trial.trace,
        true,
      );
      if (/^B[123]$/.test(id)) prism(p);
      else scene(p);
      cv.setAttribute(
        "aria-label",
        item.label + " · " + p.desc + " · " + p.detail,
      );
    });
  }
  function render(phase: "predict" | "observe" | "explain") {
    const test = phase !== "predict",
      reveal = phase === "explain";
    const predicted =
      prediction >= 0
        ? '<p class="prediction">Your prediction · <b>' +
          trial.choices[prediction] +
          "</b></p>"
        : "";
    const response =
      prediction < 0
        ? "What the comparison shows"
        : prediction === trial.correct
          ? "The result supports your prediction"
          : "Look again at the difference";
    root.innerHTML =
      heading +
      (test ? predicted : "") +
      '<div class="frames">' +
      row(0, test) +
      (test ? row(1, true) : "") +
      "</div>" +
      (!test
        ? "<fieldset><legend>Choose a prediction or test both setups.</legend>" +
          trial.choices
            .map(
              (choice, i) =>
                '<label><input type="radio" name="guess" value="' +
                i +
                '">' +
                choice +
                "</label>",
            )
            .join("") +
          "</fieldset>"
        : "") +
      (reveal
        ? '<div class="explanation"><b>' +
          trial.choices[trial.correct] +
          (prediction < 0 ? "" : " · " + response) +
          "</b><p>" +
          explanation(id) +
          "</p><p>Try next · " +
          lesson.transfer +
          "</p></div>"
        : "<details><summary>Hint</summary>" + trial.hint + "</details>") +
      '<div class="trialActions">' +
      (!test
        ? button("test", "Test both", "run") +
          button("reveal", "Teacher reveal")
        : (reveal
            ? button("print", "Print comparison", "run")
            : button("reveal", "Teacher reveal", "run")) +
          button("again", "Try again")) +
      button("close", "Return to lab") +
      "</div>";
    draw();
    root.querySelector("h3")!.focus({ preventScroll: true });
    sheet.scrollTop = 0;
  }
  root.onchange = (e) => {
    prediction = Number((e.target as HTMLInputElement).value);
  };
  root.onclick = (e) => {
    const action = (e.target as HTMLElement).closest("button")?.dataset.trial;
    if (!action) return;
    if (action === "test") render("observe");
    if (action === "reveal") render("explain");
    if (action === "again") {
      prediction = -1;
      render("predict");
    }
    if (action === "close") sheet.close();
    if (action === "print") window.print();
    if (action.startsWith("explore"))
      apply({ ...pair[Number(action.at(-1))].s }, !!trial.trace);
  };
  render("predict");
  const resize = new ResizeObserver(() => draw());
  resize.observe(root);
  const abort = new AbortController();
  pictures.forEach((im) => {
    if (!im.complete)
      im.addEventListener("load", draw, { once: true, signal: abort.signal });
  });
  sheet.addEventListener(
    "close",
    () => {
      resize.disconnect();
      abort.abort();
      root.remove();
    },
    { once: true },
  );
}
