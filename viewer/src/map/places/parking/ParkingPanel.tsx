// Car parks in the overlay. WhereToPark: the lots by the walk from each to the place the user is going, with who may
// park there and the rate, so price trades against distance; a tap routes from that lot. LotState: whether anyone may park in a picked lot now.
// LotLines: a line each for what it costs, how full it gets, how big it is and how it looks from above. Kinds and rates are as the university's pages printed them on Parking.checked.
// Each source and its date are under Sources, the card's last line (a lot's: campus/facts/PlaceSources.tsx).
import { HStack } from "@astryxdesign/core/HStack";
import { List } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Camera, Car, Construction, CreditCard, Gauge, MoveVertical, SquareParking, SquareParkingOff, Ticket } from "lucide-react";
import { useEffect, useState } from "react";
import { academicDay, offSay } from "../../../campus/facts/hours/academic";
import { campusIso } from "../../../campus/facts/hours/hours";
import { heightLimit } from "../../../campus/facts/osmFacts";
import { Sources } from "../../../campus/facts/Sources";
import { sceneDate } from "../../../life/clock";
import { minutes } from "../../../route/prefs";
import { Fact, Fold } from "../../../ui/card/Fold";
import { Guess } from "../../../ui/card/Guess";
import { Status } from "../../../ui/card/Status";
import { Header, size } from "../../../ui/Header";
import { recall, remember } from "../../../ui/settings/labels";
import { actions, spotName, ui, type Building, type PoiRef, type Spot, type UIState } from "../../../ui/store";
import { photoOf } from "../../../campus/years/years";
import { closedAt } from "../closedAreas";
import { FullNote, LotRow } from "./LotRow";
import { FullHint, howFull, LotDrawing, PastLot, Years } from "./LotSeen";
import { dayKind, hourSay, inOrder, laterOpen, lotSpot, permitLines, priceLines, publicKinds, ratesRow, type Lot, type LotKind, type Parking } from "./parking";

/** Who is parking, saved across reloads: "visitor" pays by the hour or day, "permit" holds a permit. */
const WHO_KEY = "campusfinder.parking";
/** Lots listed: enough to trade price against the walk. */
const SHOWN = 5;
type Who = "visitor" | "permit";

/** onPick: the lot and where its walk ends (the place, or a building's way in nearest the lot). */
export function WhereToPark({ to, s, onBack, onClose, onPick }: { to: Spot | Building; s: UIState; onBack: () => void; onClose: () => void; onPick: (lot: PoiRef, end: Spot) => void }) {
  const p = s.parking!, rates = ratesRow(p);
  const [who, setWho] = useState<Who>(() => (recall(WHO_KEY) === "permit" ? "permit" : "visitor"));
  const [walks, setWalks] = useState<{ place: PoiRef & { lot: Lot; kinds: LotKind[] }; walk: { meters: number; seconds: number; end: Spot } }[] | null>(null);
  /** Reserved lots are open to everyone by now: the list changes then. */
  const at = sceneDate(location.search), open = laterOpen(s.academic, at, p.publicAfter), day = dayKind(p.terms ?? [], s.academic, at);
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
      <Header title="Where to park" sub={`For ${"floors" in to ? to.name : `${spotName(to)}${"kind" in to ? "" : `, ${to.bName}`}`}`} back={onBack} onClose={onClose} />
      <SegmentedControl size={size} label="Who is parking" layout="fill" value={who} onChange={(v) => (remember(WHO_KEY, v), setWho(v as Who))}>
        <SegmentedControlItem value="visitor" label="Pay to park" />
        <SegmentedControlItem value="permit" label="I have a permit" />
      </SegmentedControl>
      {!walks ? <HStack gap={2} vAlign="center"><Spinner size="sm" /><Text color="secondary">Finding the shortest walks…</Text></HStack>
        : !walks.length ? <Text>No car park has a walking route to here.</Text>
        : <>
          <FullNote />
          <List density="compact" edge="flush">
            {walks.slice(0, SHOWN).map(({ place, walk }) => <LotRow key={place.name} name={place.name} lot={place.lot} kinds={place.kinds} isNow day={day} away={`${mins(walk)} min walk`} onPick={() => onPick(place, walk.end)} />)}
          </List>
        </>}
      {!!walks?.length && rates && <Sources list={[rates]} />}
    </VStack>
  );
}

/** What the pages say of a kind past its name: "Campus Service Centre, not sold online". */
const said = (k: LotKind) => (k.detail === k.label ? undefined : (/\((.+)\)$/.exec(k.detail)?.[1] ?? k.detail).replace(/^./, (c) => c.toUpperCase()));

