// Draws the frames: straight to the canvas, and once settings use them through High's last passes (frame/passes.ts), which Very low and Low never fetch.
import * as THREE from "three";
import { NO_AO } from "./frame/layers.ts";
import type { passes } from "./frame/passes.ts";
import type { Graphics } from "./quality";

export { NO_AO }; // where the rest of the app looks for it

/** exact: the colours are those of a legend now (a map mode), so they keep out of the contrast. */
export function post(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, mobile = false, exact = () => false) {
  camera.layers.enable(NO_AO); // a light's shadow camera keeps layer 0 only
  let rich: ReturnType<typeof passes> | undefined, clipped = 0;
  return {
    /** Fetch and make the passes, if g draws with them and they are not in. */
    needs(g: Graphics) {
      if (rich || !(g.lighting || g.motion)) return;
      return import("./frame/passes.ts").then((m) => {
        rich ??= m.passes(renderer, scene, camera, mobile, exact);
        if (clipped) rich.clip(clipped);
      });
    },
    /** Draw the frame, with AO when `on`; fewer: with fewer pixels; news: for more than the scene's own motion. */
    render(on: boolean, fewer = false, news = true) {
      if (rich) return rich.render(on, fewer, news);
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    clip: (r: number) => ((clipped = r), rich?.clip(r)),
    keep: (lit: boolean, slowable: boolean) => rich?.keep(lit, slowable),
    indoors: (on: boolean) => rich?.indoors(on),
    opened: () => !!rich?.opened(),
    sent: () => rich?.sent(),
    busy: () => !!rich?.busy(),
    invalidate: () => rich?.invalidate(),
    refine: (on: boolean) => rich?.refine(on),
    fit: () => rich?.fit(),
  };
}
