// Car parks in the overlay. WhereToPark: the lots by the walk from each to the place the user is going, with who may
// park there and the rate, so price trades against distance; a tap routes from that lot. LotFacts: a picked lot's kinds,
// first rate, stalls and how full it gets on the aerial photos (LotSeen). LotDetails: how to pay, the other rates, and the photos. Kinds and rates are as the university's pages printed them on Parking.checked.
// Each source and its date are under Sources, the card's last line (a lot's: campus/facts/PlaceSources.tsx).
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Camera, Car, Construction, CreditCard, MoveVertical, SquareParking, SquareParkingOff, Ticket } from "lucide-react";
import { useEffect, useState } from "react";
import { academicDay, offSay } from "../../../campus/facts/hours/academic";
import { campusIso } from "../../../campus/facts/hours/hours";
import { fit, payHint } from "../../../campus/facts/hints";
import { heightLimit } from "../../../campus/facts/osmFacts";
import { lower } from "../../../campus/facts/roomFacts";
import { Sources } from "../../../campus/facts/Sources";
import { sceneDate } from "../../../life/clock";
import { minutes } from "../../../route/prefs";
import { Fold } from "../../../ui/card/Fold";
import { Guess } from "../../../ui/card/Guess";
import { Status } from "../../../ui/card/Status";
import { Header, size } from "../../../ui/Header";
import { recall, remember } from "../../../ui/settings/labels";
import { actions, spotName, ui, type Building, type PoiRef, type Spot, type UIState } from "../../../ui/store";
import { photoOf } from "../../../campus/years/years";
import { closedAt } from "../closedAreas";
import { LotDrawing, LotSeen, PastLot, Years } from "./LotSeen";
import { dayKind, hourSay, laterOpen, lotSpot, publicKinds, ratesRow, type Lot, type LotKind, type Parking } from "./parking";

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
  const p = s.parking!, rates = ratesRow(p);
  const [who, setWho] = useState<Who>(() => (recall(WHO_KEY) === "permit" ? "permit" : "visitor"));
  const [walks, setWalks] = useState<{ place: PoiRef & { lot: Lot; kinds: LotKind[] }; walk: { meters: number; seconds: number; end: Spot } }[] | null>(null);
  /** Reserved lots are open to everyone by now: the list changes then. */
  const open = laterOpen(s.academic, sceneDate(location.search), p.publicAfter);
  const kindsOf = (l: Lot) => (who === "visitor" ? publicKinds(l, open) : l.kinds.filter((k) => k.public === "no" && k.id !== "motorcycle")); // a car's permit: the motorcycle stalls stay on the lot's own card
  const mins = (w: { meters: number; seconds: number }) => minutes(w.meters, s.pace, w.seconds);
  useEffect(() => {
    let live = true;
    setWalks(null);
    const lots = p.lots.flatMap((lot) => { const kinds = closedAt(lot.x, lot.z) ? [] : kindsOf(lot); return kinds.length ? [{ ...lotSpot(lot), lot, kinds }] : []; });
    // each walk is the best on the user's route options; listed by its minutes, the number shown
    actions.walksTo(lots, to).then((w) => live && setWalks(w.sort((a, b) => mins(a.walk) - mins(b.walk))), () => live && setWalks([]));
    return () => void (live = false);
  }, [who, to, p, s.prefs, s.pace, open]);
  return (
    <VStack gap={3}>
      <Header title="Where to park" sub={`For ${"floors" in to ? to.name : `${spotName(to)}${"kind" in to ? "" : `, ${to.bName}`}`}`} back={onBack} />
      <SegmentedControl size={size} label="Who is parking" layout="fill" value={who} onChange={(v) => (remember(WHO_KEY, v), setWho(v as Who))}>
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
      {!!walks?.length && rates && <Sources list={[rates]} />}
    </VStack>
  );
}

/** What the pages say of a kind past its name: "Campus Service Centre, not sold online". */
const said = (k: LotKind) => (k.detail === k.label ? undefined : (/\((.+)\)$/.exec(k.detail)?.[1] ?? k.detail).replace(/^./, (c) => c.toUpperCase()));

/** One way to park and its price, large for the first, which most ask for; an evening rate goes under it, and for a permit who it is for and where it is sold. */
function Price({ k, first }: { k: LotKind; first?: boolean }) {
  const [rate, ...more] = k.rate?.split("; ") ?? [], note = (!first || k.public === "no") && said(k);
  return (
    <VStack gap={0}>
      <Text type="supporting">{k.label}</Text>
      <Text type={first ? "large" : "body"} weight={first ? "semibold" : undefined} color={rate ? undefined : "secondary"} hasTabularNumbers>{rate ?? "Rate not listed"}</Text>
      {!!more.length && <Text color="secondary" hasTabularNumbers>{more.join("; ")}</Text>}
      {note && <Text color="secondary">{note}</Text>}
    </VStack>
  );
}
/** A lot's ways to park: what anyone can use, before the permits. */
const inOrder = (lot: Lot) => [...lot.kinds].sort((a, b) => +(a.public === "no") - +(b.public === "no"));

