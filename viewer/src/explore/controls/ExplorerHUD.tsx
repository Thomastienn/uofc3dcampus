import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowBigUp, Award, Check, ChevronUp, DoorOpen, Eye, Footprints, Layers, Map, MapPin, Maximize2, RotateCcw, Search, Sun, Trees, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Ghost, Maximize, Minimize } from "lucide-react";
import { TIMES, SEASONS, type Clock } from "../../life/clock";
import { actions } from "../../ui/store";
import { size, touch } from "../../ui/Header";
import { hasScene, rooms, type Explorer } from "../explore";
import { Teleport } from "./Teleport";

function Joystick({ game }: { game: Explorer }) {
  const id = useRef<number | null>(null);
  function move(e: React.PointerEvent<SVGSVGElement>) {
    if (e.pointerId !== id.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) / (r.width * 0.33);
    const z = (e.clientY - r.top - r.height / 2) / (r.height * 0.33);
    const n = Math.max(1, Math.hypot(x, z));
    game.stick(x / n, z / n);
    e.currentTarget.lastElementChild?.setAttribute("transform", `translate(${33*x/n} ${33*z/n})`);
  }
  return <svg role="img" aria-label="Move joystick, push to the edge to run" className="explore-stick" viewBox="-50 -50 100 100"
    onPointerDown={(e) => {
      if (id.current !== null) return;
      id.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      move(e);
    }}
    onPointerMove={move}
    onLostPointerCapture={(e) => {
      if (e.pointerId !== id.current) return;
      id.current = null;
      game.stick(0, 0);
      e.currentTarget.lastElementChild?.removeAttribute("transform");
    }}>
    <circle r="48" fill="var(--color-background-card)" fillOpacity=".78" stroke="var(--color-background-card)" strokeWidth="2" />
    <path d="M-4 -35L0 -39L4 -35 M-4 35L0 39L4 35 M35 -4L39 0L35 4 M-35 -4L-39 0L-35 4"
      fill="none" stroke="var(--color-text-primary)" strokeWidth="2" strokeLinecap="round" />
    <circle r="17" fill="var(--color-accent)" stroke="var(--color-background-card)" strokeWidth="2" />
  </svg>;
}

function Guide({ game }: { game: Explorer }) {
  const { count, total, goal, distance, found } = game.progress;
  if (!total) return null;
  return <Card className="explore-guide" padding={3} elevation="med">
    <HStack gap={3} vAlign="center">
      {found ? <Check size={20} /> : goal ? <MapPin size={20} color="var(--color-accent)" /> : <Award size={20} />}
      <VStack gap={0.5}>
        <Text type="supporting" color="secondary" hasTabularNumbers>Art hunt · {count} of {total} found</Text>
        <Text weight="bold" hasTabularNumbers>{found || (goal ? `${goal.name} · ${distance} m` : "All sculptures found")}</Text>
      </VStack>
      {!goal && <IconButton label="Play again" size={size} variant="ghost" icon={<RotateCcw size={18} />} onClick={game.restart} />}
    </HStack>
  </Card>;
}

function Lighting({ game, clock }: { game: Explorer; clock: Clock }) {
  return (
    <VStack gap={3}>
      <Text weight="bold">Scene lighting</Text>
      <HStack gap={1} wrap="wrap">
        {(Object.keys(TIMES) as (keyof typeof TIMES)[]).map((time) =>
          <Button key={time} size={size} label={TIMES[time]} variant={time === clock.time ? "primary" : "secondary"}
            onClick={() => game.light({ ...clock, time })} />)}
      </HStack>
      <Text weight="bold">Season</Text>
      <HStack gap={1} wrap="wrap">
        {(Object.keys(SEASONS) as (keyof typeof SEASONS)[]).map((season) =>
          <Button key={season} size={size} label={SEASONS[season]} variant={season === clock.season ? "primary" : "secondary"}
            onClick={() => game.light({ ...clock, season })} />)}
      </HStack>
      <Text type="supporting" color="secondary">Your map settings return when you leave Explore.</Text>
    </VStack>
  );
}

type Panel = "teleport" | "lighting" | "levels" | "floor" | "campus" | null;

