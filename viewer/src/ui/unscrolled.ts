// An iPhone's keyboard slides the page up, and iOS 26 can leave it there once the keyboard is gone: the overlay looks in place,
// but taps land where it was before (https://bugs.webkit.org/show_bug.cgi?id=297779). Nothing here scrolls the page, so its top is always right.

/** Puts the page back at its top whenever it has slid and no field is in use. */
export function keepUnscrolled(page: Window) {
  const view = page.visualViewport;
  if (!view) return;
  const check = () => page.requestAnimationFrame(() => { // the next field has the focus by then
    if (page.document.activeElement?.matches("input, textarea, select") || view.scale !== 1) return;
    if (page.scrollY || view.offsetTop) page.scrollTo(0, 0);
  });
  page.document.addEventListener("focusout", check);
  page.addEventListener("scroll", check);
  view.addEventListener("resize", check);
  view.addEventListener("scroll", check);
}