/** A picked lot's facts, under its name and Directions, in the order a driver asks: can I park here now, what does it
 *  cost, how full it gets, how big is it. The other rates, how to pay and the photos fold (LotDetails). */
export function LotFacts({ lot, p }: { lot: Lot; p: Parking }) {
  const shut = ui.get().year === null && closedAt(lot.x, lot.z);
  const s = lot.stalls, limit = heightLimit(ui.get().osm?.lots[lot.name]);
  if (!lot.kinds.length) return <Text>{lot.attrs?.DETAILS ? `${lot.attrs.DETAILS} on the university’s map. ` : ""}<Text color="secondary">The university’s parking pages do not list this lot.</Text></Text>;
  const { academic, year } = ui.get(), at = sceneDate(location.search), today = academicDay(academic, campusIso(at).slice(0, 10));
  const now = publicKinds(lot, laterOpen(academic, at, p.publicAfter)).length > 0;
  const later = lot.kinds.some((k) => k.public === "later");
  return (
    <VStack gap={3}>
      <VStack gap={3} data-peek="open">
        {shut ? <Status tone="error" icon={Construction} say="Closed" when={`· ${shut.note}`} /> : <Status tone={now ? "success" : "error"} icon={now ? SquareParking : SquareParkingOff} say={now ? "Open to the public now" : "Permit only now"}
          when={[!now && later && `· public from ${hourSay(p.publicAfter)}`, later && today.kind === "closure" && `· ${offSay(today)}`].filter(Boolean).join(" ") || undefined} />}
        <Price k={inOrder(lot)[0]} first />
      </VStack>
      {year === null ? !shut && <LotSeen lot={lot} kind={dayKind(p.terms ?? [], academic, at)} /> : <PastLot lot={lot} photo={photoOf(p, year)} year={year} />}
      {s && (
        <HStack gap={2} vAlign="start">
          <Car size={18} aria-hidden className="ui-fact-icon" />
          <Text hasTabularNumbers>{s.basis === "estimate" ? <Guess what="The number of spaces is a guess" why="It is worked out from the paved area. No source gives a count for this lot.">{`About ${s.n}`}</Guess> : s.n}{s.n === 1 ? " space" : " spaces"}
            {s.accessible ? <Text color="secondary">{` · ${s.accessible} accessible`}</Text> : null}</Text>
        </HStack>
      )}
      {limit && (
        <HStack gap={2} vAlign="start">
          <MoveVertical size={18} aria-hidden className="ui-fact-icon" />
          <Text hasTabularNumbers>{`Height limit ${limit}`}</Text>
        </HStack>
      )}
    </VStack>
  );
}

/** The rest of a lot's card, as closed sections: how to pay, the other rates and who each permit is for, and the lot on the aerial photos. */
export function LotDetails({ lot, p }: { lot: Lot; p: Parking }) {
  if (!lot.kinds.length) return null;
  const [first, ...rest] = inOrder(lot), rates = rest.every((k) => k.public === "no") ? "Permits" : "Other rates";
  const photos = p.photos ?? [], shot = photos.filter((x) => lot.photos?.[x.year] != null), drawn = ui.get().year === null && !!lot.seen;
  return <>
    {first.public !== "no" && (
      <Fold value="pay" icon={CreditCard} title="How to pay" hint={payHint("How to pay", p.payment)}>
        <VStack gap={2}>{[...p.payment, said(first)].map((n) => n && <Text key={n}>{n}</Text>)}</VStack>
      </Fold>
    )}
    {!!rest.length && (
      <Fold value="rates" icon={Ticket} title={rates} hint={fit(rates, rest.map((k) => lower(k.label.replace(/ permit$/, ""))))}>
        <VStack gap={3}>{rest.map((k) => <Price key={k.id} k={k} />)}</VStack>
      </Fold>
    )}
    {(drawn || shot.length > 1) && (
      <Fold value="photos" icon={Camera} title="Seen from above" hint={shot.length > 1 ? `${shot[0].year} to ${shot[shot.length - 1].year}` : "September 2026"}>
        <VStack gap={3}>
          {drawn && <LotDrawing lot={lot} />}
          <Years lot={lot} photos={photos} />
        </VStack>
      </Fold>
    )}
  </>;
}
