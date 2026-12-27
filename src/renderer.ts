import { WebGLRenderer } from "three";
// Request the exact context used by Three. A browser without WebGL can
// take the illustrated path before Three tries to initialise a renderer.
export function makeRenderer(options: WebGLContextAttributes) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    ...options,
    antialias: !!options.antialias,
  });
  if (!context) throw new Error("WebGL 2 unavailable");
  return new WebGLRenderer({
    canvas,
    context,
    alpha: options.alpha,
    antialias: options.antialias,
    powerPreference: options.powerPreference,
  });
}
