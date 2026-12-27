export const tiers = ["Automatic", "Battery", "Cinematic", "Balanced", "High"];
const times: number[] = [];
let then = 0,
  last = 0,
  slow = 0,
  fast = 0;
export let adaptive = 0;
export function monitor(
  now: number,
  cv: HTMLCanvasElement,
  tier: number,
  gpu: boolean,
  reset = false,
) {
  const out = document.getElementById("meters")!;
  const dt = now - then;
  if (reset || dt > 180 || dt < 0) {
    times.length = slow = fast = 0;
  } else if (dt > 0) {
    times.push(dt);
    if (times.length > 120) times.shift();
    if (tier === 0) {
      slow = dt > 21 ? slow + 1 : Math.max(0, slow - 0.42);
      fast = dt < 18 ? fast + 1 : 0;
      if (slow > 6) {
        adaptive = 1;
        slow = 0;
      }
      if (fast > 300) {
        adaptive = 0;
        fast = 0;
      }
    }
  }
  then = now;
  if (out.hidden || now - last < 220) return;
  last = now;
  const mean = times.reduce((a, b) => a + b, 0) / times.length,
    memory = (
      performance as Performance & { memory?: { usedJSHeapSize: number } }
    ).memory;
  const current = times.slice(-12);
  out.textContent =
    (current.length >= 3
      ? ((1000 * current.length) / current.reduce((a, b) => a + b)).toFixed(1) +
        " FPS · " +
        (1000 / mean).toFixed(1) +
        " avg · " +
        mean.toFixed(1) +
        " ms"
      : "Sampling frames") +
    "\n" +
    (gpu ? "WebGL2 + 2D" : "Canvas 2D") +
    " · " +
    tiers[tier] +
    (!tier && adaptive ? " ↓" : "") +
    "\n" +
    cv.width +
    " × " +
    cv.height +
    " · " +
    (cv.width / cv.clientWidth).toFixed(2) +
    " DPR" +
    (memory
      ? " · " + Math.round(memory.usedJSHeapSize / 1048576) + " MB JS"
      : "");
}
setInterval(() => {
  const out = document.getElementById("meters");
  if (out && !out.hidden && performance.now() - then > 550)
    out.textContent =
      "Idle · no new frames\n" +
      out.textContent!.split("\n").slice(1).join("\n");
}, 500);
