// My day: the week someone typed in, day by day from today, with the walk and whether the break is long enough between two
// entries, somewhere to eat or study in a long one, and what is next on top. The list lives on this device only (day.ts).
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarRange, ChevronRight, Footprints, Navigation, Pencil, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { loadAcademic } from "../campus/facts/facts";
import { academicDay, classesOff, offSay } from "../campus/facts/hours/academic";
import { campusClock, campusIso, fromCampusIso } from "../campus/facts/hours/hours";
import { plusDays } from "../courses/courses";
import { sceneDate } from "../life/clock";
import { cutAway } from "../map/places/cards/cutAway";
import { HUES, ICONS } from "../map/places/cards/SpotItem";
import { presetOf, PRESETS } from "../route/prefs";
import { Disc } from "../ui/card/Disc";
import { Header, size } from "../ui/Header";
import { actions, buildingOf, isSpot, spotKey, spotName, type Hit, type Spot, type UIState } from "../ui/store";
import { clock, gapSay, leaveBy, legsOf, nameOf, nextUp, onDay, readDay, saveDay, span, type Entry } from "./day";
import { EntryForm } from "./EntryForm";
import { LONG, pausesOn, placeOf, samePlace, walkBetween, walkMin, type Pause, type Walk } from "./ways";

/** What App holds of it, so Back leaves the form first: the entry being changed, or a new one. */
export interface DayOpen { form?: Entry | "new" }

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** The width of a row's times, so names, walks and places start on one line. */
const TIMES_W = 44;
const DOT = " · ";

/** Off on a route, leaving at a campus time (now, once that is past). */
function go(at: string, now: Date, start: () => Promise<void>) {
  const leave = fromCampusIso(at).getTime();
  actions.setLeaveAt(leave > now.getTime() ? leave : null);
  void start();
}

/** The walk between two places, undefined while it is looked for, null when there is none; the last one stays while one to the
 *  same place is looked for, as from a position that moves. */
function useWalk(s: UIState, from: Hit | null | undefined, to: Hit | undefined, at: string): Walk | null | undefined {
  const [got, setGot] = useState<{ to: Hit; walk: Walk | null }>();
  useEffect(() => {
    if (!from || !to) return;
    let live = true;
    walkBetween(s, from, to, at).then((walk) => live && setGot({ to, walk }), () => live && setGot({ to, walk: null }));
    return () => void (live = false);
  }, [from, to, at, s.prefs, s.pace, s.buildings.length, s.facts, s.dining, s.osm]);
  return got && got.to === to ? got.walk : undefined;
}

const TONE = { late: "var(--color-text-red)", tight: "var(--color-text-yellow)", ok: undefined };

/** Between two entries: the break, the walk and the verdict; a tap opens the walk as a route. closed: the university is, that day, and the
 *  usual hours of food and study spots say nothing of it: none is offered. */
function Leg({ s, leg: { from, to, free }, after, closed, date, now }: { s: UIState; leg: ReturnType<typeof legsOf>[number]; after: boolean; closed: boolean; date: string; now: Date }) {
  const same = samePlace(from, to), a = from.place && placeOf(from.place), b = to.place && placeOf(to.place), at = `${date}T${from.end}`;
  const w = useWalk(s, same ? null : a, b ?? undefined, at), [pauses, setPauses] = useState<Pause[] | null>(null);
  useEffect(() => {
    if (!w || closed) return;
    let live = true;
    pausesOn(s, w, at, free).then((p) => live && setPauses(p), () => live && setPauses([]));
    return () => void (live = false);
  }, [w, closed, at, free]);
  const g = gapSay(free, same ? 0 : w ? walkMin(w, s.pace) : null);
  const why = !from.place || !to.place ? `Add a place to ${from.place ? nameOf(to) : nameOf(from)} to see the walk`
    : !a || !b ? "" : !same && w === undefined ? "Finding the walk…" : w === null ? "No walking route found on your route options" : "";
  return <>
    <ListItem label={<Text hasTabularNumbers>{g.say}</Text>}
      description={(g.verdict || why || after) && <Text type="supporting" color="secondary" hasTabularNumbers>
        {after && `From ${nameOf(from)}, which ends later${g.verdict || why ? DOT : ""}`}
        {g.verdict ? <span style={{ color: TONE[g.state!], fontWeight: g.state === "late" ? "var(--font-weight-semibold)" : undefined }}>{g.verdict}</span> : why}
      </Text>}
      startContent={<HStack width={TIMES_W} hAlign="center"><Footprints size={18} aria-hidden color="var(--color-icon-secondary)" /></HStack>}
      endContent={w && <ChevronRight size={18} aria-hidden />}
      onClick={w ? () => go(at, now, () => actions.route(w.from, w.to)) : undefined} />
    {/* room for the two to come, or they would push the panel's buttons away from under a finger */}
    {!pauses && free >= LONG && a && b && !same && !closed && w !== null && [0, 1].map((i) => <ListItem key={i} label={<Skeleton index={i} height="var(--spacing-8)" />} />)}
    {w && pauses?.map((p) => <PauseItem key={spotKey(p.place)} p={p} onPick={() => go(at, now, () => actions.tour(w.from, [p.stop, w.to], true, false))} />)}
  </>;
}