/** One way to park: its price, and for whom and where it is sold. */
const Rate = ({ k }: { k: LotKind }) => (
  <VStack gap={0}>
    <Text type="supporting">{k.label}</Text>
    <Text hasTabularNumbers>{k.rate ?? "Rate not listed"}</Text>
    {said(k) && <Text color="secondary">{said(k)}</Text>}
  </VStack>
);

/** What a picked lot's card answers first: can I park here now. */
export function LotState({ lot, p }: { lot: Lot; p: Parking }) {
  const { academic, year } = ui.get(), shut = year === null && closedAt(lot.x, lot.z);
  if (!lot.kinds.length) return <Text>{lot.attrs?.DETAILS ? `${lot.attrs.DETAILS} on the university’s map. ` : ""}<Text color="secondary">The university’s parking pages do not list this lot.</Text></Text>;
  const at = sceneDate(location.search), today = academicDay(academic, campusIso(at).slice(0, 10));
  const now = publicKinds(lot, laterOpen(academic, at, p.publicAfter)).length > 0, later = lot.kinds.some((k) => k.public === "later");
  return <>
    {shut ? <Status tone="error" icon={Construction} say="Closed" when={`· ${shut.note}`} /> : <Status tone={now ? "success" : "error"} icon={now ? SquareParking : SquareParkingOff} say={now ? "Open to the public now" : "Permit only now"}
      when={[!now && later && `· public from ${hourSay(p.publicAfter)}`, later && today.kind === "closure" && `· ${offSay(today)}`].filter(Boolean).join(" ") || undefined} />}
    {year !== null && <PastLot lot={lot} photo={photoOf(p, year)} year={year} />}
  </>;
}

/** The rest a driver asks, in that order, among the card's closed sections. */
export function LotLines({ lot, p }: { lot: Lot; p: Parking }) {
  const { academic, year, osm } = ui.get(), kinds = inOrder(lot), [first] = kinds, s = lot.stalls, limit = heightLimit(osm?.lots[lot.name]);
  const isPermit = first?.public === "no", two = !isPermit && first?.rate?.split("; ");
  const { price, note, most }: Partial<ReturnType<typeof priceLines>> = !first ? {} : isPermit ? permitLines(kinds) : two && two.length === 2 ? { price: two[0], note: two[1] } : priceLines(first);
  const full = year === null && !closedAt(lot.x, lot.z) ? howFull(lot, dayKind(p.terms ?? [], academic, sceneDate(location.search))) : null;
  const photos = p.photos ?? [], shot = photos.filter((x) => lot.photos?.[x.year] != null), drawn = year === null && !!lot.seen, years = <Years lot={lot} photos={photos} />;
  return <>
    {first && (
      <Fold value="price" data-peek="open" icon={isPermit ? Ticket : CreditCard} title={isPermit ? "Permits" : kinds.some((k) => k.public === "no") ? "Price and permits" : "Price"} hint={price} sub={[note, most].filter(Boolean).join(", ") || undefined}>
        <VStack gap={3}>
          {kinds.map((k) => <Rate key={k.id} k={k} />)}
          {!isPermit && <VStack gap={0}><Text type="supporting">How to pay</Text>{p.payment.map((x) => <Text key={x}>{x}</Text>)}</VStack>}
        </VStack>
      </Fold>
    )}
    {full && <Fold value="full" data-peek="open" icon={Gauge} title="How full" hint={<FullHint {...full} />}><VStack gap={3}><Text>{full.why}</Text>{years}</VStack></Fold>}
    {s && <Fact icon={Car} title={s.n === 1 ? "Space" : "Spaces"} hint={<>{s.basis === "estimate" ? <Guess what="The number of spaces is a guess" why="It is worked out from the paved area. No source gives a count for this lot.">{`About ${s.n}`}</Guess> : s.n}{!!s.accessible && `, ${s.accessible} accessible`}</>} />}
    {limit && <Fact icon={MoveVertical} title="Height limit" hint={limit} />}
    {!!first && (drawn || (!full && shot.length > 1)) && (
      <Fold value="photos" icon={Camera} title="Seen from above" hint={drawn ? "September 2026" : `${shot[0].year} to ${shot[shot.length - 1].year}`}>
        <VStack gap={3}>{drawn && <LotDrawing lot={lot} />}{!full && years}</VStack>
      </Fold>
    )}
  </>;
}
