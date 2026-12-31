// Where a route starts, or one more stop of it, picked by search, from the user's position or the rooms near it, or from a few likely starts.
// Opened by Directions while the phone knows where it is, it starts the route there at once.
import { HStack } from "@astryxdesign/core/HStack";
import { List } from "@astryxdesign/core/List";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useDeferredValue, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { located } from "../../map/location/gps";
import { HitItem, SpotItem } from "../../map/places/cards/SpotItem";
import { Header, size, touch } from "../../ui/Header";
import { norm, nothingMatches } from "../../ui/search/results";
import { actions, hitKey, isSpot, spotKey, spotName, ui, type Building, type BuildingRef, type Hit, type Spot } from "../../ui/store";
import { OnTheWay } from "../stops/OnTheWay";
import { fresh } from "./fresh";
import { LocateButton, useMyLocation } from "./MyLocation";

const nameOf = (h: Spot | BuildingRef) => (isSpot(h) ? spotName(h) : h.name);

/** Picks the start of a route to `to`. `edit`: for the route on screen, another "start", or one more "stop" (no "near you": a stop is
 *  not where you are). onStart: false when there is no way between them, said here. again: a route done before, started by itself from where it did, or (null) from the user's position, asked for at once. */
export function DirectionsPanel({ to, onBack, onClose, onStart, edit, again }: { to: Spot | Building; onBack: () => void; onClose?: () => void; onStart: (from: Spot | BuildingRef) => Promise<boolean>; edit?: "start" | "stop"; again?: { from: Hit | null } | null }) {
  const stop = edit === "stop";
  const [q, setQ] = useState("");
  /** Opened with a good fix on: the route starts there with nothing to pick, and only the wait shows. */
  const [auto, setAuto] = useState<Hit | null>(() => again?.from ?? (!edit && fresh(located()) ? actions.here() : null));
  /** The pick whose route is being looked for (a building's best door takes a moment), then whether there is none. */
  const [tried, setTried] = useState<{ name: string; none: boolean } | null>(auto && { name: nameOf(auto), none: false });
  const busy = !!tried && !tried.none;
  /** Starts to tap with nothing typed (suggest.ts), found once per destination so the rows stay put; null while they are looked for. */
  const [starts, setStarts] = useState<Hit[] | null>(null);
  useEffect(() => {
    if (stop) return;
    let live = true;
    void actions.starts(to).then((h) => live && setStarts(h));
    return () => void (live = false);
  }, [to, stop]);
  const pick = async (h: Spot | BuildingRef) => {
    const name = nameOf(h);
    setTried({ name, none: false });
    if (!(await onStart(h).catch(() => false))) setTried({ name, none: true }), callOff();
  };
  // deferred like the search bar's: the field updates at once, the list when React has time
  const s = useSyncExternalStore(ui.subscribe, ui.get);
  const dq = useDeferredValue(q), ds = useDeferredValue(s);
  const results = useMemo(() => (norm(dq) ? actions.search(dq) : []), [dq, ds]);
  const taken = new Set((edit && ds.route ? ds.route.stops : [to]).map(hitKey));
  const hits = results.filter((h) => !taken.has(hitKey(h)));
  // Pin nearby rooms on the first usable fix. Later fixes update the start without reordering the list under a finger.
  const [near, setNear] = useState<Spot[]>([]);
  const mine = useMyLocation((x) => void pick(x)), { asked, callOff } = mine, here = stop ? null : mine.here, fixed = !!here;
  useEffect(() => actions.readyRoutes(), []);
  useEffect(() => { if (auto) void pick(auto).then(() => setAuto(null)); else if (again && !here) mine.ask(); }, []);
  useEffect(() => {
    if (fixed && !asked && !auto) setNear(actions.nearYou());
    return actions.clearNear;
  }, [fixed, asked, auto]);
  const name = "floors" in to ? to.name : spotName(to);
  return (
    <VStack gap={3}>
      <Header title={stop ? "Add a stop" : edit ? "Change start" : `Directions to ${name}`} back={onBack} onClose={onClose} />
      {!norm(q) && !stop && !busy && (!here || asked) && <LocateButton {...mine} />}
      {!auto && <TextInput size={size} width="100%" label={stop ? "New stop" : "Starting point"} isLabelHidden type="search" startIcon="search"
        hasClear hasAutoFocus={!touch} placeholder={stop || here ? "Room, building or place" : "Or a room, building or place"} value={q} onChange={(v) => (setQ(v), callOff(), setTried(null))} />}
      {tried?.none && <Text role="status">{`No route found ${stop ? "to" : "from"} ${tried.name}. Try another ${stop ? "stop" : "start"}.`}</Text>}
      {busy && <HStack gap={2} vAlign="center" role="status"><Spinner size="sm" /><Text color="secondary">Finding a route…</Text></HStack>}
      {norm(q) && !busy && (
        <VStack isScrollable className="ui-results">
          {nothingMatches(q, dq, hits.length) ? <Text color="secondary" role="status">
            {!results.length ? "No matches. Try a room number, or a building or place name."
              : stop ? "All matching stops are already on your route." : "That is where you are going. Try another start."}
          </Text>
            : <List density="compact" edge="flush">{hits.map((h) => <HitItem key={hitKey(h)} h={h} onPick={() => void pick(h)} />)}</List>}
        </VStack>
      )}
      {!norm(q) && stop && !busy && s.route && (s.route.busy || s.route.meters !== undefined) && <OnTheWay s={s} r={s.route} onAdded={onBack} />}
      {!norm(q) && !stop && !busy && (here && !asked ? <>
        <List density="compact" edge="flush"><SpotItem r={here} onPick={() => void pick(here)} /></List>
        {!!near.length && (
          <VStack gap={1}>
            <Text weight="semibold">Nearby rooms</Text>
            <Text type="supporting" color="secondary">Indoors, the number on the nearest door is more exact.</Text>
            <List density="compact" edge="flush">{near.map((r) => <SpotItem key={spotKey(r)} r={r} onPick={() => void pick(r)} />)}</List>
          </VStack>
        )}
      </> : !starts ? (
        // room for the four rows to come (suggest.ts), or they would push the button up from under a finger
        <VStack gap={2} paddingBlock={2}>{[0, 1, 2, 3].map((k) => <Skeleton key={k} index={k} height="var(--spacing-10)" />)}</VStack>
      ) : !!starts.length && <List density="compact" edge="flush">{starts.filter((h) => !edit || !s.route || hitKey(h) !== hitKey(s.route.from)).map((h) => <HitItem key={hitKey(h)} h={h} onPick={() => void pick(h)} />)}</List>)}
    </VStack>
  );
}
