import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Slider } from "@astryxdesign/core/Slider";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StackItem } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowLeft, Building2, Bus, DoorOpen, Droplet, Navigation, Palette, Pause, Play, Settings, Square, SquareParking, TrainFront, Trophy, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Profile } from "../route/nav";
import { MAP_KINDS } from "../map/osmGround";
import { LOCATE_H, LocateMe } from "./LocateMe";
import { actions, ui, type Layer, type PoiRef, type Spot, type UIState, type View } from "./store";

const media = (q: string) => {
  const m = matchMedia(q);
  const sub = (f: () => void) => (m.addEventListener("change", f), () => m.removeEventListener("change", f));
  return () => useSyncExternalStore(sub, () => m.matches);
};
/** Phone layout: bottom sheet instead of the floating card. */
const useNarrow = media("(max-width: 640px)");
const touch = matchMedia("(pointer: coarse)").matches;
/** Sheet chrome around its content: drag handle plus padding (px). */
const SHEET_CHROME = 56;

const LAYERS: [Layer, string][] = [
  ["ground", "Ground"], ["walls", "Walls"], ["shells", "Shells"],
  ["labels", "Labels"], ["exteriors", "Exteriors"], ["textures", "Textures"],
];
const VIEW_HINT: Partial<Record<View, string>> = touch
  ? { follow: "Drag to turn the view, pinch to zoom.", walk: "Drag to look around." }
  : { follow: "Right-drag to turn the view, scroll to zoom, Esc for the map.",
      walk: "Right-drag to look around, scroll to move along the route, Esc for the map." };
const DRONE_HINT = "W A S D to fly, Space or E up, Q or C down, hold Shift to slow down. Right-drag to look, scroll to jump forward or back. Esc to land.";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;
/** Finger-sized controls (44 px targets) on phones and touch screens. */
const size = touch || matchMedia("(max-width: 640px)").matches ? "lg" : "md";
/** "AB 100" for a room, its name for a map place. */
const spotName = (r: Spot) => ("kind" in r ? r.name : `${r.b} ${r.room}`);
const ICONS: Record<PoiRef["kind"], typeof Bus> = { stop: Bus, station: TrainFront, lot: SquareParking, art: Palette, sport: Trophy, water: Droplet };
/** Walking time at about 80 m a minute. */
const minutes = (m: number) => Math.max(1, Math.round(m / 80));

export function App() {
  const s = useSyncExternalStore(ui.subscribe, ui.get);
  const narrow = useNarrow();
  const [settings, setSettings] = useState(false);
  /** Directions being set up: the destination, waiting for a start. */
  const [dirTo, setDirTo] = useState<Spot | null>(null);

  const panel = s.route ? <RoutePanel s={s} />
    : dirTo ? <DirectionsPanel to={dirTo} onBack={() => setDirTo(null)} onStart={(from) => (actions.route(from, dirTo), setDirTo(null))} />
    : s.place ? <PlacePanel place={s.place} onDirections={() => setDirTo(s.place)} />
    : s.building ? <BuildingPanel b={s.building} />
    : null;
  const searchRef = useRef<HTMLDivElement>(null), panelRef = useRef<HTMLDivElement>(null);
  // tell the scene which screen edges the overlay covers, so the camera centres in the rest
  useLayoutEffect(() => {
    const measure = () => {
      const p = panelRef.current, top = narrow ? searchRef.current?.getBoundingClientRect().bottom ?? 0 : 0;
      const insets = { top, bottom: narrow && p ? p.offsetHeight + SHEET_CHROME : 0, left: !narrow && p ? p.getBoundingClientRect().right + 16 : 0 };
      const o = ui.get().insets;
      if (o.top !== insets.top || o.bottom !== insets.bottom || o.left !== insets.left) ui.set({ insets });
    };
    measure();
    const ro = new ResizeObserver(measure);
    for (const el of [searchRef.current, panelRef.current]) if (el) ro.observe(el);
    return () => ro.disconnect();
  }, [narrow, !!panel]);
  const close = () => (s.route ? actions.clearRoute() : dirTo ? setDirTo(null) : s.place ? actions.clearPlace() : actions.selectBuilding(null));

  return (
    <>
      <VStack gap={2} className="ui-left">
        <SearchBar s={s} onSettings={() => setSettings(true)} rowRef={searchRef} />
        {(s.loading || s.error) && <Status s={s} />}
        {!narrow && panel && <Card elevation="med" padding={4} className="ui-card"><VStack ref={panelRef}>{panel}</VStack></Card>}
      </VStack>
      {s.building && <FloorSwitcher b={s.building} floor={s.floor} insets={narrow ? s.insets : null} />}
      <LocateMe s={s} bottom={narrow ? s.insets.bottom : null} />
      {narrow && (
        <BottomSheet isOpen={!!panel && !settings} onOpenChange={(o) => !o && close()} label="Details" hasScrim={false} height="hug" snapPoints={["9.5rem"]} padding={4}>
          <VStack ref={panelRef}>{panel ?? <Text>Nothing picked</Text>}</VStack>
        </BottomSheet>
      )}
      <SettingsScreen s={s} isOpen={settings} onClose={() => setSettings(false)} narrow={narrow} />
    </>
  );
}

