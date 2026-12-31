import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Check, Clock } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { findQuery } from "../../camera/link";
import { hitAt, openAt, routeClock } from "../../campus/facts/hours/spotHours";
import { useLibraryHours } from "../../libraryhours/LibraryToday";
import { cutAway } from "../../map/places/cards/cutAway";
import { GroupRow, toggled } from "../../map/places/cards/GroupRow";
import { hoursSay, isWashroom } from "../../map/places/cards/rowLine";
import { Line, oneIcon, SpotDisc, SpotItem, spotSub } from "../../map/places/cards/SpotItem";
import { closedAt } from "../../map/places/closedAreas";
import { FullNote, LotRow } from "../../map/places/parking/LotRow";
import { brief, dayKind, inOrder, laterOpen, lotOf, publicKinds } from "../../map/places/parking/parking";
import { Header, size } from "../Header";
import { actions, spotKey, spotName, ui, type Spot, type UIState } from "../store";
import { byBuilding, isLong, rowName, type InBuilding } from "./results";
import { studyOrder } from "./studyOrder";
import { useTop } from "../card/kept";
import { STUDY, titleOf } from "./topics";

/** Rows shown at first and added by each tap on Show more. */
const ROWS = 20;
/** The best study spots, above the buildings. */
const BEST = 5;
/** Rows a list was left at, and its open buildings. */
const left = new WeakMap<Spot[], { more: number; opened: ReadonlySet<string> }>();
/** The sheet opens down to this row, so the pins show above it. */
const PEEK = 1;
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** A topic's places (Shortcuts.tsx), or a search's (Show all on map), pinned all at once: its pins take clicks like tags; the spots
 *  listed too, nearest first, a long list by building, each with its hours. Study spots go best first once the user's position is known:
 *  the best few, then the buildings. onReturn: to the card they were pinned from. */