/** Somewhere to spend the break: a tap opens the way by there. */
function PauseItem({ p, onPick }: { p: Pause; onPick: () => void }) {
  const b = buildingOf(p.place), name = spotName(p.place), kind = "kind" in p.place ? p.place.kind : "study";
  return (
    <ListItem label={b ? `${name}, ${b}` : name} onClick={onPick} endContent={<ChevronRight size={18} aria-hidden />}
      description={<Text type="supporting" color="secondary" hasTabularNumbers>{`${p.there} min walk, then ${p.on} min on${p.until ? `${DOT}open until ${campusIso(p.until).slice(11)}` : ""}`}</Text>}
      startContent={<HStack width={TIMES_W} hAlign="center"><Disc icon={ICONS[kind]} hue={HUES[kind]} /></HStack>} />
  );
}

function Row({ e, onEdit }: { e: Entry; onEdit: () => void }) {
  const at = e.place && placeOf(e.place), where = !at || !isSpot(at) ? "" : "kind" in at ? cutAway(at.sub).sub : [at.bName, `Floor ${at.level}`].join(DOT);
  return (
    <ListItem label={<Text weight="semibold">{nameOf(e)}</Text>} onClick={onEdit} endContent={<Pencil size={16} aria-hidden color="var(--color-icon-secondary)" />}
      description={<Text type="supporting" color="secondary" maxLines={2}>
        {!e.place ? "No place yet: tap to add the room" : !at ? `${e.place.name} is not on the map now: tap to pick it again` : [e.label && e.place.name, where].filter(Boolean).join(DOT)}
      </Text>}
      startContent={<VStack width={TIMES_W} hAlign="center"><Text weight="semibold" hasTabularNumbers>{e.start}</Text><Text type="supporting" color="secondary" hasTabularNumbers>{e.end}</Text></VStack>} />
  );
}

/** Today's next entry and when to leave for it: from the user's position, else from where the entry before it is. */
function Next({ s, up, here, date, now, onDirections }: { s: UIState; up: NonNullable<ReturnType<typeof nextUp>>; here: Spot | null; date: string; now: Date; onDirections: (to: Hit) => void }) {
  const { next, before } = up, { min } = campusClock(now), to = next.place && placeOf(next.place);
  const same = !here && !!before && samePlace(before, next), from = here ?? (before?.place && placeOf(before.place));
  const w = useWalk(s, same ? null : from, to ?? undefined, `${date}T${clock(min - (min % 30))}`);
  const walk = same ? 0 : w ? walkMin(w, s.pace) : null, l = walk === null ? null : leaveBy(up, walk, min);
  const late = l && l.late > 0 && `about ${span(l.late)} late`;
  return (
    <HStack gap={3} vAlign="center" data-peek="open">
      <StackItem size="fill">
        <VStack gap={0.5}>
          <Text type="large" weight="semibold">{`Next: ${nameOf(next)}`}</Text>
          <Text hasTabularNumbers>{[`${next.start}${next.place && next.label ? ` at ${next.place.name}` : ""}`, `in ${span(Math.round((fromCampusIso(`${date}T${next.start}`).getTime() - now.getTime()) / 60_000))}`].join(DOT)}</Text>
          {l && walk ? <Text color="secondary" hasTabularNumbers>
            <span style={{ color: late ? TONE.late : undefined, fontWeight: "var(--font-weight-semibold)" }}>{`${l.at <= min ? "Leave now" : `Leave ${late ? "at" : "by"} ${clock(l.at)}`}${late ? `, ${late}` : ""}`}</span>
            {`${DOT}${walk} min walk from ${here ? "where you are" : before!.place!.name}`}
          </Text> : same ? <Text color="secondary">You are there already</Text> : null}
        </VStack>
      </StackItem>
      {to && !same && <StackItem size="static"><Button size={size} variant="primary" label="Directions" icon={<Navigation size={16} />}
        onClick={() => (w && l ? go(`${date}T${clock(l.at)}`, now, () => actions.route(w.from, w.to)) : onDirections(to))} /></StackItem>}
    </HStack>
  );
}

