import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowBigUp, Award, BookOpen, Check, Coffee, DoorOpen, Eye, Footprints, Landmark, Map, MapPin, RotateCcw, Sun, Trees, X } from "lucide-react";
import { useRef, useState } from "react";
import type { Clock } from "../life/clock";
import { TIMES, SEASONS } from "../life/clock";
import { actions } from "../ui/store";
import { size, touch } from "../ui/Header";
import { rooms, type Explorer } from "./explore";
import type { Interior } from "./rooms/visit";

const icons = { TFDL: BookOpen, ENG: Landmark, MSC: Coffee };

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

export function ExplorerHUD({ game, clock, scenery, narrow }: { game: Explorer; clock: Clock; scenery: boolean; narrow: boolean }) {
  const [panel, setPanel] = useState<"visits" | "lighting" | null>(null);
  const mobile = touch || narrow;
  const go = (id: Interior | null) => { setPanel(null); game.enter(id); };
  const view = game.first ? "Third-person view" : "First-person view";
  return <>
    <HStack className="explore-nav" gap={2} vAlign="center">
      <Card elevation="med" padding={0}>
        <Button size={size} variant="ghost" label="Map" icon={<Map size={18} />} onClick={() => actions.setExplore(false)} />
      </Card>
      <Button size={size} elevation="med" variant="primary" label={game.room ? "Places" : "Interiors"}
        icon={panel === "visits" ? <X size={18} /> : <DoorOpen size={18} />} isLoading={game.loading}
        onClick={() => setPanel(panel === "visits" ? null : "visits")} />
    </HStack>
    <Card className="explore-tools" elevation="med" padding={0.5}>
      <HStack gap={0.5}>
        {!game.room && scenery && <IconButton label="Time and season" tooltip="Time and season" size={size} variant="ghost"
          icon={<Sun size={18} />} onClick={() => setPanel(panel === "lighting" ? null : "lighting")} />}
        <IconButton label={view} tooltip={view} size={size} variant="ghost" icon={game.first ? <Footprints size={18} /> : <Eye size={18} />} onClick={game.toggle} />
        <IconButton label="Back to start" tooltip="Back to start" size={size} variant="ghost" icon={<RotateCcw size={18} />} onClick={game.home} />
      </HStack>
    </Card>
    {game.room ? (
      <Card className="explore-title" elevation="med" padding={2}>
        <HStack gap={2} vAlign="center">
          <VStack>
            <Text weight="bold">{rooms[game.room]}</Text>
            <Text type="supporting" color="secondary">Photo-based interpretation</Text>
          </VStack>
          <Button label="Outside" size={size} icon={<Trees size={18} />} onClick={() => go(null)} />
        </HStack>
      </Card>
    ) : <>
      <canvas className="explore-map" role="img" aria-label="Campus minimap, north up, centred on your character" ref={game.minimap} />
      <Guide game={game} />
    </>}
    {mobile ? <>
      <Joystick game={game} />
      <VStack className="explore-jump">
        <Card elevation="med" padding={0}>
          <Button label="Jump" variant="ghost" size="lg" icon={<ArrowBigUp size={20} />} onClick={game.jump} />
        </Card>
      </VStack>
    </> : (
      <Card className="explore-keys" padding={3} elevation="med">
        <HStack vAlign="center" gap={3}>
          <Text><kbd>WASD</kbd> Move</Text>
          <Text><kbd>Shift</kbd> Run</Text>
          <Text><kbd>Space</kbd> Jump</Text>
          <Text><kbd>Drag</kbd> Look</Text>
          <Text><kbd>V</kbd> View</Text>
        </HStack>
      </Card>
    )}
    {game.failed && <Card className="explore-error" elevation="med" padding={3}><Text>Interior unavailable. Check your connection and try again.</Text></Card>}
    {panel && <Card className={`explore-panel explore-${panel}`} padding={4} elevation="high">
      {panel === "lighting" ? <Lighting game={game} clock={clock} /> :
        <VStack gap={2}>
          <Text weight="bold" type="large">Visit a space</Text>
          <Text color="secondary">These scenes interpret campus photos. Use the map for actual floor plans.</Text>
          {(Object.keys(rooms) as Interior[]).map((code) => {
            const Icon = icons[code];
            return <Button key={code} label={rooms[code]} size={size} icon={<Icon size={18} />} onClick={() => go(code)} />;
          })}
          {game.room && <Button label="Back outside" icon={<Trees size={18} />} size={size} onClick={() => go(null)} />}
        </VStack>}
    </Card>}
  </>;
}