export function ShownPanel({ shown: { q, spots, guess, open, best }, onReturn }: { shown: NonNullable<UIState["shown"]>; onReturn?: () => void }) {
  const { facts, dining, osm, leaveAt, gps, buildings, parking, academic } = ui.get(); // App draws this again on every change
  const hours = useLibraryHours(q === STUDY); // openAt takes them for the library's
  const [more, setMore] = useState(() => left.get(spots)?.more ?? ROWS), [opened, setOpened] = useState(() => left.get(spots)?.opened ?? new Set<string>());
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => void left.set(spots, { more, opened }));
  useTop(body, spots);
  const at = routeClock(), listed = open ?? spots, alike = useMemo(() => oneIcon(spots), [spots]), groups = useMemo(() => isLong(spots) ? byBuilding(listed) : null, [spots, listed]);
  const here = actions.here(), ranks = q === STUDY && !best && !!here, { from } = spots.length ? cutAway(spotSub(spots[0])) : {};
  useEffect(() => {
    if (!ranks) return;
    let live = true;
    // listed again: opened before the position came, the rows' distances are from the map's centre
    studyOrder(actions.closest(q, true, true) as Spot[], here, at).then((o) => live && actions.showBest(o), (e) => console.warn("study spots stay nearest first", e));
    return () => void (live = false);
  }, [ranks, spots]); // not here: it is new on every fix, and rows must not move under a finger
  const lotAt = (x: Spot) => ("kind" in x && x.kind === "lot" ? lotOf(parking, x) : undefined), later = !!parking && laterOpen(academic, at, parking.publicAfter);
  /** A car park has no hours: it is open while anyone may park there. */
  const stateOf = (x: Spot) => { const lot = lotAt(x); return !lot?.kinds.length ? openAt(x, at).state : publicKinds(lot, later).length && !closedAt(lot.x, lot.z) ? "open" : "closed"; };
  // the hours come in on their own time (facts, dining, osm)
  const [isOpen, known] = useMemo(() => {
    const states = spots.map(stateOf);
    return [spots.filter((_, i) => states[i] === "open"), states.some((x) => x !== "unknown")];
  }, [spots, facts, dining, osm, leaveAt, hours, parking, later]);
  const only = (kind: string) => spots.every((x) => "kind" in x && x.kind === kind), word = only("lot") ? "Public" : "Open";
  const clubs = only("club"); // only their building's hours are known, not when someone is in: no word of them
  const kind = spots.every(isWashroom) ? "washroom" : "place", all = !guess ? count(spots.length, "place") : spots.length === 1 ? "1 guess" : `${spots.length} guesses`;
  const lots = only("lot") && !!parking && !guess, day = lots ? dayKind(parking.terms ?? [], academic, at) : null;
  const row = (x: Spot, i?: number, inside = false) => {
    const own = openAt(x, at), said = "kind" in x ? own : { ...own, building: false }; // a washroom has no hours but its building's
    const lot = lotAt(x), { label, first = lot?.kinds.map(brief).join(", ") } = rowName(x, inside);
    const its = { "data-peek": i === Math.min(PEEK, listed.length - 1) ? "open" as const : undefined, onPick: () => actions.pickRoom(x) };
    return lots ? <LotRow key={spotKey(x)} {...its} name={label ?? spotName(x)} lot={lot} kinds={lot ? inOrder(lot) : []} isNow={stateOf(x) === "open"} day={day} away={cutAway(spotSub(x)).away} />
      : <SpotItem key={spotKey(x)} {...its} r={x} label={label} first={first} listed={alike} inside={inside} open={clubs || (inside && own.building) ? undefined : said} at={at} />;
  };
  const building = ({ b, spots: its, away }: InBuilding, i: number) => {
    const name = buildings.find((x) => x.id === b)?.name, said = b && name ? hoursSay({ ...hitAt({ id: b, name, sub: b }, at), building: false }, at) : null;
    return <GroupRow key={b} icon={<SpotDisc r={its[0]} />} title={b ? <><Text weight="semibold">{b}</Text>{name && name !== b && ` ${name}`}</> : "Outside the buildings"} line={<Line sub={count(its.length, kind)} hours={said ?? undefined} />} end={Number.isFinite(away) ? `${away} m` : undefined}
      data-peek={!best && i === Math.min(PEEK, groups!.length - 1) ? "open" : undefined} isOpen={opened.has(b)} onOpenChange={(on) => setOpened(toggled(opened, b, on))} rows={() => its.map((x) => row(x, undefined, true))} />;
  };
  const rest = (groups?.length ?? listed.length) - more;
  return (
    <VStack gap={2} ref={body}>
      <VStack gap={2} data-peek>
        <Header title={titleOf(q)} sub={`${all}, ${best ? "best first" : from ? `from ${from}` : gps.fixed ? "nearest first" : "from the map's centre"}`} back={onReturn} onClose={actions.clearShown} share={findQuery({ q, guess })} />
        {known && !clubs && (open || isOpen.length < spots.length) && <HStack>
          <ToggleButton size={size} label={`${word} now`} className="ui-filter" icon={<Clock size={16} />} pressedIcon={<Check size={16} />} isPressed={!!open} onPressedChange={(on) => (setMore(ROWS), actions.showOpen(on ? isOpen : null))}>{`${word} now · ${isOpen.length}`}</ToggleButton>
        </HStack>}
        {day && <FullNote />}
      </VStack>
      {(!groups || best) && <List density="compact" edge="flush">{listed.slice(0, groups ? BEST : more).map((x, i) => row(x, i))}</List>}
      {groups && best && <Text type="supporting" color="secondary">All by building</Text>}
      {groups && <VStack gap={0}>{groups.slice(0, more).map(building)}</VStack>}
      {!listed.length && <Text color="secondary" data-peek="open">{`None is ${word.toLowerCase()} now.`}</Text>}
      {rest > 0 && <Button size={size} label={`Show more (${rest})`} onClick={() => setMore(more + ROWS)} />}
    </VStack>
  );
}
