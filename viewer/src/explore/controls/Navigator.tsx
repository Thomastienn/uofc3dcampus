import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Maximize2, Minus, Plus, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { size } from "../../ui/Header";
import { isDark, ui } from "../../ui/store";
import type { Explorer } from "../explore";

export type Panel = "help" | "teleport" | "levels" | "near" | "floor" | "campus" | null;

/** A button's step, and how far a press may slip before it moves the map instead of picking. */
const STEP = 1.6, SLIP = 5;

/** The small map beside the walk, and the large one it opens: drag to move, wheel, pinch or buttons to zoom, press to go. */
export function Navigator({ game, panel, set }: { game: Explorer; panel: Panel; set(p: Panel): void }) {
  const full = panel === "floor" || panel === "campus", overview = panel === "campus";
  const canvas = useRef<HTMLCanvasElement | null>(null), held = useRef(new Map<number, { x: number; y: number }>()), moved = useRef(false);
  const [name, setName] = useState<string>();
  const attach = useCallback((el: HTMLCanvasElement | null) => { canvas.current = el; game.minimap(el, overview); }, [game.minimap, overview]);
  const expand = () => set(game.indoor ? "floor" : "campus");
  const share = (x: number, y: number) => {
    const r = canvas.current!.getBoundingClientRect();
    return [(x - r.left) / r.width, (y - r.top) / r.height] as const;
  };
  useEffect(() => setName(undefined), [panel]);
  const dark = useSyncExternalStore(ui.subscribe, () => isDark(ui.get()));
  useEffect(() => game.chart()?.again(), [dark]); // a walker who stands still draws no frame
  useEffect(() => { // React's own wheel listener cannot stop a trackpad pinch from zooming the page
    const el = canvas.current!;
    function wheel(e: WheelEvent) {
      e.preventDefault();
      game.chart()?.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), ...share(e.clientX, e.clientY));
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  function move(e: React.PointerEvent) {
    if (!full) return;
    const map = game.chart(), was = held.current.get(e.pointerId), now = { x: e.clientX, y: e.clientY };
    if (!was) return setName(map?.point(...share(now.x, now.y)));
    const other = [...held.current].find(([id]) => id !== e.pointerId)?.[1];
    if (!moved.current && !other && Math.hypot(now.x - was.x, now.y - was.y) < SLIP) return;
    moved.current = true;
    held.current.set(e.pointerId, now);
    if (!other) return map?.pan(now.x - was.x, now.y - was.y);
    map?.pan((now.x - was.x) / 2, (now.y - was.y) / 2);
    map?.zoom(Math.hypot(now.x - other.x, now.y - other.y) / (Math.hypot(was.x - other.x, was.y - other.y) || 1),
      ...share((now.x + other.x) / 2, (now.y + other.y) / 2));
  }
  const hint = overview ? "Pick a building to enter or a path to stand on." : "Pick a room or hallway to go there.";
  return <Card className={full ? "explore-atlas" : "explore-map"} padding={full ? 2 : 1} elevation={full ? "high" : "med"}>
    <VStack gap={1}>
      {full && <HStack vAlign="center" hAlign="between" gap={1}>
        {game.indoor ? <HStack gap={1}>
          <Button label={`${game.indoor.id} · ${game.indoor.level}`} size={size} variant={overview ? "ghost" : "primary"} onClick={() => set("floor")} />
          <Button label="Campus" size={size} variant={overview ? "primary" : "ghost"} onClick={() => set("campus")} />
        </HStack> : <Text weight="bold">Main campus</Text>}
        <IconButton size={size} label="Close teleport map" icon={<X size={18} />} variant="ghost" onClick={() => set(null)} />
      </HStack>}
      <canvas ref={attach} role={full ? "img" : "button"} tabIndex={full ? undefined : 0}
        aria-label={full ? "Teleport map, north up" : "Expand teleport map"}
        onKeyDown={(e) => { if (!full && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); expand(); } }}
        onPointerDown={(e) => {
          if (!full) return;
          if (!held.current.size) moved.current = false;
          held.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={move}
        onLostPointerCapture={(e) => held.current.delete(e.pointerId)}
        onPointerLeave={() => { if (full) setName(game.chart()?.point()); }}
        onClick={(e) => {
          if (!full) return expand();
          if (moved.current) return;
          game.pick(...share(e.clientX, e.clientY));
          set(null);
        }} />
      {full ? <Text type="supporting" color={name ? "primary" : "secondary"} weight={name ? "bold" : undefined} maxLines={1}>{name || hint}</Text>
        : <Maximize2 className="explore-expand" size={22} />}
    </VStack>
    <Card className="explore-zoom" elevation="low" padding={0}>
      <VStack gap={0}>
        <IconButton size={full ? size : "sm"} variant="ghost" label="Zoom map in" icon={<Plus size={16} />} onClick={() => game.chart()?.zoom(STEP)} />
        <IconButton size={full ? size : "sm"} variant="ghost" label="Zoom map out" icon={<Minus size={16} />} onClick={() => game.chart()?.zoom(1 / STEP)} />
      </VStack>
    </Card>
  </Card>;
}
