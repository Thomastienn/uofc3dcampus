// The route on screen, top to bottom: where from (a tap changes it, App.tsx), warnings, the time, length and arrival, the way as a strip
// (walkthrough/WayStrip.tsx), one "Show me the way" button (or the player, or where GPS has you) with the add-stop button beside it (App.tsx
// searches for the stop), the steps in words (walkthrough/Steps.tsx), what else the route is like, the stops of a route with several, other
// routes, then everything else folded into Route options (RouteOptions.tsx). While walked (GPS or the player), "Avoid the way ahead" shows
// under where you are.
// Collapsible on desktop (header and summary only); on phones the sheet's stops do the same: it opens down to the first step
// ([data-peek="open"]) and folds to the time and length (the first [data-peek]), or both end at the avoid button while GPS has you.
import { Button } from "@astryxdesign/core/Button";
import { DateTimeInput, type ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { Popover } from "@astryxdesign/core/Popover";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Slider } from "@astryxdesign/core/Slider";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Accessibility, ArrowUp, ChevronDown, ChevronRight, ChevronUp, Clock, Construction, DoorClosed, DoorOpen, Footprints, IdCard, Map as MapIcon, MapPinPlus, Navigation, Pause, Play, RotateCcw, Route, RouteOff, Siren, StairsArrowUpRight, ThermometerSun, TrafficCone, Umbrella, X } from "lucide-react";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import type { GroundLine } from "./ground";
import { FromButton, fromName } from "./start/FromButton";
import { Progress, Steps, useWalk } from "./walkthrough/Steps";
import { WayStrip } from "./walkthrough/WayStrip";
import { ALTERNATIVES, minutes, PRESETS, presetOf } from "./prefs";
import { RouteOptions } from "./RouteOptions";
import { MAX_STOPS } from "./tour";
import { hoursNotes, leaveSay, throughSay } from "../campus/facts/hours/closed";
import { readOn } from "../campus/facts/sources";
import { closedAt } from "../map/places/closedAreas";
import { campusIso, fromCampusIso } from "../campus/facts/hours/hours";
import { sceneDate } from "../life/clock";
import { Disc } from "../ui/card/Disc";
import { Fold } from "../ui/card/Fold";
import { Guess } from "../ui/card/Guess";
import { Header, size, touch } from "../ui/Header";
import { routeQuery } from "../camera/link";
import { actions, spotName, ui, type Spot, type UIState, type View } from "../ui/store";
import { VoiceButton, VoiceNote } from "./voice/VoiceButton";
import "./route.css";

const VIEW_HINT: Partial<Record<View, string>> = touch
  ? { follow: "Drag to turn the view, pinch to zoom.", walk: "Drag to look around." }
  : { follow: "Right-drag to turn the view, scroll to zoom, Esc for the map.",
      walk: "Right-drag to look around, scroll to move along the route, Esc for the map." };

const GROUND_ICON: Record<GroundLine["kind"], typeof Clock> = { barrier: Accessibility, rough: Accessibility, steps: StairsArrowUpRight, crossing: TrafficCone, covered: Umbrella };

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
/** What a route walks besides its length: "60 m outside · 2 floors by stairs". What may stop you comes first, as a row cuts off its end. */
const facts = (outside: number, stairs: number, locked = 0, unsure = 0, emergency = 0) =>
  [locked > 0 ? "card needed" : unsure > 0 && "may need a card", emergency > 0 && "emergency exit", outside >= 5 && `${Math.round(outside)} m outside`, stairs > 0 && `${plural(stairs, "floor")} by stairs`].filter(Boolean).join(" · ");

