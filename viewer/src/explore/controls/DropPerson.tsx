import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useRef, useState } from "react";
import { actions } from "../../ui/store";

function Person() {
  return <svg className="drop-person" width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
    <circle cx="18" cy="18" r="18" fill="var(--color-accent)" />
    <circle cx="18" cy="9" r="3.3" fill="currentColor" />
    <path d="M10 15.5 18 16 26 15.5 M18 16V21 L14 28 M18 21 22 28" fill="none"
      stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

/** Capture keeps the map still and supports touch without native drag ghosts. */
export function DropPerson() {
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const moved = useRef(false);
  const [point, setPoint] = useState<{ x: number; y: number; label: string } | null>(null);
  function cancel() {
    start.current = null;
    setPoint(null);
  }
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key !== "Escape" || !start.current) return;
      e.stopPropagation();
      moved.current = true;
      cancel();
    }
    addEventListener("keydown", escape, true);
    addEventListener("blur", cancel);
    return () => { removeEventListener("keydown", escape, true); removeEventListener("blur", cancel); };
  }, []);
  return <>
    <button className="drop-start" aria-label="Explore 3D" type="button"
      onPointerDown={(e) => {
        if (e.button !== 0 || start.current) return;
        start.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        moved.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const at = start.current;
        if (!at || at.id !== e.pointerId) return;
        const x = e.clientX, y = e.clientY;
        if (!moved.current && Math.hypot(x - at.x, y - at.y) < 5) return;
        moved.current = true;
        const el = document.elementFromPoint(x, y);
        const code = el?.closest<HTMLElement>(".tag[data-id]")?.dataset.id;
        setPoint({ x, y, label: code ? "Enter " + code : el?.closest(".labels") ? "Drop here" : "Cancel" });
      }}
      onLostPointerCapture={(e) => { if (start.current?.id === e.pointerId) cancel(); }}
      onPointerUp={(e) => {
        if (start.current?.id !== e.pointerId) return;
        cancel();
        if (moved.current) actions.setExplore(true, e.nativeEvent);
      }}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => { if (!moved.current || !e.detail) actions.setExplore(true); }}>
      <Person />
      <VStack gap={0} hAlign="start">
        <Text weight="bold">Explore 3D</Text>
        <Text type="supporting" color="secondary">Drag to place</Text>
      </VStack>
    </button>
    {point && <VStack gap={1} hAlign="center" className="drop-preview" style={{ left: point.x, top: point.y }}>
      <Text weight="bold">{point.label}</Text>
      <Person />
    </VStack>}
  </>;
}
