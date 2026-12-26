/** A browser sends no click for a tap made while another finger is down, so no button worked with a thumb on the joystick: gives such a tap its click. Returns what stops it. */
export function secondFinger(page: EventTarget = window): () => void {
  /** More than one finger was down since the screen was last let go. */
  let many = false;
  const down = (e: Event) => { many ||= (e as TouchEvent).touches.length > 1; };
  const up = (e: Event) => {
    const { touches, changedTouches } = e as TouchEvent;
    if (many && e.type === "touchend") for (const t of changedTouches) {
      const button = (t.target as Element).closest("button");
      if (!button?.contains(document.elementFromPoint(t.clientX, t.clientY))) continue; // slid off it
      e.preventDefault(); // a browser that does send a click must not make it two
      button.click();
    }
    if (!touches.length) many = false;
  };
  page.addEventListener("touchstart", down, { passive: true });
  for (const t of ["touchend", "touchcancel"]) page.addEventListener(t, up, { passive: false });
  return () => {
    page.removeEventListener("touchstart", down);
    for (const t of ["touchend", "touchcancel"]) page.removeEventListener(t, up);
  };
}
