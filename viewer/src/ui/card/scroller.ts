/** What scrolls a panel: the sheet on a phone, the card beside the map on a desktop. */
export function scroller(of: Element | null): Element | null {
  let e = of;
  while (e && !(/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight)) e = e.parentElement;
  return e;
}
