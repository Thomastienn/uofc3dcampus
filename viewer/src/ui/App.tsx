import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Banknote, Bed, Building2, Bus, Coffee, CupSoda, DoorOpen, Droplet, Dumbbell, Info, Navigation, Palette, Settings, ShoppingBag, SquareParking, TrainFront, Trophy, Utensils } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Header, size, touch } from "./Header";
import { LOCATE_H, LocateMe } from "./LocateMe";
import { RoutePanel } from "./RoutePanel";
import { SettingsScreen } from "./Settings";
import { stat } from "../analytics";
import { siteOf, unnamedSite } from "../campus/sites";
import { matchScore, ranked } from "../map/match";
import { actions, spotName, ui, type PoiRef, type Spot, type UIState } from "./store";

const media = (q: string) => {
  const m = matchMedia(q);
  const sub = (f: () => void) => (m.addEventListener("change", f), () => m.removeEventListener("change", f));
  return () => useSyncExternalStore(sub, () => m.matches);
};
/** Phone layout: bottom sheet instead of the floating card. */
const useNarrow = media("(max-width: 640px)");
/** Sheet chrome around its content: drag handle plus padding (px). */
const SHEET_CHROME = 56;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** Best name match first, fzf style (match.ts); results found by meaning ("coffee", "washroom", a stop number) match
 *  no name, so they go first in the order search gave them. */
const best = <T,>(q: string, items: T[], names: (x: T) => string[]) => ranked(items, (x) => Math.max(...names(x).map((n) => matchScore(q, n))) || Infinity);
const ICONS: Record<PoiRef["kind"], typeof Bus> = {
  stop: Bus, station: TrainFront, lot: SquareParking, art: Palette, sport: Trophy, water: Droplet, here: Navigation,
  food: Utensils, cafe: Coffee, shop: ShoppingBag, atm: Banknote, gym: Dumbbell, service: Info, vending: CupSoda, residence: Bed,
};

export function App() {
  const s = useSyncExternalStore(ui.subscribe, ui.get);
  const narrow = useNarrow();
  const [settings, setSettings] = useState(false);
  /** Directions being set up: the destination, waiting for a start. */
  const [dirTo, setDirTo] = useState<Spot | null>(null);

  const panel = s.route ? <RoutePanel s={s} narrow={narrow} />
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
        // a route closes only from its X: "form" stops a swipe at the peek instead of dropping the route
        <BottomSheet isOpen={!!panel && !settings} onOpenChange={(o) => !o && close()} label="Details" hasScrim={false} height="hug" snapPoints={["9.5rem"]} padding={4}
          purpose={s.route ? "form" : "info"}>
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
  const buildings = n ? [...actions.searchBuildings(q), ...ranked(s.buildings, (b) => Math.max(matchScore(q, b.id), matchScore(q, b.name)), 10).map((b) => ({ ...b, sub: [b.id, siteOf(b.id)].filter(Boolean).join(" · ") }))] : [];
  // one list, as fzf ranks it, so a tight place match ("Lot 10" for "lot") beats a scattered building one
  const all = best(q, [...buildings.map((b) => ({ b })), ...(n ? actions.search(q) : []).map((r) => ({ r }))],
    (x) => ("b" in x ? [x.b.id, x.b.name] : [spotName(x.r)]));
  const hits = all.length;
  // usage stats: the query once typing stops for 1.5 s, so the misses show what search lacks
  useEffect(() => {
    if (!n) return;
    const t = setTimeout(() => stat("search", { q: q.slice(0, 64), hits }), 1500);
    return () => clearTimeout(t);
  }, [q]);
  const done = () => setQ("");
  return (
    <Card elevation="med" padding={0} className="ui-search">
      <HStack gap={1} padding={1} vAlign="center" ref={rowRef}>
        <StackItem size="fill">
          <TextInput size={size} label="Search rooms, buildings and places" isLabelHidden type="search" startIcon="search" hasClear
            placeholder="Search a room, building or place" value={q} onChange={setQ} />
        </StackItem>
        <IconButton size={size} label="Settings" icon={<Settings size={18} />} variant="ghost" onClick={onSettings} />
      </HStack>
      {n && (
        <VStack isScrollable className="ui-results">
          {hits === 0 ? (
            <VStack padding={4}><Text color="secondary">Nothing matches “{q}”.</Text></VStack>
          ) : (
            <List density="compact">
              {all.map((x) => "b" in x ? (
                <ListItem key={x.b.id} label={x.b.name} description={x.b.sub} startContent={<Building2 size={18} />}
                  onClick={() => (stat("pick", { q: q.slice(0, 64), to: x.b.id }), actions.selectBuilding(x.b.id), done())} />
              ) : <SpotItem key={spotKey(x.r)} r={x.r} onPick={() => (stat("pick", { q: q.slice(0, 64), to: spotName(x.r) }), actions.pickRoom(x.r), done())} />)}
            </List>
          )}
        </VStack>
      )}
    </Card>
  );
}

/** Note, building, campus (if not the main one) and floor for a room; kind, stop number and routes for a map place. */
const spotSub = (r: Spot) => ("kind" in r ? r.sub : [r.note, r.bName, unnamedSite(r.b, r.bName), `Floor ${r.level}`].filter(Boolean).join(" · "));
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
  const rooms = norm(q) ? best(q, actions.search(q), (r) => [spotName(r)]) : [];
  // worked out once on open, so a new fix does not reorder the list under the user's finger
  const [near, setNear] = useState<Spot[]>([]);
  const [here] = useState(actions.here);
  useEffect(() => (setNear(actions.nearYou()), actions.clearNear), []);
  const fixed = ui.get().gps.fixed;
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
      {!norm(q) && here && <List density="compact"><SpotItem r={here} onPick={() => onStart(here)} /></List>}
      {!norm(q) && near.length > 0 && (
        <VStack gap={1}>
          <Text color="secondary">Near you: pick the room whose number you can see on a door.</Text>
          <List density="compact">{near.map((r) => <SpotItem key={spotKey(r)} r={r} onPick={() => onStart(r)} />)}</List>
        </VStack>
      )}
      {!norm(q) && !near.length && fixed && <Text color="secondary">Not sure where you are? Type the room number on the nearest door.</Text>}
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