function Navigator({ game, panel, set }: { game: Explorer; panel: Panel; set(p: Panel): void }) {
  const full = panel === "floor" || panel === "campus", overview = panel === "campus";
  const attach = useCallback((el: HTMLCanvasElement | null) => game.minimap(el, overview), [game.minimap, overview]);
  const expand = () => set(game.indoor ? "floor" : "campus");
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
        onClick={(e) => {
          if (!full) return expand();
          const rect = e.currentTarget.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          game.pick((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
          set(null);
        }} />
      {full ? <Text type="supporting" color="secondary">{overview ? "Pick a building to enter or a path to teleport." : "Pick a room or hallway to teleport."}</Text>
        : <Maximize2 className="explore-expand" size={22} />}
    </VStack>
  </Card>;
}

export function ExplorerHUD({ game, clock, scenery, narrow }: { game: Explorer; clock: Clock; scenery: boolean; narrow: boolean }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [minimal, setMinimal] = useState(false);
  const mobile = touch || narrow;
  const { indoor, room, ahead } = game;
  const scene = indoor && hasScene(indoor.id) ? indoor.id : null;
  const view = game.first ? "Third-person view" : "First-person view";
  const close = () => setPanel(null);
  const open = (name: Panel) => setPanel(panel === name ? null : name);
  useEffect(() => {
    if (!panel) return;
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") { e.stopPropagation(); setPanel(null); }
    }
    function dismiss(e: PointerEvent) {
      if (!(e.target as Element).closest(".explore-panel, .explore-atlas, .explore-nav, .explore-tools, .explore-title")) setPanel(null);
    }
    addEventListener("keydown", escape, true);
    addEventListener("pointerdown", dismiss);
    return () => { removeEventListener("keydown", escape, true); removeEventListener("pointerdown", dismiss); };
  }, [panel]);
  if (minimal) return <Card className="explore-tools" padding={1} elevation="med">
    <IconButton label="Show Explore controls" size={size} variant="ghost" icon={<Minimize size={18} />} onClick={() => setMinimal(false)} />
  </Card>;
  return <>
    <HStack className="explore-nav" gap={2} vAlign="center">
      <Card elevation="med" padding={0}>
        <Button size={size} variant="ghost" label="Map" icon={<Map size={18} />} onClick={() => actions.setExplore(false)} />
      </Card>
      <Button size={size} elevation="med" variant="primary" label="Teleport"
        icon={panel === "teleport" ? <X size={18} /> : <Search size={18} />} isLoading={!!game.opening}
        onClick={() => open("teleport")} />
    </HStack>
    <Card className="explore-tools" elevation="med" padding={0.5}>
      <HStack gap={0.5}>
        <IconButton label={game.phasing ? "Turn off pass-through and reset" : "Walk through walls"}
          tooltip={game.phasing ? "Pass-through on · turn off and reset" : "Walk through walls"} size={size}
          variant={game.phasing ? "primary" : "ghost"} icon={<Ghost size={18} />} onClick={game.togglePhase} />
        {!room && scenery && <IconButton label="Time and season" tooltip="Time and season" size={size} variant="ghost"
          icon={<Sun size={18} />} onClick={() => open("lighting")} />}
        <IconButton label={view} tooltip={view} size={size} variant="ghost" icon={game.first ? <Footprints size={18} /> : <Eye size={18} />} onClick={game.toggle} />
        <IconButton label="Back to start" tooltip="Back to start" size={size} variant="ghost" icon={<RotateCcw size={18} />} onClick={game.home} />
        <IconButton label="Hide Explore controls" tooltip="Hide controls" size={size} variant="ghost" icon={<Maximize size={18} />}
          onClick={() => { close(); setMinimal(true); }} />
      </HStack>
    </Card>
    {(room || indoor) && (
      <Card className="explore-title" elevation="med" padding={2}>
        <VStack gap={1}>
          <Text weight="bold">{room ? rooms[room] : mobile ? indoor?.id : indoor?.name}</Text>
          {room && <Text type="supporting" color="secondary">Photo-based interpretation</Text>}
          {indoor?.label && <Text type="supporting" color="secondary">Arrival · {indoor.id} {indoor.label}</Text>}
          <HStack vAlign="center" gap={1} wrap="wrap">
            {indoor && <Button label={`Floor ${indoor.level}`} size={size} icon={<Layers size={16} />} onClick={() => open("levels")} />}
            {scene && <Button label="Photo scene" size={size} icon={<Camera size={16} />} onClick={() => { close(); game.enter(scene); }} />}
            {room && <Button label="Floor plan" size={size} icon={<Layers size={16} />} onClick={() => { close(); game.building(room); }} />}
            <Button label="Outside" size={size} variant="ghost" icon={<Trees size={16} />} onClick={() => { close(); game.enter(null); }} />
          </HStack>
        </VStack>
      </Card>
    )}
    {!room && <Navigator game={game} panel={panel} set={setPanel} />}
    {!indoor && !room && !game.first && <Guide game={game} />}
    {!panel && game.first && <VStack className="explore-forward" hAlign="center" gap={3}>
      {ahead && <Button size={size} label={`Enter ${ahead}`} variant="secondary" elevation="med" icon={<DoorOpen size={16} />} onClick={() => game.building(ahead)} />}
      <Card elevation="med" padding={0} className="explore-step">
        <IconButton label="Move forward" size="lg" variant="ghost" icon={<ChevronUp size={26} strokeWidth={3} />} onClick={game.forward} />
      </Card>
    </VStack>}
    {mobile ? <>
      <Joystick game={game} />
      {!game.first && <VStack className="explore-jump">
        <Card elevation="med" padding={0}>
          <Button label="Jump" variant="ghost" size="lg" icon={<ArrowBigUp size={20} />} onClick={game.jump} />
        </Card>
      </VStack>}
    </> : (
      <Card className="explore-keys" padding={2} elevation="med">
        <HStack vAlign="center" gap={3}>
          <Text><kbd>Click</kbd> Move</Text>
          <Text><kbd>Drag</kbd> Look</Text>
          <Text><kbd>WASD</kbd> Walk</Text>
          <Text><kbd>Scroll</kbd> Zoom</Text>
        </HStack>
      </Card>
    )}
    {game.failed && <Card className="explore-error" elevation="med" padding={3}>
      <HStack gap={2} vAlign="center">
        <Text>Interior unavailable. Check your connection and try again.</Text>
        <IconButton label="Dismiss error" size={size} variant="ghost" icon={<X size={18} />} onClick={game.dismissError} />
      </HStack>
    </Card>}
    {(panel === "teleport" || panel === "lighting" || panel === "levels") && <Card className={`explore-panel explore-${panel}`} padding={3} elevation="high">
      {panel === "lighting" ? <Lighting game={game} clock={clock} /> :
        panel === "teleport" ? <Teleport game={game} close={close} /> :
          <VStack gap={2}>
            <Text weight="bold">{indoor?.name}</Text>
            <HStack gap={1} wrap="wrap">
              {indoor?.floors.map((f) =>
                <Button key={f.id} size="lg" label={f.level} variant={f.id === indoor.floor ? "primary" : "secondary"}
                  onClick={() => { close(); if (f.id !== indoor.floor) game.level(f.id); }} />)}
            </HStack>
          </VStack>}
    </Card>}
  </>;
}
