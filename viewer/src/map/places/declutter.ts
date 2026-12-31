import type { Tag } from "./tagLayer.ts";

type Rect = { left: number; top: number; right: number; bottom: number };

/** A rect with m px more on every side. */
export const grow = (r: Rect, m: number): Rect => ({ left: r.left - m, top: r.top - m, right: r.right + m, bottom: r.bottom + m });

/** Greedy label declutter: rects in priority order (nearest first); a rect is kept unless it comes within `gap` px of one kept before it. */
export function apart(rects: Rect[], gap = 2): boolean[] {
  const kept: Rect[] = [];
  return rects.map((r) => {
    const hit = kept.some((k) => r.left < k.right + gap && k.left < r.right + gap && r.top < k.bottom + gap && k.top < r.bottom + gap);
    if (!hit) kept.push(r);
    return !hit;
  });
}

/** The turn of a warning on the route (a door that needs a card), its stops' numbers and a list's pins (shown.ts): codes and places give way to them, and they always show. */
const SURE = 2.5;
/** Turns by class, the first a tag has: a route's readouts go before the codes, where it changes floor before how long each way takes;
 *  a bench and the like after any other place, so that a café is not hidden behind the one next to it. */
const TURNS: [cls: string, turn: number][] = [
  ["route-climb", 2.4], ["route-chip", 2.25], ["picked", 3], ["pin", 3], ["fresh", 3], ["event", 3], ["route-locked", SURE], ["route-stop", SURE], ["shown-pin", SURE],
  ["later", 1.75], ["note", 1.5], ["bench", 0.5], ["bike", 0.5], ["outdoor", 0.5], ["said", 0.25], ["room", 0],
];
/** A tag's turn for screen space, the highest first: a building's code 2, a place 1. */
export const rank = (e: Pick<HTMLElement, "classList" | "dataset">) => TURNS.find(([cls]) => e.classList.contains(cls))?.[1] ?? (e.dataset.id ? 2 : 1);

/** The tags that compete for screen space; the rest (how full a library is) always show. */
const COMPETES = ".tag[data-id], .tag.poi, .tag.room, .tag.pin, .tag.route-locked, .tag.route-climb, .tag.route-chip, .tag.route-stop, .shown-pin";

/** What the pass keeps of a tag: its rect less its move (null: not measured yet) and, for the classes it had, its turn and margin. */
interface Seen { box: Rect | null; cls: string; rank: number; margin: number }

/** Codes and places compete for screen space too, by their turn (TURNS), nearer before farther. Places stay placeGap px farther apart (phones). Returns the pass: it says which of the tags on screen, the
 *  nearest first, are covered, and has them drawn.
 *  Reading a tag's rect makes the browser lay the page out there and then, a third of a frame's time and the worst of its spikes. The
 *  tag layer only moves tags, so a tag is measured once and its rect then follows it. A new tag, or one whose size changed (text, a
 *  class, shown or hidden), is measured when the browser has laid the page out anyway (ResizeObserver, before the frame is painted),
 *  and the pass runs again; until then a new one is covered. */
export function tagDeclutter(placeGap: number, draw: (tags: Tag[]) => void) {
  const seen = new WeakMap<Element, Seen>();
  let last: Tag[] = [];
  const sizes = new ResizeObserver((entries) => {
    const at = new Map(last.map((t) => [t.el as Element, t]));
    let stale = false;
    for (const { target } of entries) {
      const t = at.get(target); // none: off screen (no box); it comes back the size it was
      if (!t) continue;
      const r = target.getBoundingClientRect(), s = seen.get(target)!, { drawnX: x, drawnY: y } = t;
      const box = { left: r.left - x, top: r.top - y, right: r.right - x, bottom: r.bottom - y };
      if (s.box && (["left", "top", "right", "bottom"] as const).every((k) => Math.abs(s.box![k] - box[k]) < 0.5)) continue;
      (s.box = box), (stale = true);
    }
    if (stale) pass(last);
  });
  function pass(tags: Tag[]) {
    last = tags;
    const turns: { t: Tag; s: Seen }[] = [];
    for (const t of tags) {
      let s = seen.get(t.el);
      if (!s || s.cls !== t.el.className) {
        const competes = t.el.matches(COMPETES), box = s?.box ?? null;
        // measured again where a list's pin has its name on the other side now, its size the same
        if (competes && (!s || s.rank < 0 || s.rank === SURE)) sizes.unobserve(t.el), sizes.observe(t.el);
        seen.set(t.el, (s = { box, cls: t.el.className, rank: competes ? rank(t.el) : -1, margin: t.el.classList.contains("place") ? Math.max(4, placeGap) : 1 }));
      }
      // hidden by a style rule: no size, and it takes no space
      t.covered = s.rank >= 0 && !(s.box && s.box.right > s.box.left);
      if (s.rank >= 0 && !t.covered) turns.push({ t, s });
    }
    turns.sort((a, b) => b.s.rank - a.s.rank);
    const keep = apart(turns.map(({ t: { x, y }, s: { box, margin } }) => grow({ left: box!.left + x, top: box!.top + y, right: box!.right + x, bottom: box!.bottom + y }, margin)));
    turns.forEach(({ t, s }, i) => (t.covered = !keep[i] && s.rank !== SURE));
    draw(tags);
  }
  return Object.assign(pass, { stop: () => sizes.disconnect() });
}
