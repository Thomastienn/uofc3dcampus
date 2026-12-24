import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Maximize2, Minus, Plus, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { size } from "../../ui/Header";
import type { Explorer } from "../explore";
import { useMapTouch } from "./mapTouch";

export type Panel = "help" | "teleport" | "levels" | "near" | "floor" | "campus" | null;

/** A button's step. */
export const STEP = 1.6;

/** The small map beside the walk, and the large one it opens: drag to move, wheel, pinch or buttons to zoom, press to go. */
export function Navigator({ game, panel, set }: { game: Explorer; panel: Panel; set(p: Panel): void }) {
  const full = panel === "floor" || panel === "campus", overview = panel === "campus";
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [name, setName] = useState<string>();
  const attach = useCallback((el: HTMLCanvasElement | null) => { canvas.current = el; game.minimap(el, overview); }, [game.minimap, overview]);
  const expand = () => set(game.indoor ? "floor" : "campus");
  useEffect(() => setName(undefined), [panel]);
  const touched = useMapTouch(canvas, game.chart, (u, v) => { game.pick(u, v); set(null); }, setName);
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
        {...(full ? touched : { onClick: expand })} />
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