export function RoutePanel({ s, narrow, player, onPreview, onEdit }: { s: UIState; narrow: boolean; player: boolean; onPreview: () => void; onEdit: (what: "start" | "stop") => void }) {
  const r = s.route!;
  const [folded, setFolded] = useState(false);
  const fold = !narrow && folded, found = !r.busy && r.meters !== undefined;
  /** GPS has the walker: where you are and the way round go up with the time, so a folded sheet shows them. */
  const tracked = found && !!s.walk?.live && !s.walk.playing;
  const arrive = useSyncExternalStore(ui.subscribe, () => found && arrival(s)); // the clock goes on while the walk does
  const onAddStop = () => onEdit("stop");
  const full = r.stops.length >= MAX_STOPS;
  const add = !r.busy && <AddStop full={full} onClick={onAddStop} />;
  const ground = r.ground ?? [], hours = found ? hoursNotes(r.warnings ?? [], r.shut ?? [], r.buildings?.at(-1)) : [];
  const groundNotes = (warn: boolean) => ground.filter((g) => (g.kind === "barrier") === warn).map((g) => <Note key={g.text} icon={GROUND_ICON[g.kind]} text={g.text} quiet={!warn} />);
  const hourNotes = (warn: boolean) => hours.filter((n) => !n.quiet === warn).map((n) => <Note key={n.text} icon={n.closed ? DoorClosed : Clock} text={n.text} quiet={!warn} />);
  return (
    <VStack gap={3}>
      <VStack gap={0}>
        <Header title={r.loop ? "Round trip" : spotName(r.to)} onClose={actions.clearRoute} share={routeQuery(r)} />
        <HStack><FromButton name={fromName(r.from)} more={r.stops.length > 1 ? ` · ${r.stops.length} stops` : r.loop ? ` · ${spotName(r.to)} and back` : ""} onClick={() => onEdit("start")} /></HStack>
      </VStack>
      <VStack gap={2}>
        {found && <>
          {r.locked && <Note icon={IdCard} text={`Card or key needed: ${r.locked}`} />}
          {r.unsure && <Note icon={IdCard}
            text={<><Guess what="Not known if this door is open to the public" why="No map or photo we have read shows it as a public entrance.">May need a card</Guess>{`: ${r.unsure}`}</>} />}
          {!!r.emergency && <Note icon={Siren} text={`Leaves by ${r.emergency === 1 ? "an emergency exit" : `${r.emergency} emergency exits`}, which may sound an alarm`} />}
          {r.areas?.map((note) => <Note key={note} icon={Construction} text={`Crosses a closed area, as no other way was found: “${note}”`} />)}
          {r.stops.map((s) => ({ s, note: "kind" in s && closedAt(s.x, s.z)?.note })).filter(({ note }) => note && !r.areas?.includes(note))
            .map(({ s, note }) => <Note key={spotName(s)} icon={Construction} text={`${spotName(s)} is in a closed area: “${note}”`} />)}
          {groundNotes(true)}
          {hourNotes(true)}
        </>}
        {/* the same row in every state, so the leave time's picker stays open while the route is found again */}
        <HStack gap={2} vAlign="center">
          <StackItem size="fill">
            {r.busy ? (
              <HStack gap={2} vAlign="center"><Spinner size="sm" /><Text color="secondary">{r.msg}</Text></HStack>
            ) : r.meters === undefined ? (
              <Text>{r.msg}</Text>
            ) : (
              <HStack gap={2} vAlign="end" wrap="wrap" data-peek={tracked ? undefined : true}>
                <Text size="3xl" weight="bold" hasTabularNumbers>{`${minutes(r.meters, s.pace, r.seconds)} min`}</Text>
                <Text color="secondary" hasTabularNumbers>{`${Math.round(r.meters)} m · arrive ${arrive}`}</Text>
              </HStack>
            )}
          </StackItem>
          <LeaveAt s={s} />
          {!narrow && found && (
            <IconButton size={size} label={fold ? "Show route details" : "Hide route details"} variant="ghost"
              icon={fold ? <ChevronDown size={18} /> : <ChevronUp size={18} />} onClick={() => setFolded(!fold)} />
          )}
        </HStack>
        {found && !fold && s.walk && <WayStrip r={r} w={s.walk} icy={s.icy} />}
        {tracked && <Underway s={s} w={s.walk!} live />}
      </VStack>
      {/* no way found: the sheet shows all of it, the options to change included */}
      {!fold && <VStack data-peek={!tracked && (found || r.busy) ? "open" : undefined}>
        {found && s.walk ? <Preview s={s} w={s.walk} onAddStop={onAddStop} full={full} player={player} onOpen={onPreview} /> : add}
      </VStack>}
      {!fold && found && s.walk && r.steps && r.steps.length > 1 && (
        <VStack data-peek={tracked || player ? undefined : "open"}><Steps steps={r.steps} w={s.walk} walking={tracked || player} onOpen={onPreview} /></VStack>
      )}
      {found && (r.guess || r.short || !!ground.length || hours.some((n) => n.quiet)) && (
        <VStack gap={2}>
          {r.guess && <Note icon={DoorOpen} quiet
            text={<>Look for the <Guess what="Where this door is, is a guess" why="No source draws it, so it is where the floor plan makes it likely.">{r.guess}</Guess></>} />}
          {r.short && <Note icon={DoorOpen} text="No way to one of the rooms is mapped, so this uses the corridor nearest it" quiet />}
          {groundNotes(false)}
          {!!ground.length && <Text type="supporting" color="secondary">{`Outside: © OpenStreetMap contributors, ${readOn(r.groundDay!)}`}</Text>}
          {hourNotes(false)}
        </VStack>
      )}
      {!fold && <>
        {!r.busy && r.stops.length > 1 && <Stops r={r} />}
        {found && <Alternatives s={s} />}
        <RouteOptions s={s} />
      </>}
    </VStack>
  );
}

