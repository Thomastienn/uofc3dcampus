// Everyone of a meeting on the map: a disc in their colour with their name, gliding from each position to the next as they walk.
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { colour, silent, type MeetState } from "./live";
import { nameOf } from "./share";
import type { At } from "./talk";

const GLIDE = 1000; // ms
/** m in one step that is a jump (another building, a first good fix), not a walk. */
const JUMP = 80;

/** What stands on a person's disc and in their row: the first letter of their name, else their number. */
export const letter = (p: { n: number; name: string }) => (p.name ? [...p.name][0].toUpperCase() : `${p.n}`);

export function dots(group: THREE.Group, point: (at: At) => THREE.Vector3, redraw: () => void) {
  const shown = new Map<number, { tag: CSS2DObject; name: HTMLElement; disc: HTMLElement; from: THREE.Vector3; to: THREE.Vector3; t0: number }>();
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  function glide() {
    frame = 0;
    const now = performance.now();
    let more = false;
    for (const d of shown.values()) {
      const t = Math.min(1, (now - d.t0) / GLIDE);
      d.tag.position.lerpVectors(d.from, d.to, t);
      more ||= t < 1;
    }
    redraw();
    if (more) frame = requestAnimationFrame(glide);
  }
  return {
    /** hide: who has another mark on this map, the user's own blue dot. */
    update(m: MeetState, hide: number | null) {
      const people = (m.news?.people ?? []).filter((p) => p.pos && p.n !== hide);
      for (const [n, d] of shown) if (!people.some((p) => p.n === n)) group.remove(d.tag), shown.delete(n), redraw();
      for (const p of people) {
        const to = point(p.pos!), ago = silent(p, m), name = nameOf(p, m.news!.you) + (ago ? ` · ${ago} min ago` : "");
        let d = shown.get(p.n);
        if (!d) {
          const el = document.createElement("div"), disc = document.createElement("span"), label = document.createElement("span");
          el.className = "tag meet-dot";
          disc.className = "ui-who";
          disc.style.background = colour(p.n);
          label.className = "who";
          el.append(disc, label);
          d = { tag: new CSS2DObject(el), name: label, disc, from: to, to, t0: 0 };
          d.tag.position.copy(to);
          group.add(d.tag);
          shown.set(p.n, d);
          redraw();
        }
        if (d.name.textContent !== name) (d.name.textContent = name), (d.disc.textContent = letter(p)), d.tag.element.classList.toggle("silent", !!ago), redraw();
        if (d.to.equals(to)) continue;
        d.from = still.matches || d.to.distanceTo(to) > JUMP ? to : d.tag.position.clone();
        (d.to = to), (d.t0 = performance.now());
        frame ||= requestAnimationFrame(glide);
      }
    },
    /** Floors moved apart or together: everyone where they stand, at once. */
    restack: () => shown.clear(),
  };
}
