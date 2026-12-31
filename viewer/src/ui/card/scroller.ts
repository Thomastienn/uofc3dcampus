/** What scrolls a panel: the sheet on a phone, the card beside the map on a desktop. */
export function scroller(of: Element | null): Element | null {
  let e = of;
  while (e && !(/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight)) e = e.parentElement;
  return e;
}

/** What has to show under a line that was just opened (px): about two rows. */
const SHOWS = 96;
/** A tap on a section's line at the edge of what shows would seem to do nothing: what it opened comes into view, at most until the line is at the top. */
export function toOpened({ target }: { target: EventTarget }) {
  const line = (target as Element).closest("[aria-controls][aria-expanded]:not([aria-haspopup])");
  if (line) requestAnimationFrame(() => {
    const by = line.ariaExpanded === "true" && scroller(line), what = document.getElementById(line.getAttribute("aria-controls")!);
    if (!by || !what) return;
    const box = by.getBoundingClientRect(), at = line.getBoundingClientRect(), end = Math.min(box.bottom, innerHeight), more = what.getBoundingClientRect().bottom - end;
    if (more > 0 && end - at.bottom < SHOWS) by.scrollBy({ top: Math.min(more, at.top - Math.max(box.top, 0)) });
  });
}

/** The ref of a row of chips, which scrolls sideways on a phone: it starts at the one picked. */
export function toPicked(row: HTMLElement | null) {
  const on = row?.querySelector('[aria-pressed="true"]');
  if (row && on) row.scrollLeft = on.getBoundingClientRect().left - row.getBoundingClientRect().left - 16;
}
