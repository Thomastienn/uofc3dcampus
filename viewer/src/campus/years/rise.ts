// The rise of the buildings a year completed, while the years play (play.ts): out of the ground in under a second, or at once with
// reduced motion. Frames are asked for only while something rises.
import type { Stage } from "../../stage";
import type { campusExteriors } from "../exterior";
import { onRise, play } from "./play";

/** Shorter than any year with a new building stays (play.ts stay). */
const RISE_MS = 800;

export function riseBuildings(st: Stage, raise: ReturnType<typeof campusExteriors>["raise"], named: () => void) {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let codes: string[] = [], frame = 0;
  function put(k: number) {
    raise(codes, k);
    st.renderer.shadowMap.needsUpdate = true;
    st.invalidateAO();
    st.redraw();
  }
  function stand() {
    if (!codes.length) return;
    cancelAnimationFrame(frame);
    put(1);
    codes = [];
  }
  onRise({
    up(list) {
      if (still.matches) return;
      codes = list;
      put(0);
      const from = performance.now(), next = (now: number) => {
        const t = (now - from) / RISE_MS;
        if (t >= 1) return stand();
        put(1 - (1 - Math.max(0, t)) ** 3);
        frame = requestAnimationFrame(next);
      };
      frame = requestAnimationFrame(next);
    },
    stand,
  });
  let fresh = play.get().fresh;
  play.subscribe(() => { if (play.get().fresh !== fresh) (fresh = play.get().fresh), named(); });
}
