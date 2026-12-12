// Car parks in the overlay. WhereToPark: the lots by the walk from each to the place the user is going, with who may
// park there and the rate, so price trades against distance; a tap routes from that lot. LotFacts: a picked lot's kinds,
// rates, stalls, how full it gets on the aerial photos (LotSeen) and how to pay. Kinds and rates are as the university's pages printed them on Parking.checked.
// Each source and its date are under Sources, the card's last line.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Banknote, Car, Clock, SquareParking } from "lucide-react";
import { useEffect, useState } from "react";
import { campusClock } from "../../campus/facts/hours";
import { Sources } from "../../campus/facts/Sources";
import { readOn, type FactSource } from "../../campus/facts/sources";
import { minutes } from "../../route/prefs";
import { Header, size } from "../../ui/Header";
import { actions, spotName, type Building, type PoiRef, type Spot, type UIState } from "../../ui/store";
import { LotSeen, Years } from "./LotSeen";
import { hourSay, lotSpot, publicKinds, type Lot, type LotKind, type Parking } from "./parking";

/** Who is parking, saved across reloads: "visitor" pays by the hour or day, "permit" holds a permit. */
const WHO_KEY = "campusfinder.parking";
/** Lots listed: enough to trade price against the walk. */
const SHOWN = 5;
type Who = "visitor" | "permit";

/** "Hourly · $5.50 an hour, $24 a day at most", one line a kind. */
const Kinds = ({ kinds }: { kinds: LotKind[] }) => kinds.map((k) => (
  <Text key={k.id} type="supporting" hasTabularNumbers>
    {k.label}<Text type="inherit" color="secondary">{` · ${k.rate ?? "rate not listed"}`}</Text>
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

/** The sources behind a lot's card, each only when the lot has something from it. */
function sourcesOf(lot: Lot, p: Parking): FactSource[] {
  const s = lot.stalls, credit = (what: RegExp) => p.credits.find((c) => what.test(c.what));
  const pages = credit(/rates/), osm = credit(/stall counts/), photo = credit(/^Aerial photo/), years = Object.keys(lot.photos ?? {}).length;
  return [
    ...(pages ? [{ what: "Who may park, and rates", kind: "fact" as const, source: pages.source, url: p.sources.rates, date: readOn(p.checked) }] : []),
    ...(s && osm ? [{
      what: "Number of spaces", kind: s.basis === "estimate" ? "guess" as const : "fact" as const, source: osm.source, url: osm.url, date: "read date not recorded",
      note: s.basis === "estimate" ? "Estimated from the lot’s paved area, and never below the cars seen on the photo." : undefined,
    }] : []),
    ...(s && lot.seen && photo ? [{
      what: "How full at midday", kind: "guess" as const, source: photo.source, url: photo.url, date: "latest photo September 2026",
      note: `Cars counted by software on ${years > 1 ? `${years} years of aerial photos` : "an aerial photo"}.`,
    }] : []),
  ];
}

/** A picked lot's facts, under its name and Directions, in the order a driver asks: can I park here now, what does it
 *  cost, how big is it, how full it gets. The long wording of each kind and how to pay fold under Details. */
export function LotFacts({ lot, p }: { lot: Lot; p: Parking }) {
  const s = lot.stalls;
  if (!lot.kinds.length) return <Text>{lot.attrs?.DETAILS ? `${lot.attrs.DETAILS} on the university’s map. ` : ""}<Text color="secondary">The university’s parking pages do not list this lot.</Text></Text>;
  const { day, min } = campusClock();
  const now = publicKinds(lot, day, min, p.publicAfter).length > 0;
  const later = lot.kinds.some((k) => k.public === "later");
  const pays = lot.kinds.some((k) => k.public !== "no");
  const notes = lot.kinds.filter((k) => k.detail !== k.label).map((k) => k.detail);
  return (
    <VStack gap={3}>
      <HStack gap={2} vAlign="start" data-peek>
        <Clock size={16} aria-hidden className="ui-fact-icon" />
        <Text>
          <Text weight="semibold">{now ? "Open to the public now" : "Permit only now"}</Text>
          {!now && later && <Text color="secondary">{` · public from ${hourSay(p.publicAfter)}`}</Text>}
        </Text>
      </HStack>
      <HStack gap={2} vAlign="start">
        <Banknote size={16} aria-hidden className="ui-fact-icon" />
        <StackItem size="fill">
          <VStack gap={2}>
            {lot.kinds.map((k) => (
              <VStack key={k.id} gap={0}>
                <Text>{k.label}</Text>
                <Text color="secondary" hasTabularNumbers>{k.rate ?? "Rate not listed"}</Text>
              </VStack>
            ))}
          </VStack>
        </StackItem>
      </HStack>
      {s && (
        <HStack gap={2} vAlign="start">
          <Car size={16} aria-hidden className="ui-fact-icon" />
          <Text hasTabularNumbers>{`${s.basis === "estimate" ? "About " : ""}${s.n} ${s.n === 1 ? "space" : "spaces"}`}
            {s.accessible ? <Text color="secondary">{` · ${s.accessible} accessible`}</Text> : null}</Text>
        </HStack>
      )}
      <LotSeen lot={lot} terms={p.terms ?? []} />
      <Divider />
      <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">Details</Text>}>
        <VStack gap={2} paddingBlock={2}>
          {notes.map((n) => <Text key={n}>{n}</Text>)}
          {pays && p.payment.map((x) => <Text key={x}>{x}</Text>)}
          <Years lot={lot} photos={p.photos ?? []} />
        </VStack>
      </Collapsible>
      <Sources list={sourcesOf(lot, p)} />
    </VStack>
  );
}
