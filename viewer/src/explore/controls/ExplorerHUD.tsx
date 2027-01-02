import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Kbd } from "@astryxdesign/core/Kbd";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowLeft, CircleQuestionMark, DoorOpen, Footprints, Maximize, Minimize, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { actions } from "../../ui/store";
import { size, touch } from "../../ui/Header";
import type { Explorer } from "../explore";
import { RUN } from "../motion";
import { Arrival } from "./Arrival";
import { Help } from "./Help";
import { Navigator, type Panel } from "./Navigator";
import { boot } from "../../first/boot";
import { secondFinger } from "./secondFinger";
import { Teleport } from "./Teleport";
import { Nearest, Where } from "./Where";

/** How far the knob goes from the middle, in hundredths of the dish: it stays clear of the rim. */
const REACH = 26;

function Joystick({ game }: { game: Explorer }) {
  const id = useRef<number | null>(null), { stick } = game;
  useEffect(() => () => stick(0, 0), []); // hidden while held: nobody is left to let go
  function move(e: React.PointerEvent<SVGSVGElement>) {
    if (e.pointerId !== id.current) return;
    const svg = e.currentTarget, r = svg.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) / (r.width * REACH / 100);
    const z = (e.clientY - r.top - r.height / 2) / (r.height * REACH / 100);
    const n = Math.max(1, Math.hypot(x, z)), push = Math.hypot(x / n, z / n);
    game.stick(x / n, z / n);
    svg.dataset.pace = push > RUN ? "run" : "walk";
    const [way, knob] = [...svg.children].slice(-2) as SVGElement[];
    way.style.transform = `rotate(${Math.atan2(z, x)}rad)`;
    way.style.strokeOpacity = `${Math.min(1, 4 * push)}`; // a thumb resting in the middle points nowhere
    knob.style.transform = `translate(${REACH * x / n}px, ${REACH * z / n}px)`;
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
      delete e.currentTarget.dataset.pace;
      (e.currentTarget.lastElementChild as SVGElement).style.transform = "";
    }}>
    {/* a gradient, as Safari draws no CSS shadow on a part of an SVG */}
    <radialGradient id="stick-shade">
      <stop offset=".72" stopColor="var(--color-on-light)" stopOpacity=".3" />
      <stop offset="1" stopColor="var(--color-on-light)" stopOpacity="0" />
    </radialGradient>
    <circle r="48" fill="var(--color-background-card)" fillOpacity=".6" stroke="var(--color-border-emphasized)" />
    <path className="stick-marks" d="M-3.5 -32L0 -36L3.5 -32Z M-3.5 32L0 36L3.5 32Z M32 -3.5L36 0L32 3.5Z M-32 -3.5L-36 0L-32 3.5Z" />
    <circle className="stick-way" r="47" pathLength="360" />
    <g className="stick-knob">
      <circle cy="1.5" r="23" fill="url(#stick-shade)" stroke="none" />
      <circle r="18" />
      <Footprints x="-8.5" y="-8.5" size={17} />
    </g>
  </svg>;
}

export function ExplorerHUD({ game, narrow }: { game: Explorer; narrow: boolean }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [minimal, setMinimal] = useState(false);
  const mobile = touch || narrow;
  const { indoor, ahead, above, looking } = game;
  useEffect(() => (boot.drop(), secondFinger()), []);
  /** The first time the mouse is taken, for as long as it takes to read. */
  const [hint, setHint] = useState<"new" | "shown" | "old">("new");
  useEffect(() => { if (looking) setHint((h) => (h === "new" ? "shown" : h)); }, [looking]);
  useEffect(() => {
    if (hint !== "shown") return;
    const t = setTimeout(setHint, 5000, "old");
    return () => clearTimeout(t);
  }, [hint]);
  /** The floor whose elevator the walker stands in, and the one they just rode to. */
  const lift = indoor && game.here?.name.startsWith("Elevator") ? indoor.floor : null, rode = useRef<string | null>(null);
  useEffect(() => {
    if (!lift) return;
    if (rode.current !== lift) setPanel("levels");
    rode.current = null;
    return () => setPanel((p) => (p === "levels" ? null : p));
  }, [lift]);
  const close = () => setPanel(null);
  const open = (name: Panel) => setPanel(panel === name ? null : name);
  useEffect(() => {
    if (!panel) return;
    document.exitPointerLock?.();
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
  const sky = above && <Text key={above} className="explore-sky" type="supporting">{above}</Text>;
  if (minimal) return <><Arrival key="arrival" at={indoor} />{sky}<Card className="explore-tools" padding={1} elevation="med">
    <IconButton label="Show Explore controls" size={size} variant="ghost" icon={<Minimize size={18} />} onClick={() => setMinimal(false)} />
  </Card></>;
  return <>
    <HStack className="explore-nav" gap={2} vAlign="center">
      <Button size={size} className="ui-pill" label="Back to map" icon={<ArrowLeft size={18} />} onClick={() => actions.setExplore(false)} />
      <Button size={size} elevation="med" variant="primary" label="Teleport"
        icon={panel === "teleport" ? <X size={18} /> : <Search size={18} />} isLoading={!!game.opening}
        onClick={() => open("teleport")} />
    </HStack>
    <Card className="explore-tools" elevation="med" padding={0.5}>
      <HStack gap={0.5}>
        {!mobile && <IconButton label="How to move" tooltip="How to move" size={size} variant="ghost"
          icon={<CircleQuestionMark size={18} />} onClick={() => open("help")} />}
        <IconButton label="Hide Explore controls" tooltip="Hide controls" size={size} variant="ghost" icon={<Maximize size={18} />}
          onClick={() => { close(); setMinimal(true); }} />
      </HStack>
    </Card>
    <Arrival key="arrival" at={indoor} />
    {sky}
    {indoor && <Where game={game} indoor={indoor} open={open} />}
    <Navigator game={game} panel={panel} set={setPanel} />
    {!panel && ahead && <Button className="explore-enter" size="lg" label={`Enter ${ahead}`} variant="primary" elevation="high"
      icon={<DoorOpen size={18} />} onClick={() => game.building(ahead)} />}
    {mobile && <Joystick game={game} />}
    {hint === "shown" && looking && <Card className="explore-hint" elevation="med" padding={2}>
      <Text role="status">The mouse looks around. <Kbd keys="esc" /> frees it.</Text>
    </Card>}
    {game.failed && <Card className="explore-error" elevation="med" padding={3}>
      <HStack gap={2} vAlign="center">
        <Text>Interior unavailable. Check your connection and try again.</Text>
        <IconButton label="Dismiss error" size={size} variant="ghost" icon={<X size={18} />} onClick={game.dismissError} />
      </HStack>
    </Card>}
    {(panel === "help" || panel === "teleport" || panel === "levels" || panel === "near") && <Card className={`explore-panel explore-${panel}`} padding={3} elevation="high">
      {panel === "help" ? <Help /> : panel === "teleport" ? <Teleport game={game} close={close} /> :
        panel === "near" ? <Nearest game={game} close={close} /> :
          <VStack gap={2}>
            <Text weight="bold">Go to floor</Text>
            <Grid columns={4} gap={2}>
              {indoor?.floors.map((f) =>
                <Button key={f.id} size="lg" label={f.level} variant={f.id === indoor.floor ? "primary" : "secondary"}
                  onClick={() => { close(); if (lift) rode.current = f.id; if (f.id !== indoor.floor) game.level(f.id); }} />)}
            </Grid>
          </VStack>}
    </Card>}
  </>;
}
