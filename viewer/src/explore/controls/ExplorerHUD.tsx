import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowLeft, CircleQuestionMark, DoorOpen, Maximize, Minimize, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { actions } from "../../ui/store";
import { size, touch } from "../../ui/Header";
import type { Explorer } from "../explore";
import { Arrival } from "./Arrival";
import { Navigator, type Panel } from "./Navigator";
import { boot } from "../../first/boot";
import { secondFinger } from "./secondFinger";
import { Teleport } from "./Teleport";
import { Nearest, Where } from "./Where";

function Joystick({ game }: { game: Explorer }) {
  const id = useRef<number | null>(null), { stick } = game;
  useEffect(() => () => stick(0, 0), []); // hidden while held: nobody is left to let go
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

/** Moving first, then looking, then leaving. */
const KEYS = [["WASD", "Walk, also on stairs"], ["Shift", "Run"], ["Space", "Jump"], ["Click", "Move there"],
  ["Mouse", "Look around once you walk"], ["Drag", "Look around with a free mouse"], ["Scroll", "Zoom"], ["Esc", "Free the mouse, then back to the map"]];
const Help = () => <VStack gap={2}>{KEYS.map(([key, does]) => <Text key={key}><kbd>{key}</kbd> {does}</Text>)}</VStack>;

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
      <Text role="status">The mouse looks around. <kbd>Esc</kbd> frees it.</Text>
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
