/** What scrolls a panel: the sheet on a phone, the card beside the map on a desktop. */
export function scroller(of: Element | null): Element | null {
  let e = of;
  while (e && !(/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight)) e = e.parentElement;
  return e;
}

/** The ref of a row of chips, which scrolls sideways on a phone: it starts at the one picked. */
export function toPicked(row: HTMLElement | null) {
  const on = row?.querySelector('[aria-pressed="true"]');
  if (row && on) row.scrollLeft = on.getBoundingClientRect().left - row.getBoundingClientRect().left - 16;
}
