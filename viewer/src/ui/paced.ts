// How React hears of store changes. The store itself is never late: ui.get() has every write, and its other subscribers are told at once.
import { ui } from "./store.ts";

type Subscribe = (f: () => void) => () => void;

/** `from`, but while `busy` it tells once a frame at most: the campus loads in dozens of separate writes, and each drew the whole overlay again. */
export const paced = (from: Subscribe, busy: () => boolean, frame: (f: () => void) => unknown = requestAnimationFrame): Subscribe => (tell) => {
  let waits = false, over = false;
  const off = from(() => {
    if (!busy()) return tell();
    if (waits) return;
    waits = true;
    frame(() => { waits = false; if (!over) tell(); });
  });
  return () => { over = true; off(); };
};

/** A tap or a key is being handled: React has to hear of its writes before it ends, or a slider or switch jumps back for a frame. */
const byHand = () => !!event && (event instanceof UIEvent || event.type === "input" || event.type === "change");
export const subscribe = paced(ui.subscribe, () => !document.documentElement.dataset.ready && !byHand(), (f) => requestAnimationFrame(f));
