// Car parks in the overlay. WhereToPark: the lots by the walk from each to the place the user is going, with who may
// park there and the rate, so price trades against distance; a tap routes from that lot. LotFacts: a picked lot's kinds,
// rates, stalls and how to pay. Everything is as the university's pages printed it on Parking.checked; nothing says how full a lot is.
// The sources and their date are in Settings, Data credits (Parking.credits).
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { SquareParking } from "lucide-react";
import { useEffect, useState } from "react";
import { campusClock } from "../../campus/facts/hours";
import { minutes } from "../../route/prefs";
import { Header, size } from "../../ui/Header";
import { actions, spotName, type Building, type PoiRef, type Spot, type UIState } from "../../ui/store";
import { lotSpot, publicKinds, stallsSay, type Lot, type LotKind, type Parking } from "./parking";

/** Who is parking, saved across reloads: "visitor" pays by the hour or day, "permit" holds a permit. */
const WHO_KEY = "campusfinder.parking";
/** Lots listed: enough to trade price against the walk. */
const SHOWN = 5;
type Who = "visitor" | "permit";

/** "Hourly · $5.50 an hour, $24 a day at most", one line a kind. */
const Kinds = ({ kinds, long }: { kinds: LotKind[]; long?: boolean }) => kinds.map((k) => (
  <Text key={k.id} type={long ? "body" : "supporting"} hasTabularNumbers>
    {long ? k.detail : k.label}<Text type="inherit" color="secondary">{` · ${k.rate ?? "rate not listed"}`}</Text>
  </Text>
));

/** onPick: the lot and where its walk ends (the place, or a building's way in nearest the lot). */
export function WhereToPark({ to, s, onBack, onPick }: { to: Spot | Building; s: UIState; onBack: () => void; onPick: (lot: PoiRef, end: Spot) => void }) {
  const p = s.parking!;
  const [who, setWho] = useState<Who>(() => (localStorage.getItem(WHO_KEY) === "permit" ? "permit" : "visitor"));
  const [walks, setWalks] = useState<{ place: PoiRef & { lot: Lot; kinds: LotKind[] }; walk: { meters: number; seconds: number; end: Spot } }[] | null>(null);
  const { day, min } = campusClock();
  const kindsOf = (l: Lot) => (who === "visitor" ? publicKinds(l, day, min, p.publicAfter) : l.kinds.filter((k) => k.public === "no" && k.id !== "motorcycle")); // a car's permit: the motorcycle stalls stay on the lot's own card
  /** Past the hour reserved lots open to everyone: the list changes then. */
  const open = day % 6 === 0 || min >= p.publicAfter * 60;
  const mins = (w: { meters: number; seconds: number }) => minutes(w.meters, s.pace, w.seconds);
  useEffect(() => {
    let live = true;
    setWalks(null);
    const lots = p.lots.flatMap((lot) => { const kinds = kindsOf(lot); return kinds.length ? [{ ...lotSpot(lot), lot, kinds }] : []; });
    // each walk is the best on the user's route options; listed by its minutes, the number shown
    actions.walksTo(lots, to).then((w) => live && setWalks(w.sort((a, b) => mins(a.walk) - mins(b.walk))), () => live && setWalks([]));
    return () => void (live = false);
  }, [who, to, p, s.prefs, s.pace, open]);
  return (
    <VStack gap={3}>
      <Header title="Where to park" sub={`For ${"floors" in to ? to.name : `${spotName(to)}${"kind" in to ? "" : `, ${to.bName}`}`}`} back={onBack} />
      <SegmentedControl size={size} label="Who is parking" layout="fill" value={who} onChange={(v) => (localStorage.setItem(WHO_KEY, v), setWho(v as Who))}>
        <SegmentedControlItem value="visitor" label="Pay to park" />
        <SegmentedControlItem value="permit" label="I have a permit" />
      </SegmentedControl>
      {!walks ? <HStack gap={2} vAlign="center"><Spinner size="sm" /><Text color="secondary">Finding the shortest walks…</Text></HStack>
        : !walks.length ? <Text>No car park has a walking route to here.</Text>
        : (
          <List density="compact">
            {walks.slice(0, SHOWN).map(({ place, walk }) => (
              <ListItem key={place.name} label={place.name} align="first-line" startContent={<SquareParking size={18} />}
                description={<VStack gap={0}><Kinds kinds={place.kinds} /></VStack>}
                endContent={<Text hasTabularNumbers>{`${mins(walk)} min walk`}</Text>} onClick={() => onPick(place, walk.end)} />
            ))}
          </List>
        )}
    </VStack>
  );
}

/** A picked lot's facts, under its name and Directions. */
export function LotFacts({ lot, p }: { lot: Lot; p: Parking }) {
  const stalls = stallsSay(lot);
  return (
    <VStack gap={3}>
      <VStack gap={0.5}>
        {lot.kinds.length ? <Kinds kinds={lot.kinds} long />
          : <Text>{lot.attrs?.DETAILS ? `${lot.attrs.DETAILS} on the university’s map. ` : ""}<Text color="secondary">The university’s parking pages do not list this lot.</Text></Text>}
      </VStack>
      {stalls && <Text>{stalls}</Text>}
      {lot.kinds.some((k) => k.public !== "no") && <Text type="supporting" color="secondary">{p.payment.join(" ")}</Text>}
    </VStack>
  );
}
