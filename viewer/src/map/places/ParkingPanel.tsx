// Car parks in the overlay. WhereToPark: the lots by the walk from each to the place the user is going, with who may
// park there and the rate, so price trades against distance; a tap routes from that lot. LotFacts: a picked lot's kinds,
// rates, stalls and how to pay. Everything is as the university's pages printed it on Parking.checked; nothing says how full a lot is.
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { SquareParking } from "lucide-react";
import { useEffect, useState } from "react";
import { campusClock } from "../../campus/facts/hours";
import { minutes, PRESETS, presetOf } from "../../route/prefs";
import { Header, size } from "../../ui/Header";
import { actions, spotName, type PoiRef, type Spot, type UIState } from "../../ui/store";
import { lotSpot, publicKinds, stallsSay, type Lot, type LotKind, type Parking } from "./parking";

/** Who is parking, saved across reloads: "visitor" pays by the hour or day, "permit" holds a permit. */
const WHO_KEY = "campusfinder.parking";
/** Lots listed: enough to trade price against the walk. */
const SHOWN = 5;
type Who = "visitor" | "permit";

const Source = ({ p }: { p: Parking }) => (
  <Text type="supporting" color="secondary">
    {`${p.ratesYear} rates, read ${p.checked} from `}<Link href={p.sources.find} type="supporting" isExternalLink>Find Parking</Link>{" and "}
    <Link href={p.sources.rates} type="supporting" isExternalLink>Parking Rates</Link>. Rates and rules change: check the signs at the lot.
  </Text>
);
/** "Hourly · $5.50 an hour, $24 a day at most", one line a kind. */
const Kinds = ({ kinds, long }: { kinds: LotKind[]; long?: boolean }) => kinds.map((k) => (
  <Text key={k.id} type={long ? "body" : "supporting"} hasTabularNumbers>
    {long ? k.detail : k.label}<Text type="inherit" color="secondary">{` · ${k.rate ?? "rate not listed"}`}</Text>
  </Text>
));

export function WhereToPark({ to, s, onBack, onPick }: { to: Spot; s: UIState; onBack: () => void; onPick: (lot: PoiRef) => void }) {
  const p = s.parking!;
  const [who, setWho] = useState<Who>(() => (localStorage.getItem(WHO_KEY) === "permit" ? "permit" : "visitor"));
  const [walks, setWalks] = useState<{ place: PoiRef & { lot: Lot; kinds: LotKind[] }; walk: { meters: number; seconds: number } }[] | null>(null);
  const { day, min } = campusClock();
  const kindsOf = (l: Lot) => (who === "visitor" ? publicKinds(l, day, min, p.publicAfter) : l.kinds.filter((k) => k.public === "no" && k.id !== "motorcycle")); // a car's permit: the motorcycle stalls stay on the lot's own card
  /** Reserved lots that open to everyone later today, left out of a visitor's list until then. */
  const later = who === "visitor" && p.lots.some((l) => l.kinds.some((k) => k.public === "later") && !publicKinds(l, day, min, p.publicAfter).some((k) => k.public === "later"));
  /** The walks are ranked by route cost: on any preference but Best, a longer walk that fits it better comes first. */
  const preset = presetOf(s.prefs), order = preset === "best" ? "Shortest walk first."
    : `Best walk first on your route options (${PRESETS.find((x) => x.id === preset)?.label ?? "Custom"}), so a longer one that fits them can come first.`;
  useEffect(() => {
    let live = true;
    setWalks(null);
    const lots = p.lots.flatMap((lot) => { const kinds = kindsOf(lot); return kinds.length ? [{ ...lotSpot(lot), lot, kinds }] : []; });
    actions.walksTo(lots, to).then((w) => live && setWalks(w), () => live && setWalks([]));
    return () => void (live = false);
  }, [who, to, p, s.prefs, later]);
  return (
    <VStack gap={3}>
      <Header title="Where to park" sub={`For ${spotName(to)}${"kind" in to ? "" : `, ${to.bName}`}`} back={onBack} />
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
                endContent={<Text hasTabularNumbers>{`${minutes(walk.meters, s.pace, walk.seconds)} min walk`}</Text>} onClick={() => onPick(place)} />
            ))}
          </List>
        )}
      <VStack gap={1}>
        <Text type="supporting" color="secondary">
          {`${order} ${who === "permit" ? "Which lots your permit covers is on the permit." : "Nothing here says how full a lot is."}`}
          {later && " Reserved lots that open to everyone after 3:30 p.m. on weekdays are left out until then."}
        </Text>
        <Source p={p} />
      </VStack>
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
      {lot.kinds.some((k) => k.public !== "no") && <VStack gap={0.5}>{p.payment.map((t) => <Text key={t} color="secondary">{t}</Text>)}</VStack>}
      <Source p={p} />
    </VStack>
  );
}
