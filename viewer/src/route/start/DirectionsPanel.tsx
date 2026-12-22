// Where a route starts, or one more stop of it, picked by search, from the user's position or the rooms near it, or from a few likely starts.
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { List } from "@astryxdesign/core/List";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { LocateFixed, MapPin } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { HitItem, SpotItem, spotSub } from "../../map/places/cards/SpotItem";
import { Header, size, touch } from "../../ui/Header";
import { norm, nothingMatches } from "../../ui/search/results";
import { actions, hitKey, isSpot, spotKey, spotName, ui, type Building, type BuildingRef, type Hit, type Spot } from "../../ui/store";

/** Picks the start of a route to `to`; with `stop`, one more stop of the route there (no "near you": a stop is not where you are).
 *  onStart: false when there is no way between them, said here. */
export function DirectionsPanel({ to, onBack, onStart, stop }: { to: Spot | Building; onBack: () => void; onStart: (from: Spot | BuildingRef) => Promise<boolean>; stop?: boolean }) {
  const [q, setQ] = useState("");
  /** The pick whose route is being looked for (a building's best door takes a moment), then whether there is none. */
  const [tried, setTried] = useState<{ name: string; none: boolean } | null>(null);
  const busy = !!tried && !tried.none;
  /** Starts to tap with nothing typed (suggest.ts), found once per destination so the rows stay put. */
  const [starts, setStarts] = useState<Hit[]>([]);
  useEffect(() => {
    if (stop) return;
    let live = true;
    void actions.starts(to).then((h) => live && setStarts(h));
    return () => void (live = false);
  }, [to, stop]);
  const pick = async (h: Spot | BuildingRef) => {
    const name = isSpot(h) ? spotName(h) : h.name;
    setTried({ name, none: false });
    if (!(await onStart(h).catch(() => false))) setTried({ name, none: true }), setAsked(false);
  };
  // deferred like the search bar's: the field updates at once, the list when React has time
  const s = useSyncExternalStore(ui.subscribe, ui.get);
  const dq = useDeferredValue(q), ds = useDeferredValue(s);
  const results = useMemo(() => (norm(dq) ? actions.closest(dq) : []), [dq, ds]);
  const taken = new Set((stop && ds.route ? ds.route.stops : [to]).map(hitKey));
  const hits = results.filter((h) => !taken.has(hitKey(h)));
  // Pin nearby rooms on the first usable fix. Later fixes update the start without reordering the list under a finger.
  const [near, setNear] = useState<Spot[]>([]);
  const here = stop ? null : actions.here(), fixed = !!here;
  /** "Use my location" was tapped here: the next fix starts the route, with no list to pick from. Typing calls it off, and so does a block or a fix off campus; "not available" does not: phones report it between fixes while the watch goes on. Never set after an earlier fix: locate() shows that old spot first, even when blocked since. */
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (fixed && !asked) setNear(actions.nearYou());
    return actions.clearNear;
  }, [fixed, asked]);
  useEffect(() => {
    if (!asked) return;
    if (here) void pick(here);
    else if (s.gps.msg && (s.gps.fixed || !s.gps.on)) setAsked(false);
  }, [asked, fixed, s.gps.on, s.gps.fixed, s.gps.msg]); // not s.gps: it is new on every fix, and the start is told once
  const finding = !s.gps.msg && (asked || (s.gps.on && !s.gps.fixed));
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
        hasClear hasAutoFocus={!touch} placeholder="Room, building or place" value={q} onChange={(v) => (setQ(v), setAsked(false), setTried(null))} />
      {tried?.none && <Text role="status">{`No route found ${stop ? "to" : "from"} ${tried.name}. Try another ${stop ? "stop" : "start"}.`}</Text>}
      {busy && <HStack gap={2} vAlign="center" role="status"><Spinner size="sm" /><Text color="secondary">Finding a route…</Text></HStack>}
      {norm(q) && !busy && (
        <VStack isScrollable className="ui-results">
          {nothingMatches(q, dq, hits.length) ? <Text color="secondary" role="status">
            {!results.length ? "No matches. Try a room number, or a building or place name."
              : stop ? "All matching stops are already on your route." : "That is where you are going. Try another start."}
          </Text>
            : <List density="compact">{hits.map((h) => <HitItem key={hitKey(h)} h={h} onPick={() => void pick(h)} />)}</List>}
        </VStack>
      )}
      {!norm(q) && !stop && !busy && (here && !asked ? <>
        <List density="compact"><SpotItem r={here} onPick={() => void pick(here)} /></List>
        <VStack gap={1}>
          {!!near.length && <Text weight="semibold">Nearby rooms</Text>}
          <Text type="supporting" color="secondary">Indoors? Use the room number on the nearest door for a more precise start.</Text>
          {!!near.length && <List density="compact">{near.map((r) => <SpotItem key={spotKey(r)} r={r} onPick={() => void pick(r)} />)}</List>}
        </VStack>
      </> : <>
        <Button size={size} label={finding ? "Finding location…" : "Use my location"} width="100%" variant="secondary"
          icon={<LocateFixed size={18} />} isDisabled={finding} onClick={() => (setAsked(!s.gps.fixed), actions.locate())} />
        {s.gps.msg && <Text type="supporting" color="secondary" role="status">Location unavailable. Try searching for a nearby room to start there.</Text>}
        {!!starts.length && <List density="compact">{starts.map((h) => <HitItem key={hitKey(h)} h={h} onPick={() => void pick(h)} />)}</List>}
      </>)}
    </VStack>
  );
}