function AddStop({ full, compact, onClick }: { full: boolean; compact?: boolean; onClick: () => void }) {
  const icon = <MapPinPlus size={18} />, limit = `A route takes at most ${MAX_STOPS} stops`;
  return compact
    ? <IconButton size={size} label="Add stop" tooltip={full ? limit : "Add stop"} isDisabled={full} icon={icon} onClick={onClick} />
    : <Button size={size} label={full ? `${MAX_STOPS} max` : "Add stop"} variant="secondary" isDisabled={full} tooltip={full ? limit : undefined} icon={icon} onClick={onClick} />;
}

/** When the route gets there, campus time, by the minutes shown. */
function arrival(s: UIState) {
  const r = s.route!, at = s.leaveAt === null ? sceneDate(location.search) : new Date(s.leaveAt);
  return campusIso(new Date(at.getTime() + minutes(r.meters!, s.pace, r.seconds) * 60_000)).slice(11, 16);
}

/** One thing to know about the route, icon first: warnings on the warning colour, `quiet` ones (what it went round) grey. */
function Note({ icon: Icon, text, quiet = false }: { icon: typeof Clock; text: ReactNode; quiet?: boolean }) {
  return (
    <HStack gap={2} vAlign="center" className={quiet ? undefined : "ui-warn"}>
      <Icon size={quiet ? 16 : 20} color={quiet ? "var(--color-icon-gray)" : "var(--color-icon-warning)"} aria-hidden style={{ flexShrink: 0 }} />
      <Text color={quiet ? "secondary" : undefined} weight={quiet ? undefined : "semibold"}>{text}</Text>
    </HStack>
  );
}

/** When the route leaves: now, or a time picked (campus time). The hours on the way are read for when it gets there. */
function LeaveAt({ s }: { s: UIState }) {
  const now = sceneDate(location.search), at = s.leaveAt === null ? null : new Date(s.leaveAt);
  return (
    <Popover label="Leave time" alignment="end" content={
      <VStack gap={2}>
        <DateTimeInput label="Leave at" description="Calgary time. Routes avoid buildings expected to be closed when you arrive."
          value={campusIso(at ?? now) as ISODateTimeString} min={campusIso(now) as ISODateTimeString} hourFormat="24h" size="sm" width="100%"
          onChange={(v) => v && actions.setLeaveAt(fromCampusIso(v.slice(0, 16)).getTime())} />
        {at && <Button size={size} label="Leave now" variant="secondary" width="100%" icon={<Clock size={16} />} onClick={() => actions.setLeaveAt(null)} />}
      </VStack>
    }>
      <Button size={size} label={leaveSay(at, now)} variant="ghost" icon={<Clock size={16} />} />
    </Popover>
  );
}

/** Other ways to the same place, as their grey lines on the map offer them: "+1 min · 60 m outside". A tap walks that way. */
function Alternatives({ s }: { s: UIState }) {
  const r = s.route!;
  if (!r.alts?.length) return null;
  const extra = (m: number, sec: number) => {
    const d = minutes(m, s.pace, sec) - minutes(r.meters!, s.pace, r.seconds), dm = Math.round(m - r.meters!);
    return d ? `${d > 0 ? "+" : ""}${d} min` : `Same time (${dm >= 0 ? "+" : ""}${dm} m)`;
  };
  return (
    <Fold defaultIsOpen={false} icon={Route} title="Other routes" hint={r.alts.map((a) => minutes(a.meters, s.pace, a.seconds)).sort((a, b) => a - b).map((m) => `${m} min`).join(" · ")}>
      <List density="compact">
        {r.alts.map((a) => {
          const label = a.kind === "best" ? PRESETS.find((p) => p.id === presetOf(s.prefs, s.outdoorMode))?.label ?? "Your options"
            : a.kind === "card" ? throughSay(a.through) : ALTERNATIVES.find((x) => x.id === a.kind)?.label ?? "Other way";
          const Icon = a.kind === "warm" ? ThermometerSun : a.kind === "easy" ? StairsArrowUpRight : a.kind === "card" ? IdCard : Route;
          return <ListItem key={a.i} label={label} description={[extra(a.meters, a.seconds), facts(a.outside, a.stairs, a.locked + a.through.length, a.unsure, a.emergency)].filter(Boolean).join(" · ")}
            startContent={<Disc icon={Icon} />} endContent={<ChevronRight size={18} />} onClick={() => actions.chooseRoute(a.i)} />;
        })}
      </List>
    </Fold>
  );
}

const tour = (r: NonNullable<UIState["route"]>, stops: Spot[], listed = r.listed) => actions.tour(r.from, stops, listed, r.loop);

/** The stops of a route with several, numbered like their tags on the map: drop one, or (in your own order) move it earlier.
 *  Then how they are ordered. */