function SearchBar({ s, onSettings, rowRef }: { s: UIState; onSettings: () => void; rowRef: React.Ref<HTMLDivElement> }) {
  const [q, setQ] = useState("");
  const n = norm(q);
  const buildings = n ? [...actions.searchBuildings(q), ...s.buildings.filter((b) => norm(b.id + b.name).includes(n)).slice(0, 5).map((b) => ({ ...b, sub: b.id }))] : [];
  const rooms = n ? actions.search(q) : [];
  const done = () => setQ("");
  return (
    <Card elevation="med" padding={0} className="ui-search">
      <HStack gap={1} padding={1} vAlign="center" ref={rowRef}>
        <StackItem size="fill">
          <TextInput size={size} label="Search rooms, buildings and places" isLabelHidden type="search" startIcon="search" hasClear
            placeholder="Search a room, building, stop or lot" value={q} onChange={setQ} />
        </StackItem>
        <IconButton size={size} label="Settings" icon={<Settings size={18} />} variant="ghost" onClick={onSettings} />
      </HStack>
      {n && (
        <VStack isScrollable className="ui-results">
          {buildings.length + rooms.length === 0 ? (
            <VStack padding={4}><Text color="secondary">Nothing matches “{q}”.</Text></VStack>
          ) : (
            <List density="compact">
              {buildings.map((b) => (
                <ListItem key={b.id} label={b.name} description={b.sub} startContent={<Building2 size={18} />}
                  onClick={() => (actions.selectBuilding(b.id), done())} />
              ))}
              {rooms.map((r) => <SpotItem key={spotKey(r)} r={r} onPick={() => (actions.pickRoom(r), done())} />)}
            </List>
          )}
        </VStack>
      )}
    </Card>
  );
}

/** Note, building and floor for a room; kind, stop number and routes for a map place. */
const spotSub = (r: Spot) => ("kind" in r ? r.sub : [r.note, `${r.bName} · Floor ${r.level}`].filter(Boolean).join(" · "));
const spotKey = (r: Spot) => ("kind" in r ? `${r.kind}/${r.name}/${r.x},${r.z}` : `${r.f}/${r.room}`);
const SpotItem = ({ r, onPick }: { r: Spot; onPick: () => void }) => {
  const Icon = "kind" in r ? ICONS[r.kind] : DoorOpen;
  return <ListItem label={spotName(r)} description={spotSub(r)} startContent={<Icon size={18} />} onClick={onPick} />;
};

function Status({ s }: { s: UIState }) {
  return (
    <Card elevation="low" padding={2} className="ui-status">
      <HStack gap={2} vAlign="center">
        {s.error ? <Text>{s.error}</Text> : <><Spinner size="sm" /><Text color="secondary">{s.loading}</Text></>}
      </HStack>
    </Card>
  );
}

const Header = ({ title, sub, onClose, back }: { title: string; sub?: string; onClose?: () => void; back?: () => void }) => (
  <HStack gap={2} vAlign="start">
    {back && <IconButton size={size} label="Back" icon={<ArrowLeft size={18} />} variant="ghost" onClick={back} />}
    <StackItem size="fill">
      <VStack gap={0.5}>
        <Heading level={2}>{title}</Heading>
        {sub && <Text color="secondary">{sub}</Text>}
      </VStack>
    </StackItem>
    {onClose && <IconButton size={size} label="Close" icon={<X size={18} />} variant="ghost" onClick={onClose} />}
  </HStack>
);

