// Nearest: the few washrooms, water points, food outlets and so on with the least walk from where the user is, floors,
// stairs and their route options counted (route/nav.ts nearestFew), not the straight line. The start is the located
// position, else the picked room or place, else the selected building (its way in nearest each), else the user is
// asked; never the camera. A tap routes there. Places open at the route clock (spotHours.ts routeClock) list first; each row
// says whether it is open when the walk gets there, where hours are known (a food outlet's own, else its building's).
// Under Fitness, places with a drop-in time on then (recreation/sessions.ts) say it and list before those.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { List } from "@astryxdesign/core/List";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Banknote, Coffee, Droplet, Dumbbell, Info, LampDesk, Microwave, ShoppingBag, Toilet, Utensils } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { minutes, presetOf, PRESETS } from "../../../route/prefs";
import type { NearKind } from "../../../search";
import { Header, size, touch } from "../../../ui/Header";
import { actions, buildingOf, hitKey, isSpot, spotKey, spotName, type BuildingRef, type Spot, type UIState } from "../../../ui/store";
import { eta } from "../../../campus/facts/hours/closed";
import { openSay } from "../../../campus/facts/hours/dining";
import { openAt, routeClock } from "../../../campus/facts/hours/spotHours";
import { useRecreation } from "../../../recreation/live";
import { dropInPlace, onNow } from "../../../recreation/sessions";
import { HitItem, SpotItem } from "./SpotItem";

/** What can be asked for: its label, as one ("No washroom…"), and the kinds of room and place it lists. */
const KINDS: { id: string; label: string; one: string; icon: typeof Toilet; kinds: NearKind[] }[] = [
  { id: "washroom", label: "Washroom", one: "washroom", icon: Toilet, kinds: ["washroom"] },
  { id: "allGender", label: "All-gender washroom", one: "all-gender washroom", icon: Toilet, kinds: ["allGender"] },
  { id: "water", label: "Water", one: "water point", icon: Droplet, kinds: ["water"] },
  { id: "food", label: "Food", one: "food outlet", icon: Utensils, kinds: ["food", "cafe", "vending"] },
  { id: "cafe", label: "Coffee", one: "café", icon: Coffee, kinds: ["cafe"] },
  { id: "study", label: "Study spot", one: "study spot", icon: LampDesk, kinds: ["study"] },
  { id: "microwave", label: "Microwave", one: "microwave", icon: Microwave, kinds: ["microwave"] },
  { id: "atm", label: "ATM", one: "ATM", icon: Banknote, kinds: ["atm"] },
  { id: "shop", label: "Shop", one: "shop", icon: ShoppingBag, kinds: ["shop"] },
  { id: "gym", label: "Fitness", one: "fitness place", icon: Dumbbell, kinds: ["gym"] },
  { id: "service", label: "Services", one: "student service", icon: Info, kinds: ["service"] },
];
/** Results listed: the nearest and two to fall back on. */
const SHOWN = 3;
type Walks = Awaited<ReturnType<typeof actions.walksFrom<Spot>>>;