function Stops({ r }: { r: NonNullable<UIState["route"]> }) {
  return (
    <VStack gap={2}>
      <Text weight="semibold">Stops</Text>
      <List density="compact">
        {r.stops.map((x, k) => (
          <ListItem key={`${k} ${spotName(x)}`} label={spotName(x)} startContent={<Text color="secondary" hasTabularNumbers>{k + 1}</Text>}
            endContent={
              <HStack gap={1}>
                {r.listed && k > 0 && <IconButton size={size} label={`Move ${spotName(x)} earlier`} variant="ghost" icon={<ArrowUp size={18} />}
                  onClick={() => tour(r, r.stops.map((y, i) => (i === k ? r.stops[k - 1] : i === k - 1 ? x : y)))} />}
                <IconButton size={size} label={`Remove ${spotName(x)}`} variant="ghost" icon={<X size={18} />} onClick={() => tour(r, r.stops.filter((y) => y !== x))} />
              </HStack>
            } />
        ))}
      </List>
      <SegmentedControl size={size} label="Order of the stops" layout="fill" value={r.listed ? "listed" : "shortest"} onChange={(v) => tour(r, r.stops, v === "listed")}>
        <SegmentedControlItem value="shortest" label="Shortest order" />
        <SegmentedControlItem value="listed" label="My order" />
      </SegmentedControl>
    </VStack>
  );
}

/** Where the walker is, and the way out when the route ahead is wrong, blocked or unsafe: a new route around the next stretch. */
function Underway({ s, w, live = false, onAvoid }: { s: UIState; w: NonNullable<UIState["walk"]>; live?: boolean; onAvoid?: () => void }) {
  w = useWalk(w);
  return (
    <VStack gap={2} data-peek={live ? "open" : undefined}>
      <Progress s={s} w={w} live={live} />
      {s.route!.stuck && <Note icon={RouteOff} text="No detour found. This route still includes the section you avoided." />}
      {w.walked < Math.round(w.meters) && (
        <Button size={size} label="Avoid the way ahead" width="100%" icon={<RouteOff size={16} />} onClick={() => (onAvoid?.(), actions.avoidAhead())} />
      )}
    </VStack>
  );
}

/** One "Show me the way" button until used, then the `player` (play, scrub, speed; store.ts previewing), where it is and the camera view.
 *  While GPS has the walker (`live`), only the view shows (so GPS navigation can use Follow and Walk), the preview below. */
function Preview({ s, w, full, onAddStop, player, onOpen }: { s: UIState; w: NonNullable<UIState["walk"]>; full: boolean; onAddStop: () => void; player: boolean; onOpen: () => void }) {
  w = useWalk(w);
  const replay = !w.playing && w.s >= w.max;
  const preview = (<VStack gap={2}>
    <HStack gap={2} vAlign="center">
      <StackItem size="fill">
        <Button size={size} label="Show me the way" variant={w.live ? "ghost" : "primary"} width="100%" icon={<Play size={16} />} onClick={() => (onOpen(), actions.setPlaying(true))} />
      </StackItem>
      <AddStop full={full} onClick={onAddStop} />
      {!w.live && <VoiceButton />}
    </HStack>
    {!w.live && <VoiceNote />}
  </VStack>);
  if (!player && !w.live) return preview;
  return (
    <VStack gap={2}>
      {player && (
        <HStack gap={2} vAlign="center">
          <IconButton size={size} label={w.playing ? "Pause" : replay ? "Replay" : "Play"} variant="primary"
            icon={w.playing ? <Pause size={18} /> : replay ? <RotateCcw size={18} /> : <Play size={18} />} onClick={() => actions.setPlaying(!w.playing)} />
          <StackItem size="fill">
            <Slider label="Distance along the route" isLabelHidden valueDisplay="none" min={0} max={w.max} step={0.1}
              value={w.s} onChange={(v: number) => actions.scrub(v)} />
          </StackItem>
          <Button size={size} label={`Speed ${w.speed}×`} variant="ghost" onClick={actions.nextSpeed}>{`${w.speed}×`}</Button>
          <AddStop compact full={full} onClick={onAddStop} />
        </HStack>
      )}
      {player && <Underway s={s} w={w} onAvoid={onOpen} />}
      <SegmentedControl size={size} label="View" layout="fill" value={w.view} onChange={(v) => actions.setView(v as View)}>
        <SegmentedControlItem value="map" label="Map" icon={<MapIcon size={16} />} />
        <SegmentedControlItem value="follow" label="Follow" icon={<Navigation size={16} />} />
        <SegmentedControlItem value="walk" label="Walk" icon={<Footprints size={16} />} />
      </SegmentedControl>
      {VIEW_HINT[w.view] && <Text type="supporting" color="secondary">{VIEW_HINT[w.view]}</Text>}
      {!player && preview}
    </VStack>
  );
}