function PlacePanel({ place, onDirections }: { place: Spot; onDirections: () => void }) {
  return (
    <VStack gap={4}>
      <Header title={spotName(place)} sub={spotSub(place)} onClose={actions.clearPlace} />
      <HStack gap={2}>
        <Button size={size} label="Directions" variant="primary" icon={<Navigation size={16} />} onClick={onDirections} />
      </HStack>
    </VStack>
  );
}

function BuildingPanel({ b }: { b: NonNullable<UIState["building"]> }) {
  return (
    <VStack gap={2}>
      <Header title={b.name} sub={`${b.id} · ${b.floors.length} ${b.floors.length === 1 ? "floor" : "floors"}`} onClose={() => actions.selectBuilding(null)} />
      <Text color="secondary">Pick a floor on the right, or tap a room number.</Text>
    </VStack>
  );
}

function DirectionsPanel({ to, onBack, onStart }: { to: Spot; onBack: () => void; onStart: (from: Spot) => void }) {
  const [q, setQ] = useState("");
  const rooms = norm(q) ? actions.search(q) : [];
  return (
    <VStack gap={3}>
      <Header title="Directions" sub={`To ${spotName(to)}${"kind" in to ? "" : `, ${to.bName}`}`} back={onBack} />
      <TextInput size={size} label="Start" type="search" startIcon="search" hasClear hasAutoFocus={!touch}
        placeholder="Room or place you start from, e.g. AD 100A" value={q} onChange={setQ} />
      {norm(q) && (
        <VStack isScrollable className="ui-results">
          {rooms.length ? <List density="compact">{rooms.map((r) => <SpotItem key={spotKey(r)} r={r} onPick={() => onStart(r)} />)}</List>
            : <Text color="secondary">Nothing matches “{q}”.</Text>}
        </VStack>
      )}
    </VStack>
  );
}

function RoutePanel({ s }: { s: UIState }) {
  const r = s.route!, w = s.walk;
  return (
    <VStack gap={3}>
      <Header title={spotName(r.to)} sub={`From ${spotName(r.from)}`} onClose={actions.clearRoute} />
      <SegmentedControl size={size} label="Route" layout="fill" value={s.profile}
        onChange={(v) => (ui.set({ profile: v as Profile }), actions.route(r.from, r.to))}>
        <SegmentedControlItem value="best" label="Best" />
        <SegmentedControlItem value="accessible" label="Step-free" />
        <SegmentedControlItem value="indoor" label="Indoors" />
      </SegmentedControl>
      {r.busy ? (
        <HStack gap={2} vAlign="center"><Spinner size="sm" /><Text color="secondary">{r.msg}</Text></HStack>
      ) : r.meters === undefined ? (
        <Text>{r.msg}</Text>
      ) : (
        <VStack gap={0.5}>
          <Text type="large" weight="semibold" hasTabularNumbers>{`${minutes(r.meters)} min walk · ${Math.round(r.meters)} m`}</Text>
          {r.via && <Text color="secondary">{r.via}</Text>}
        </VStack>
      )}
      {w && (
        <VStack gap={2}>
          <HStack gap={2} vAlign="center">
            <IconButton size={size} label={w.playing ? "Pause" : "Play"} variant="primary"
              icon={w.playing ? <Pause size={18} /> : <Play size={18} />} onClick={() => actions.setPlaying(!w.playing)} />
            <StackItem size="fill">
              <Slider label="Distance along the route" isLabelHidden valueDisplay="none" min={0} max={w.max} step={0.1}
                value={w.s} onChange={(v: number) => actions.scrub(v)} />
            </StackItem>
            <Button size={size} label={`Speed ${w.speed}×`} variant="ghost" onClick={actions.nextSpeed}>{`${w.speed}×`}</Button>
          </HStack>
          <Text color="secondary" hasTabularNumbers>{`${w.where || "Start"} · ${w.walked} of ${Math.round(w.meters)} m`}</Text>
          <SegmentedControl size={size} label="View" layout="fill" value={w.view} onChange={(v) => actions.setView(v as View)}>
            <SegmentedControlItem value="map" label="Map" />
            <SegmentedControlItem value="follow" label="Follow" />
            <SegmentedControlItem value="walk" label="Walk" />
          </SegmentedControl>
          {VIEW_HINT[w.view] && <Text type="supporting" color="secondary">{VIEW_HINT[w.view]}</Text>}
        </VStack>
      )}
    </VStack>
  );
}

