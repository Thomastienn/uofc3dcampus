// Looking round with the mouse alone: walking with W A S D takes the pointer, Esc gives it back (the browser's own rule) and
// only the next Esc leaves Explore. Without it a drag looks round and a click walks, as before.

const PER_PIXEL = 0.0038; // rad a pixel turns, before explore.ts turn's own share: about 0.13 degrees after it
const SPIKE = 300; // px: some browsers report such a jump once as they take the pointer
const GRACE = 400; // ms in which the Esc that freed the pointer can also arrive as a key

/** Whether an Esc only frees the pointer: it is held, or that same press just freed it. */
export const frees = (held: boolean, freedAt: number, now: number) => held || now - freedAt < GRACE;

/** Whether this machine has a mouse to look with. */
const mouse = () => matchMedia("(hover: hover) and (pointer: fine)").matches;

/** `changed`: the pointer was taken or given back. */
export function mouseLook(el: HTMLElement, turn: (dx: number, dy: number) => void, changed: (held: boolean) => void) {
  const doc = el.ownerDocument, held = () => doc.pointerLockElement === el;
  let freedAt = -Infinity;
  function lock() {
    if (!held()) freedAt = performance.now();
    changed(held());
  }
  function move(e: MouseEvent) {
    if (held() && Math.abs(e.movementX) < SPIKE && Math.abs(e.movementY) < SPIKE) turn(e.movementX * PER_PIXEL, e.movementY * PER_PIXEL);
  }
  doc.addEventListener("pointerlockchange", lock);
  doc.addEventListener("mousemove", move);
  return {
    get held() { return held(); },
    /** On a walking key. Not while a panel is open: it needs the pointer. Browsers may say no, right after an Esc for one. */
    take() {
      if (held() || !mouse() || doc.querySelector(".explore-panel, .explore-atlas")) return;
      void Promise.resolve(el.requestPointerLock()).catch(() => {});
    },
    /** True when the Esc was only for the pointer. */
    esc() {
      if (!frees(held(), freedAt, performance.now())) return false;
      freedAt = -Infinity;
      if (held()) doc.exitPointerLock();
      return true;
    },
    dispose() {
      doc.removeEventListener("pointerlockchange", lock);
      doc.removeEventListener("mousemove", move);
      if (held()) doc.exitPointerLock();
    },
  };
}
