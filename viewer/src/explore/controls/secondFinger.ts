/** How far (px) a finger may move and still tap: further, it scrolls a list. */
const SLIP = 10;

/** A browser sends no click for a tap made while another finger is down, so no button worked with a thumb on the joystick: gives such a tap its click. Returns what stops it. */
export function secondFinger(page: EventTarget = window): () => void {
  /** More than one finger was down since the screen was last let go. */
  let many = false;
  /** Where each finger came down: the numbers, as iOS may move the Touch itself along. */
  const from = new Map<number, [x: number, y: number]>();
  const down = (e: Event) => {
    many ||= (e as TouchEvent).touches.length > 1;
    for (const t of (e as TouchEvent).changedTouches) from.set(t.identifier, [t.clientX, t.clientY]);
  };
  const up = (e: Event) => {
    const { touches, changedTouches } = e as TouchEvent;
    if (many && e.type === "touchend") for (const t of changedTouches) {
      const button = (t.target as Element).closest("button"), at = from.get(t.identifier);
      if (!button || !at || Math.hypot(t.clientX - at[0], t.clientY - at[1]) > SLIP) continue;
      e.preventDefault(); // a browser that does send a click must not make it two
      button.click();
    }
    if (!touches.length) (many = false), from.clear();
  };
  page.addEventListener("touchstart", down, { passive: true });
  for (const t of ["touchend", "touchcancel"]) page.addEventListener(t, up, { passive: false });
  return () => {
    page.removeEventListener("touchstart", down);
    for (const t of ["touchend", "touchcancel"]) page.removeEventListener(t, up);
  };
}