function FloorSwitcher({ b, floor, insets }: { b: NonNullable<UIState["building"]>; floor: string | null; insets: UIState["insets"] | null }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector('[aria-pressed="true"], [aria-checked="true"]')?.scrollIntoView({ block: "nearest" });
  }, [floor]);
  // phones: between the search and locate me over the sheet
  const style = insets ? { top: insets.top + 8, maxHeight: innerHeight - insets.top - insets.bottom - 16 - LOCATE_H } : undefined;
  return (
    <Card elevation="med" padding={0.5} className="ui-floors" style={style}>
      <VStack isScrollable ref={ref}>
        <ToggleButtonGroup size={size} label={`${b.name} floors`} orientation="vertical" value={floor}
          onChange={(v) => actions.showFloor(typeof v === "string" ? v : null)}>
          {b.floors.map((f) => <ToggleButton key={f.id} value={f.id} label={`Floor ${f.level}`}>{f.level}</ToggleButton>)}
        </ToggleButtonGroup>
      </VStack>
    </Card>
  );
}

function SettingsScreen({ s, isOpen, onClose, narrow }: { s: UIState; isOpen: boolean; onClose: () => void; narrow: boolean }) {
  const body = (
    <VStack gap={5} isScrollable minHeight={0}>
      <Section title="Layers">
        {LAYERS.map(([l, label]) => <Switch key={l} label={label} value={s.layers[l]} onChange={(on) => actions.setLayer(l, on)} labelPosition="start" labelSpacing="spread" width="100%" />)}
        <Slider label="Floor spacing" min={1} max={4} step={0.1} value={s.explode} onChange={(v: number) => actions.setExplode(v)}
          formatValue={(v) => `${v.toFixed(1)}×`} width="100%" />
      </Section>
      <Section title="Map key">
        {Object.values(MAP_KINDS).map((k) => (
          <HStack key={k.label} gap={2} vAlign="center">
            <Square size={14} fill={hex(k.color)} color={hex(k.color)} aria-hidden />
            <Text>{k.label}</Text>
          </HStack>
        ))}
      </Section>
      {!touch && (
        <Section title="Drone view">
          <Switch label="Fly with the keyboard" value={s.drone} onChange={(on) => (actions.setDrone(on), on && onClose())} labelPosition="start" labelSpacing="spread" width="100%" />
          <Text type="supporting" color="secondary">{DRONE_HINT}</Text>
        </Section>
      )}
      {s.credits.length > 0 && (
        <Section title="Data credits">
          {s.credits.map((c) => <Text key={c.what}>{`${c.what}: `}<Link href={c.url} isExternalLink>{c.source}</Link></Text>)}
        </Section>
      )}
      {s.dev && (
        <Section title="Developer">
          <Switch label="Navigation graph" value={s.layers.graph} onChange={(on) => actions.setLayer("graph", on)} labelPosition="start" labelSpacing="spread" width="100%" />
          {s.navKey.map((k) => (
            <HStack key={k.label} gap={2} vAlign="center">
              <Square size={14} fill={k.color} color={k.color} aria-hidden />
              <Text>{k.label}</Text>
            </HStack>
          ))}
          {s.navCount && <Text type="supporting" color="secondary" hasTabularNumbers>{s.navCount}</Text>}
        </Section>
      )}
    </VStack>
  );
  return narrow ? (
    <BottomSheet isOpen={isOpen} onOpenChange={(o) => !o && onClose()} label="Settings" height="tall" padding={4}>
      <VStack gap={4}><Header title="Settings" onClose={onClose} />{body}</VStack>
    </BottomSheet>
  ) : (
    <Dialog isOpen={isOpen} onOpenChange={(o) => !o && onClose()} width={420} padding={5}>
      <VStack gap={4} minHeight={0}>
        <DialogHeader title="Settings" onOpenChange={(o) => !o && onClose()} hasDivider={false} />
        {body}
      </VStack>
    </Dialog>
  );
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <VStack gap={2}>
    <Heading level={3}>{title}</Heading>
    <Divider />
    {children}
  </VStack>
);
