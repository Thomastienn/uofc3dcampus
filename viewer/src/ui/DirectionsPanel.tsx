// Where a route starts, or one more stop of it, picked by search, from the user's position or from the rooms near it.
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useDeferredValue, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { SpotItem, spotKey } from "../map/places/SpotItem";
import { Header, size, touch } from "./Header";
import { norm, nothingMatches } from "./results";
import { actions, isSpot, spotName, ui, type Building, type Spot } from "./store";

/** Picks the start of a route to `to`; with `stop`, one more stop of the route there (no "near you": a stop is not where you are). */
export function DirectionsPanel({ to, onBack, onStart, stop }: { to: Spot | Building; onBack: () => void; onStart: (from: Spot) => void; stop?: boolean }) {
  const [q, setQ] = useState("");
  // deferred like the search bar's: the field updates at once, the list when React has time
  const dq = useDeferredValue(q), ds = useDeferredValue(useSyncExternalStore(ui.subscribe, ui.get));
  const rooms = useMemo(() => (norm(dq) ? actions.search(dq, true).filter(isSpot) : []), [dq, ds]);
  // worked out once on open, so a new fix does not reorder the list under the user's finger
  const [near, setNear] = useState<Spot[]>([]);
  const [here] = useState(actions.here);
  useEffect(() => (stop ? undefined : (setNear(actions.nearYou()), actions.clearNear)), []);
  const fixed = ui.get().gps.fixed;
  const name = "floors" in to ? to.name : `${spotName(to)}${"kind" in to ? "" : `, ${to.bName}`}`;
  return (
    <VStack gap={3}>
      <Header title={stop ? "Add stop" : "Directions"} sub={`${stop ? "On the way to" : "To"} ${name}`} back={onBack} />
      <TextInput size={size} label={stop ? "Stop" : "Start"} type="search" startIcon="search" hasClear hasAutoFocus={!touch}
        placeholder={stop ? "Room or place to stop at, e.g. AD 100A" : "Room or place you start from, e.g. AD 100A"} value={q} onChange={setQ} />
      {norm(q) && (
        <VStack isScrollable className="ui-results">
          {nothingMatches(q, dq, rooms.length) ? <Text color="secondary">Nothing matches “{q}”.</Text>
            : <List density="compact">{rooms.map((r) => <SpotItem key={spotKey(r)} r={r} onPick={() => onStart(r)} />)}</List>}
        </VStack>
      )}
      {!norm(q) && !stop && here && <List density="compact"><SpotItem r={here} onPick={() => onStart(here)} /></List>}
      {!norm(q) && near.length > 0 && (
        <VStack gap={1}>
          <Text color="secondary">Near you: pick the room whose number you can see on a door.</Text>
          <List density="compact">{near.map((r) => <SpotItem key={spotKey(r)} r={r} onPick={() => onStart(r)} />)}</List>
        </VStack>
      )}
      {!norm(q) && !stop && !near.length && fixed && <Text color="secondary">Not sure where you are? Type the room number on the nearest door.</Text>}
    </VStack>
  );
}
