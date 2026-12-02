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