export default function DayPanel({ s, open, onOpen, onClose, onDirections }: { s: UIState; open: DayOpen; onOpen: (o: DayOpen) => void; onClose: () => void; onDirections: (to: Hit) => void }) {
  const [list, setList] = useState(() => readDay()), [kept, setKept] = useState(true), [clearing, setClearing] = useState(false);
  const look = () => ({ now: sceneDate(location.search), here: actions.here() }), [{ now, here }, setNow] = useState(look);
  useEffect(() => { const t = setInterval(() => setNow(look()), 30_000); return () => clearInterval(t); }, []);
  useEffect(() => void loadAcademic(), []);
  /** Changes what is saved, read again first: another tab may have changed it. */
  const change = (f: (l: Entry[]) => Entry[]) => { const l = f(readDay()); setList(l); setKept(saveDay(l)); onOpen({}); };
  if (open.form) {
    const old = open.form === "new" ? undefined : open.form;
    return <EntryForm key={old?.id} old={old} onBack={() => onOpen({})} onSave={(e) => change((l) => [...l.filter((x) => x.id !== e.id), e])}
      onDelete={old && (() => change((l) => l.filter((x) => x.id !== old.id)))} />;
  }
  const { day, min } = campusClock(now), today = campusIso(now).slice(0, 10), up = nextUp(onDay(list, day), min);
  const week = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ i, date: plusDays(today, i), name: DAYS[(day + i) % 7], es: onDay(list, (day + i) % 7) })).filter((d) => d.es.length);
  const add = (variant: "primary" | "secondary") => <Button size={size} variant={variant} label="Add" tooltip="Add a class or anything else" icon={<Plus size={16} />} onClick={() => onOpen({ form: "new" })} />;
  const saved = <Text type="supporting" color="secondary">{kept ? "Your list is saved on this device only. It is not sent anywhere."
    : "This browser does not let the map save your list: it is gone when you close the page. It is not sent anywhere."}</Text>;
  if (!list.length) return (
    <VStack gap={4} data-peek="open">
      <Header title="My day" onClose={onClose} />
      <HStack gap={3} vAlign="center">
        <Disc icon={CalendarRange} hue="blue" size="lg" />
        <StackItem size="fill"><Text>Add your classes, or anywhere else you have to be. The map then says how long the walk between them is, and if the break is long enough.</Text></StackItem>
      </HStack>
      <HStack>{add("primary")}</HStack>
      {saved}
    </VStack>
  );
  return (
    <VStack gap={4}>
      <Header title="My day" action={add("secondary")} onClose={onClose} />
      {up ? <Next s={s} up={up} here={here} date={today} now={now} onDirections={onDirections} /> : <Text color="secondary" data-peek="open">Nothing more today.</Text>}
      {week.map(({ i, date, name, es }, n) => {
        const off = academicDay(s.academic, date), legs = legsOf(es);
        return (
          <List key={date} data-peek={n ? undefined : "open"} density="compact" edge="flush" header={
            <HStack gap={2} vAlign="end" wrap="wrap"><Heading level={3}>{i === 0 ? `Today, ${name}` : i === 1 ? `Tomorrow, ${name}` : name}</Heading>
              {classesOff(off) && <Text type="supporting" color="secondary">{offSay(off)}</Text>}</HStack>}>
            {es.map((e, k) => [
              k > 0 && <Leg key={`${e.id}<`} s={s} leg={legs[k - 1]} after={legs[k - 1].from !== es[k - 1]} closed={off.kind === "closure"} date={date} now={now} />,
              <Row key={e.id} e={e} onEdit={() => onOpen({ form: e })} />,
            ])}
          </List>
        );
      })}
      <VStack gap={2}>
        {saved}
        <Text type="supporting" color="secondary">{`Repeats every week. Walks are on your route options: ${PRESETS.find((p) => p.id === presetOf(s.prefs, s.outdoorMode))?.label ?? "Custom"}, ${s.pace} pace. Times are estimates.`}</Text>
        <HStack><Button size={size} variant="ghost" label="Clear my day" onClick={() => setClearing(true)} /></HStack>
      </VStack>
      <AlertDialog isOpen={clearing} onOpenChange={setClearing} title="Clear my day?" description={list.length === 1 ? "This deletes the entry. It cannot be undone." : `This deletes all ${list.length} entries. It cannot be undone.`}
        actionLabel="Clear" onAction={() => (setClearing(false), change(() => []))} />
    </VStack>
  );
}
