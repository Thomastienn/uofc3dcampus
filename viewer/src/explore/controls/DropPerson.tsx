import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { Footprints } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { size } from "../../ui/Header";
import { actions } from "../../ui/store";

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
    <Card className="ui-tools" padding={1} elevation="med">
      <Button className="drop-start" size={size} variant="ghost" label="Explore 3D" icon={<Footprints size={16} />}
        tooltip="Click to walk around, or drag onto the map to pick a spot"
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
        onClick={(e) => { if (!moved.current || !e.detail) actions.setExplore(true); }} />
    </Card>
    {point && <HStack className="tag pin drop-preview" style={{ left: point.x, top: point.y }}>
      <Footprints size={16} />
      {point.label}
    </HStack>}
  </>;
}
