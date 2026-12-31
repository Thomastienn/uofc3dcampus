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

/** Tags that give way to any other place: a café is not hidden behind the bench next to it. */
const MINOR = ["bench", "bike", "outdoor"];

/** The turn of a warning on the route (a door that needs a card) and of a list's pins (shown.ts): codes and places give way to them, and they always show. */
const SURE = 2.5;

/** A tag's turn for screen space, the highest first. */
export const rank = (e: Pick<HTMLElement, "classList" | "dataset">) => e.classList.contains("picked") || e.classList.contains("pin") || e.classList.contains("fresh") || e.classList.contains("event") ? 3 :
  e.classList.contains("route-locked") || e.classList.contains("shown-pin") ? SURE : e.dataset.id ? (e.classList.contains("later") ? 1.75 : 2) : e.classList.contains("note") ? 1.5 : e.classList.contains("said") ? 0.25 : e.classList.contains("room") ? 0 : MINOR.some((k) => e.classList.contains(k)) ? 0.5 : 1;

/** The tags that compete for screen space; the rest (a route's other readouts, how full a library is) always show. */
const COMPETES = ".tag[data-id], .tag.poi, .tag.room, .tag.pin, .tag.route-locked, .shown-pin";

/** What the pass keeps of a tag: its rect less its move (null: not measured yet) and, for the classes it had, its turn and margin. */
interface Seen { box: Rect | null; cls: string; rank: number; margin: number }

/** Codes and places compete for screen space too. Prioritize the pin, then a route's warnings and a list's pins, building codes, places, benches and the like, then rooms,
 *  nearer before farther. Places stay placeGap px farther apart (phones). Returns the pass: it says which of the tags on screen, the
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
