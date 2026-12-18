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

/** Tags that give way to any other place: a café is not hidden behind the door next to it. */
const MINOR = ["door", "bench", "bike", "outdoor"];

/** A tag's turn for screen space, the highest first. */
export const rank = (e: Pick<HTMLElement, "classList" | "dataset">) => e.classList.contains("picked") || e.classList.contains("pin") ? 3 :
  e.dataset.id ? 2 : e.classList.contains("room") ? 0 : MINOR.some((k) => e.classList.contains(k)) ? 0.5 : 1;

const ZERO: Rect = { left: 0, top: 0, right: 0, bottom: 0 };
/** The px the labels renderer moved a tag by: the last translate() of its inline transform. */
const MOVED = /translate\((-?[\d.e+-]+)px, ?(-?[\d.e+-]+)px\)/;

/** A tag's screen rect, as getBoundingClientRect gives it, without making the browser lay the page out on every frame (a third
 *  of a frame's time with a building's rooms on screen): the labels renderer only moves tags, so a tag is measured once and its
 *  rect then follows its transform. A tag is measured again when its size changes (text, a class, shown or hidden), and `changed`
 *  is called for one more frame then. */
function tagRects(changed: () => void) {
  // a tag's rect less its move, and its size when measured
  const at = new WeakMap<Element, Rect & { w: number; h: number }>(), watched = new WeakSet<Element>();
  const sizes = new ResizeObserver((entries) => {
    let stale = false;
    for (const e of entries) {
      const a = at.get(e.target), size = e.borderBoxSize[0];
      // off screen the labels renderer hides a tag (no box): it comes back the size it was
      if ((e.target as HTMLElement).style.display === "none") continue;
      if (a && (Math.abs(a.w - size.inlineSize) > 0.5 || Math.abs(a.h - size.blockSize) > 0.5)) at.delete(e.target), (stale = true);
    }
    if (stale) changed();
  });
  return (el: HTMLElement): Rect => {
    const m = MOVED.exec(el.style.transform);
    if (!m) return el.getBoundingClientRect();
    const tx = +m[1], ty = +m[2];
    let a = at.get(el);
    if (!a) {
      const r = el.getBoundingClientRect();
      at.set(el, (a = { left: r.left - tx, top: r.top - ty, right: r.right - tx, bottom: r.bottom - ty, w: el.offsetWidth, h: el.offsetHeight }));
      if (!watched.has(el)) watched.add(el), sizes.observe(el);
    }
    // hidden by a style rule: no box, which getBoundingClientRect gives as all zeros
    return a.w || a.h ? { left: a.left + tx, top: a.top + ty, right: a.right + tx, bottom: a.bottom + ty } : ZERO;
  };
}

/** Codes and places compete for screen space too. Prioritize the pin, then building codes, places, doors and the like, then rooms,
 *  nearer before farther (the labels renderer gives nearer tags a higher z-index). Places stay placeGap
 *  px farther apart (phones). Returns the pass to run after each labels render; `changed` asks for another frame. */
export function tagDeclutter(layer: HTMLElement, placeGap: number, changed: () => void) {
  const rect = tagRects(changed);
  return () => {
    // rank and depth read once per tag, not on every compare of the sort
    const els = [...layer.querySelectorAll<HTMLElement>(".tag[data-id], .tag.poi, .tag.room, .tag.pin")].filter((e) => e.style.display !== "none")
      .map((e) => ({ e, rank: rank(e), z: +e.style.zIndex })).sort((a, b) => b.rank - a.rank || b.z - a.z).map((t) => t.e);
    const keep = apart(els.map((e) => grow(rect(e), e.classList.contains("place") ? Math.max(4, placeGap) : 1)));
    els.forEach((e, i) => {
      const v = keep[i] ? "" : "hidden";
      if (e.style.visibility !== v) e.style.visibility = v;
    });
  };
}
