// Where a route starts, or one more stop of it, picked by search, from the user's position or from the rooms near it.
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { List } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { LocateFixed, MapPin } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { SpotItem, spotKey, spotSub } from "../map/places/SpotItem";
import { Header, size, touch } from "./Header";
import { norm, nothingMatches } from "./results";
import { actions, isSpot, spotName, ui, type Building, type Spot } from "./store";

/** Picks the start of a route to `to`; with `stop`, one more stop of the route there (no "near you": a stop is not where you are). */
export function DirectionsPanel({ to, onBack, onStart, stop }: { to: Spot | Building; onBack: () => void; onStart: (from: Spot) => void; stop?: boolean }) {
  const [q, setQ] = useState("");
  // deferred like the search bar's: the field updates at once, the list when React has time
  const s = useSyncExternalStore(ui.subscribe, ui.get);
  const dq = useDeferredValue(q), ds = useDeferredValue(s);
  const results = useMemo(() => (norm(dq) ? actions.search(dq, true).filter(isSpot) : []), [dq, ds]);
  const added = stop && ds.route ? new Set(ds.route.stops.map(spotKey)) : null;
  const rooms = added ? results.filter((r) => !added.has(spotKey(r))) : results;
  // Pin nearby rooms on the first usable fix. Later fixes update the start without reordering the list under a finger.
  const [near, setNear] = useState<Spot[]>([]);
  const here = stop ? null : actions.here(), fixed = !!here;
  useEffect(() => {
    if (fixed) setNear(actions.nearYou());
    return actions.clearNear;
  }, [fixed]);
  const finding = s.gps.on && !s.gps.fixed && !s.gps.msg;
  const name = "floors" in to ? to.name : spotName(to);
  const sub = "floors" in to ? "" : spotSub(to);
  return (
    <VStack gap={3}>
      <Header title={stop ? "Add stop" : "Directions"} back={onBack} />
      <HStack gap={2} vAlign="center">
        <MapPin size={18} color="var(--color-icon-accent)" aria-hidden />
        <StackItem size="fill">
          <VStack gap={0.5}>
            <Text weight="semibold">{stop ? `Route to ${name}` : `To ${name}`}</Text>
            {sub && <Text type="supporting" color="secondary">{sub}</Text>}
          </VStack>
        </StackItem>
      </HStack>
      <Divider />
      <TextInput size={size} width="100%" label={stop ? "New stop" : "Starting point"} type="search" startIcon="search"
        hasClear hasAutoFocus={!touch} placeholder="Room or place, e.g. AD 100A" value={q} onChange={setQ} />
      {norm(q) && (
        <VStack isScrollable className="ui-results">
          {nothingMatches(q, dq, rooms.length) ? <Text color="secondary" role="status">
            {results.length ? "All matching stops are already on your route." : "No matches. Try a room number or a place name."}
          </Text>
            : <List density="compact">{rooms.map((r) => <SpotItem key={spotKey(r)} r={r} onPick={() => onStart(r)} />)}</List>}
        </VStack>
      )}
      {!norm(q) && !stop && (here ? <>
        <List density="compact"><SpotItem r={here} onPick={() => onStart(here)} /></List>
        <VStack gap={1}>
          {!!near.length && <Text weight="semibold">Nearby rooms</Text>}
          <Text type="supporting" color="secondary">Indoors? Use the room number on the nearest door for a more precise start.</Text>
          {!!near.length && <List density="compact">{near.map((r) => <SpotItem key={spotKey(r)} r={r} onPick={() => onStart(r)} />)}</List>}
        </VStack>
      </> : <>
        <Button size={size} label={finding ? "Finding location…" : "Use my location"} width="100%" variant="secondary"
          icon={<LocateFixed size={18} />} isDisabled={finding} onClick={actions.locate} />
        {s.gps.msg && <Text type="supporting" color="secondary" role="status">Location unavailable. Try searching for a nearby room to start there.</Text>}
      </>)}
    </VStack>
  );
}
