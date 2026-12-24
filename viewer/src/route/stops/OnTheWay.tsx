// Add stop, before anything is typed: a kind of place, and the few of them that add least to the route on screen, each with the minutes
// it adds and whether it is open when the walker gets there. A tap puts it in the route where it adds least.
import { HStack } from "@astryxdesign/core/HStack";
import { List } from "@astryxdesign/core/List";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useState } from "react";
import { openAt, routeClock } from "../../campus/facts/hours/spotHours";
import { KINDS, KindTiles, type KindAsked } from "../../map/places/cards/NearestPanel";
import { OpenNow, SpotItem } from "../../map/places/cards/SpotItem";
import { rowWords } from "../../ui/search/results";
import { actions, buildingOf, spotKey, spotName, type Spot, type UIState } from "../../ui/store";
import { minutes } from "../prefs";
import type { OnWay } from "./search";

const SHOWN = 3;
/** Two of a name on one floor are one choice: all-gender washrooms come in pairs, door by door. */
const once = (found: OnWay<Spot>[]) => {
  const words = rowWords(found.map((x) => x.place)), seen = new Set<string>();
  const key = ({ place: p }: OnWay<Spot>) => [words(p).label ?? spotName(p), "kind" in p ? p.floorId ?? p.within : `${p.b}/${p.level}`].join();
  return found.filter((x) => !seen.has(key(x)) && !!seen.add(key(x))).slice(0, SHOWN);
};
const kind = (id: string) => KINDS.find((k) => k.id === id)!;
/** Food is outlets here: a vending machine is nearly always the least way round, and would fill the list. */
const ASKED: KindAsked[] = [kind("cafe"), { ...kind("food"), kinds: ["food", "cafe"] }, ...["washroom", "water", "microwave", "atm"].map(kind)];
/** The kind asked for last, for the next stop. */
let last = ASKED[0];

/** What a stop adds, in the minutes the two routes say. */
const addsSay = (n: number) => (n > 0 ? `${n} min longer` : n < 0 ? `${-n} min shorter` : "Same time");

export function OnTheWay({ s, r, onAdded }: { s: UIState; r: NonNullable<UIState["route"]>; onAdded: () => void }) {
  const [asked, setAsked] = useState(last);
  /** leave: when the walk was taken to start; was: the minutes without a stop; any: the map data has such places. */
  const [got, setGot] = useState<{ from: Spot; leave: Date; was: number; any: boolean; found: OnWay<Spot>[] } | "failed" | null>(null);
  useEffect(() => {
    last = asked;
    setGot(null);
    if (r.busy || r.meters === undefined) return;
    const off = new AbortController(), leave = routeClock(), all = actions.ofKind(asked.kinds);
    // a GPS start is where you were then: from where you are now, as App.tsx adds a stop
    const from = ("kind" in r.from && r.from.kind === "here" && actions.here()) || r.from, inside = buildingOf(from);
    const shown = minutes(r.meters, s.pace, r.seconds);
    actions.detours(from, r.stops, !!r.loop, all, { n: 2 * SHOWN, leave, signal: off.signal,
      fits: (p, there) => openAt(p, new Date(leave.getTime() + there * 60_000), inside).state !== "closed" })
      .then((d) => off.signal.aborted || setGot({ from, leave, was: from === r.from ? shown : d.minutes ?? shown, any: !!all.length, found: once(d.found) }),
        (e) => off.signal.aborted || (console.error(e), setGot("failed")));
    return () => off.abort();
  }, [asked, r.stops, r.meters, r.seconds, r.loop, r.busy, s.prefs, s.pace, s.leaveAt, s.buildings.length, s.facts, s.dining, s.osm]);
  const words = rowWords(got && got !== "failed" ? got.found.map((x) => x.place) : []);
  return (
    <VStack gap={3}>
      <VStack gap={1}>
        <Text weight="semibold">On the way</Text>
        <KindTiles of={ASKED} label="On the way" value={asked} onChange={setAsked} />
      </VStack>
      {!got ? <HStack gap={2} vAlign="center" role="status"><Spinner size="sm" /><Text color="secondary">Finding the least way round…</Text></HStack>
        : got === "failed" ? <Text role="status">The walks could not be worked out. Check your connection, then pick a kind again.</Text>
        : !got.found.length ? <Text role="status">{got.any ? `No ${asked.one} on the map can be reached without a card and is open when you get there.` : `No ${asked.one} is in the map data.`}</Text>
        : <>
          <List density="compact">
            {got.found.map((x) => {
              const at = new Date(got.leave.getTime() + x.there * 60_000), open = openAt(x.place, at, buildingOf(got.from));
              const b = buildingOf(x.place), { label = spotName(x.place), sub } = words(x.place);
              return <SpotItem key={spotKey(x.place)} r={x.place} label={b && !label.includes(b) ? `${label}, ${b}` : label} sub={sub} status={open.state === "unknown" ? "Hours not known" : <OpenNow open={open} at={at} />}
                end={<Text weight="semibold" hasTabularNumbers>{addsSay(x.minutes - got.was)}</Text>}
                onPick={() => (void actions.tour(got.from, x.stops, true, !!r.loop), onAdded())} />;
            })}
          </List>
          <Text type="supporting" color="secondary">Least extra time first. Without places closed by then or behind a card door.{got.found.some((x) => "kind" in x.place && x.place.within) && " Where only the building is known, the time is to its door."}</Text>
        </>}
    </VStack>
  );
}
