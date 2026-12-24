import { useEffect, useRef } from "react";
import type { NorthMap } from "../minimap";

/** How far a press may slip before it moves the map instead of picking. */
const SLIP = 5;

/** The hand on a map's canvas: drag to move, wheel or pinch to zoom, press to pick at a share of its width and height. The handlers are for a
 *  large map; the wheel zooms a small one too. `hover`: the name under a mouse. */
export function useMapTouch(canvas: React.RefObject<HTMLCanvasElement | null>, chart: () => NorthMap | null, pick: (u: number, v: number) => void, hover?: (name?: string) => void) {
  const held = useRef(new Map<number, { x: number; y: number }>()), moved = useRef(false);
  const share = (x: number, y: number) => {
    const r = canvas.current!.getBoundingClientRect();
    return [(x - r.left) / r.width, (y - r.top) / r.height] as const;
  };
  useEffect(() => { // React's own wheel listener cannot stop a trackpad pinch from zooming the page
    const el = canvas.current!;
    function wheel(e: WheelEvent) {
      e.preventDefault();
      chart()?.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), ...share(e.clientX, e.clientY));
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);
  return {
    onPointerDown(e: React.PointerEvent) {
      if (!held.current.size) moved.current = false;
      held.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e: React.PointerEvent) {
      const map = chart(), was = held.current.get(e.pointerId), now = { x: e.clientX, y: e.clientY };
      if (!was) return hover?.(map?.point(...share(now.x, now.y)));
      const other = [...held.current].find(([id]) => id !== e.pointerId)?.[1];
      if (!moved.current && !other && Math.hypot(now.x - was.x, now.y - was.y) < SLIP) return;
      moved.current = true;
      held.current.set(e.pointerId, now);
      if (!other) return map?.pan(now.x - was.x, now.y - was.y);
      map?.pan((now.x - was.x) / 2, (now.y - was.y) / 2);
      map?.zoom(Math.hypot(now.x - other.x, now.y - other.y) / (Math.hypot(was.x - other.x, was.y - other.y) || 1),
        ...share((now.x + other.x) / 2, (now.y + other.y) / 2));
    },
    onLostPointerCapture: (e: React.PointerEvent) => void held.current.delete(e.pointerId),
    onPointerLeave: () => hover?.(chart()?.point()),
    onClick(e: React.MouseEvent) {
      if (!moved.current) pick(...share(e.clientX, e.clientY));
    },
  };
}