/** onPick: where the walk starts (the start, or a building's way in) and the place to route to. */
export function NearestPanel({ s, onClose, onPick }: { s: UIState; onClose: () => void; onPick: (from: Spot, to: Spot) => void }) {
  const [kind, setKind] = useState(KINDS[0]);
  // the fix as it was on open, so a new one does not reorder the list under the user's finger
  const [here] = useState(actions.here);
  const [picked, setPicked] = useState<Spot | BuildingRef | null>(null);
  const [asking, setAsking] = useState(false);
  const from: Spot | BuildingRef | null = picked ?? here ?? s.place ?? s.building;
  const inside = from ? (isSpot(from) ? buildingOf(from) : from.id) : undefined; // its own building's hours do not keep anyone in
  const [walks, setWalks] = useState<Walks | null>(null);
  const [any, setAny] = useState(true);
  const fitness = kind.id === "gym", pages = useRecreation(fitness), rec = fitness ? pages : null;
  useEffect(() => {
    if (!from) return;
    let live = true;
    setWalks(null);
    const all = actions.ofKind(kind.kinds), at = routeClock(), shut = (p: Spot) => openAt(p, at, inside).state === "closed";
    setAny(all.length > 0);
    // the open ones first; closed ones only fill the list when too few are open
    const open = all.filter((p) => !shut(p)), closed = all.filter(shut);
    const walks = async () => {
      let w: Walks = [];
      // before both, places with a drop-in time on when the walk gets there: only the walk to each says when that is
      const timed = rec ? all.filter(dropInPlace) : [];
      // soonest there first, not least route cost: that charges for rooms walked through, and the only mapped way to Gold Gym is the Red Gym
      if (timed.length) w = (await actions.walksFrom(from, timed, timed.length)).map((x) => ({ ...x, there: eta(at, x.walk, s.pace) }))
        .filter((x) => onNow(rec, dropInPlace(x.place), x.there)).sort((a, b) => a.there.getTime() - b.there.getTime()).slice(0, SHOWN);
      for (const list of [open, closed]) {
        const more = list.filter((p) => !w.some((x) => x.place === p));
        if (w.length < SHOWN && more.length) w = [...w, ...(await actions.walksFrom(from, more, SHOWN - w.length))];
      }
      return w;
    };
    walks().then((w) => live && setWalks(w), () => live && setWalks([]));
    return () => void (live = false);
  }, [kind, from, s.prefs, s.pace, s.buildings.length, s.leaveAt, s.dining, s.facts, rec]);
  const clock = routeClock();
  const preset = PRESETS.find((p) => p.id === presetOf(s.prefs))?.label ?? "Custom";
  const start = !from ? "" : !isSpot(from) ? `From ${from.name}, by its nearest way in` : "kind" in from && from.kind === "here" ? "From your location" : `From ${spotName(from)}`;
  return (
    <VStack gap={3}>
      <Header title="Nearest" sub={asking || !from ? "By the shortest walk, floors and stairs counted" : start} onClose={onClose} />
      {asking || !from ? <StartPicker located={s.gps.fixed} onPick={(x) => (setPicked(x), setAsking(false))} onBack={from ? () => setAsking(false) : undefined} /> : (
        <>
          <HStack className="ui-kinds">
            <ToggleButtonGroup size={size} label="Nearest what" value={kind.id} onChange={(v) => setKind(KINDS.find((k) => k.id === v) ?? kind)}>
              {KINDS.map(({ id, label, icon: Icon }) => <ToggleButton key={id} value={id} label={label} icon={<Icon size={16} />}>{label}</ToggleButton>)}
            </ToggleButtonGroup>
          </HStack>
          {!walks ? <HStack gap={2} vAlign="center"><Spinner size="sm" /><Text color="secondary">Finding the shortest walks…</Text></HStack>
            : !walks.length ? <Text>{any ? `No ${kind.one} has a walking route from here on your route options.` : `No ${kind.one} is in the map data.`}</Text>
            : (
              <List density="compact">
                {walks.map(({ place, walk }) => {
                  const there = eta(clock, walk, s.pace), open = openAt(place, there, inside), on = onNow(rec, dropInPlace(place), there);
                  const status = on && open.state !== "closed" ? on : [on, openSay(open, there)].filter(Boolean).join(" · ");
                  return <SpotItem key={spotKey(place)} r={place} onPick={() => onPick(walk.start, walk.end)} status={status}
                    end={<Text hasTabularNumbers>{`${minutes(walk.meters, s.pace, walk.seconds)} min walk`}</Text>} />;
                })}
              </List>
            )}
          <Text type="supporting" color="secondary">{`Nearest first on your route options (${preset}); ${rec ? "ones with a drop-in time on first, then open ones" : "open ones first"}${s.leaveAt === null ? "" : " at your leave time"}.`}</Text>
          <HStack><Button size={size} label="Change start" onClick={() => setAsking(true)} /></HStack>
        </>
      )}
    </VStack>
  );
}

/** Asks where the user is: a room, building or place from search. located: a fix is in, so Locate me is not the advice. */
function StartPicker({ located, onPick, onBack }: { located: boolean; onPick: (from: Spot | BuildingRef) => void; onBack?: () => void }) {
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const hits = useMemo(() => (dq.trim() ? actions.closest(dq) : []), [dq]);
  return (
    <VStack gap={3}>
      <TextInput size={size} label="Where are you?" type="search" startIcon="search" hasClear hasAutoFocus={!touch}
        placeholder="Room, building or place you are at" value={q} onChange={setQ} />
      {q.trim() ? (
        <VStack isScrollable className="ui-results">
          {dq === q && !hits.length ? <Text color="secondary">Nothing matches “{q}”.</Text>
            : <List density="compact">{hits.map((h) => <HitItem key={hitKey(h)} h={h} onPick={() => onPick(h)} />)}</List>}
        </VStack>
      ) : <Text color="secondary">{located ? "Type the room number on the nearest door." : "Type the room number on the nearest door, or close this and tap Locate me."}</Text>}
      {onBack && <HStack><Button size={size} label="Keep the start" onClick={onBack} /></HStack>}
    </VStack>
  );
}
