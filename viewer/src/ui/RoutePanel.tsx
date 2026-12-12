// The route on screen, top to bottom: summary, one "Preview route" button (or the player, or where GPS has you) with the
// add-stop icon beside it (App.tsx searches for the stop), other routes,
// the stops of a route with several, then everything else folded into Route options. While walked (GPS or the player), "Avoid
// the way ahead" shows under where you are.
// Collapsible on desktop (header and summary only); on phones the sheet's peek does the same: down to the time and length, or to
// the avoid button while GPS has you (the first [data-peek]).
import { Button } from "@astryxdesign/core/Button";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { DateTimeInput, type ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { Popover } from "@astryxdesign/core/Popover";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Slider } from "@astryxdesign/core/Slider";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StackItem } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowUp, Building2, ChevronDown, ChevronRight, ChevronUp, Clock, DoorClosed, Footprints, IdCard, LocateFixed, Map as MapIcon, MapPinPlus, Navigation, Pause, Play, Route, RouteOff, Snowflake, StairsArrowUpRight, ThermometerSun, Trees, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { Prefs } from "../route/nav";
import { ALTERNATIVES, insideSay, minutes, PRESETS, presetOf, presetPrefs, roomsSay, SLIDER_MAX, SLIDER_MIN, SLIDER_STEP, stairsSay, toK, toSlider, type OutdoorMode, type Pace } from "../route/prefs";
import { MAX_STOPS } from "../route/tour";
import { hoursNotes, leaveSay, throughSay } from "../campus/facts/hours/closed";
import { campusIso, fromCampusIso } from "../campus/facts/hours/hours";
import { sceneDate } from "../life/clock";
import { Header, size, touch } from "./Header";
import { routeQuery } from "../camera/link";
import { actions, spotName, type Spot, type UIState, type View } from "./store";

const VIEW_HINT: Partial<Record<View, string>> = touch
  ? { follow: "Drag to turn the view, pinch to zoom.", walk: "Drag to look around." }
  : { follow: "Right-drag to turn the view, scroll to zoom, Esc for the map.",
      walk: "Right-drag to look around, scroll to move along the route, Esc for the map." };

/** What each preset does, in words, under the preset control. */
const PRESET_HINT: Record<string, string> = {
  best: "Shortest way along corridors, staying inside more when it's cold, hot or wet out.",
  fast: "Least time, inside or out: counts stairs, climbs and elevator waits, and slower walking on ice. Ignores the cold.",
  warm: "Stays inside where it can, even if longer.",
  easy: "Elevators and ramps, but stairs when the other way is much longer.",
  stepfree: "Elevators and ramps only, never stairs or steps. For wheelchairs, strollers, luggage.",
  custom: "Your own settings, under Fine-tune.",
};

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
/** What a route walks besides its length: "60 m outside · 2 floors by stairs". */
const facts = (outside: number, stairs: number, locked = 0) =>
  [outside >= 5 && `${Math.round(outside)} m outside`, stairs > 0 && `${plural(stairs, "floor")} by stairs`, locked > 0 && "card needed"].filter(Boolean).join(" · ");

export function RoutePanel({ s, narrow, onAddStop }: { s: UIState; narrow: boolean; onAddStop: () => void }) {
  const r = s.route!;
  const [folded, setFolded] = useState(false);
  /** The player was opened. Kept here, as Preview goes away while the route is found again. */
  const [opened, setOpened] = useState(false);
  const fold = !narrow && folded, found = !r.busy && r.meters !== undefined;
  /** GPS has the walker: where you are and the way round go up with the time, so a folded sheet shows them. */
  const tracked = found && !!s.walk?.live && !s.walk.playing;
  const out = facts(r.outside ?? 0, 0);
  const full = r.stops.length >= MAX_STOPS, addSay = full ? `A route takes at most ${MAX_STOPS} stops` : "Add stop";
  /** A pin with a plus beside the preview: enough for an action this plain, and no row of its own. */
  const add = !r.busy && <IconButton size={size} label={addSay} tooltip={addSay} isDisabled={full} icon={<MapPinPlus size={18} />} onClick={onAddStop} />;
  return (
    <VStack gap={4}>
      <Header title={r.loop ? "Round trip" : spotName(r.to)} onClose={actions.clearRoute} share={routeQuery(r)}
        sub={`From ${spotName(r.from)}${r.stops.length > 1 ? ` · ${r.stops.length} stops` : r.loop ? ` · ${spotName(r.to)} and back` : ""}`} />
      <VStack gap={2}>
        {/* the same row in every state, so the leave time's picker stays open while the route is found again */}
        <HStack gap={2} vAlign="center">
          <StackItem size="fill">
            {r.busy ? (
              <HStack gap={2} vAlign="center"><Spinner size="sm" /><Text color="secondary">{r.msg}</Text></HStack>
            ) : r.meters === undefined ? (
              <Text>{r.msg}</Text>
            ) : (
              <HStack gap={2} vAlign="center" data-peek={tracked ? undefined : true}>
                <Text size="xl" weight="semibold" hasTabularNumbers>{`${minutes(r.meters, s.pace, r.seconds)} min`}</Text>
                <Text color="secondary" hasTabularNumbers>{`${Math.round(r.meters)} m`}</Text>
              </HStack>
            )}
          </StackItem>
          <LeaveAt s={s} />
          {!narrow && found && (
            <IconButton size={size} label={fold ? "Show route details" : "Hide route details"} variant="ghost"
              icon={fold ? <ChevronDown size={18} /> : <ChevronUp size={18} />} onClick={() => setFolded(!fold)} />
          )}
        </HStack>
        {tracked && <Underway s={s} w={s.walk!} live />}
        {found && <>
          {(out || !!r.stairs) && (
            <HStack gap={4} wrap="wrap">
              {out && <Note icon={s.icy ? Snowflake : Trees} text={`${out}${s.icy ? ", icy" : ""}`} quiet />}
              {!!r.stairs && <Note icon={StairsArrowUpRight} text={facts(0, r.stairs)} quiet />}
            </HStack>
          )}
          {r.via && <Note icon={Building2} text={r.via} quiet />}
          {!!r.locked && <Note icon={IdCard} text={`Card access needed at ${plural(r.locked, "door")}`} />}
          {hoursNotes(r.warnings ?? [], r.shut ?? [], r.buildings?.at(-1)).map((n) => <Note key={n.text} icon={n.closed ? DoorClosed : Clock} text={n.text} quiet={n.quiet} />)}
        </>}
      </VStack>
      {!fold && <>
        {found && s.walk ? <Preview s={s} w={s.walk} add={add} opened={opened} onOpen={() => setOpened(true)} /> : add}
        {found && <Alternatives s={s} />}
        {!r.busy && r.stops.length > 1 && <Stops r={r} />}
        <Divider />
        <RouteOptions s={s} />
      </>}
    </VStack>
  );
}

/** One thing to know about the route, icon first: warnings in the warning colour, `quiet` ones (what it went round) grey. */
function Note({ icon: Icon, text, quiet = false }: { icon: typeof Clock; text: string; quiet?: boolean }) {
  return (
    <HStack gap={1} vAlign="start">
      <Icon size={16} color={quiet ? "var(--color-icon-gray)" : "var(--color-icon-warning)"} aria-hidden />
      <Text color={quiet ? "secondary" : undefined}>{text}</Text>
    </HStack>
  );
}

/** When the route leaves: now, or a time picked (campus time). The hours on the way are read for when it gets there. */
function LeaveAt({ s }: { s: UIState }) {
  const now = sceneDate(location.search), at = s.leaveAt === null ? null : new Date(s.leaveAt);
  return (
    <Popover label="Leave time" alignment="end" content={
      <VStack gap={2}>
        <DateTimeInput label="Leave at" description="Campus time. The route goes round buildings closed when you get there."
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
    <VStack gap={1}>
      <Text color="secondary">Other routes</Text>
      <List density="compact">
        {r.alts.map((a) => {
          const label = a.kind === "best" ? PRESETS.find((p) => p.id === presetOf(s.prefs, s.outdoorMode))?.label ?? "Your options"
            : a.kind === "card" ? throughSay(a.through) : ALTERNATIVES.find((x) => x.id === a.kind)?.label ?? "Other way";
          const Icon = a.kind === "warm" ? ThermometerSun : a.kind === "easy" ? StairsArrowUpRight : a.kind === "card" ? IdCard : Route;
          return <ListItem key={a.i} label={label} description={[extra(a.meters, a.seconds), facts(a.outside, a.stairs, a.locked + a.through.length)].filter(Boolean).join(" · ")}
            startContent={<Icon size={18} />} endContent={<ChevronRight size={18} />} onClick={() => actions.chooseRoute(a.i)} />;
        })}
      </List>
    </VStack>
  );
}

const tour = (r: NonNullable<UIState["route"]>, stops: Spot[], listed = r.listed, loop = r.loop) => actions.tour(r.from, stops, listed, loop);

/** The stops of a route with several, numbered like their tags on the map: drop one, or (in your own order) move it earlier.
 *  Then how they are ordered. */
function Stops({ r }: { r: NonNullable<UIState["route"]> }) {
  return (
    <VStack gap={2}>
      <Text color="secondary">Stops</Text>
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
        <SegmentedControlItem value="listed" label="This order" />
      </SegmentedControl>
    </VStack>
  );
}

/** Where the walker is, what comes next (the place it goes to on the last floor), and the time left: "ES Floor 01 › MS, 2 min left". */
function Progress({ s, w, live }: { s: UIState; w: NonNullable<UIState["walk"]>; live: boolean }) {
  const r = s.route!, { here, next } = w, left = 1 - w.walked / (w.meters || 1), arrived = w.walked >= Math.round(w.meters);
  const Icon = live ? LocateFixed : here.b ? Building2 : Trees;
  const then = !next ? spotName(r.loop ? r.from : r.to) : !next.b ? "Outside" : next.b === here.b ? `Floor ${next.level}` : next.b;
  return (
    <HStack gap={2} vAlign="center">
      <Icon size={16} color={live ? "var(--color-icon-accent)" : "var(--color-icon-secondary)"} aria-label={live ? "You are here" : undefined} />
      <StackItem size="fill">
        <HStack gap={1} vAlign="center" wrap="wrap">
          <Text hasTabularNumbers><Text weight="semibold">{here.b || "Outside"}</Text>{here.b && ` Floor ${here.level}`}</Text>
          {!arrived && <>
            <ChevronRight size={16} color="var(--color-icon-secondary)" aria-label="then" />
            <Text color="secondary" hasTabularNumbers>{then}</Text>
          </>}
        </HStack>
      </StackItem>
      <Text weight="semibold" hasTabularNumbers>{arrived ? "Arrived" : `${minutes(w.meters * left, s.pace, (r.seconds ?? 0) * left)} min left`}</Text>
    </HStack>
  );
}

/** Where the walker is, and the way out when the route ahead is wrong, blocked or unsafe: a new route around the next stretch. */
function Underway({ s, w, live = false, onAvoid }: { s: UIState; w: NonNullable<UIState["walk"]>; live?: boolean; onAvoid?: () => void }) {
  return (
    <VStack gap={2} data-peek>
      <Progress s={s} w={w} live={live} />
      {s.route!.stuck && <Note icon={RouteOff} text="No way around: this still goes through what you avoided." />}
      {w.walked < Math.round(w.meters) && (
        <Button size={size} label="Avoid the way ahead" width="100%" icon={<RouteOff size={16} />} onClick={() => (onAvoid?.(), actions.avoidAhead())} />
      )}
    </VStack>
  );
}

/** One "Preview route" button until used, then the player (play, scrub, speed), where it is and the camera view. While GPS has
 *  the walker (`live`), only the view shows (so GPS navigation can use Follow and Walk), the preview below. */
function Preview({ s, w, add, opened, onOpen }: { s: UIState; w: NonNullable<UIState["walk"]>; add: React.ReactNode; opened: boolean; onOpen: () => void }) {
  // the walk can also move without the button (Walk view scroll, keys): then show the player too
  const player = w.playing || (!w.live && (opened || w.s !== 0));
  const preview = (
    <HStack gap={2} vAlign="center">
      <StackItem size="fill">
        <Button size={size} label="Preview route" variant={w.live ? "ghost" : "primary"} width="100%" icon={<Play size={16} />} onClick={() => (onOpen(), actions.setPlaying(true))} />
      </StackItem>
      {add}
    </HStack>
  );
  if (!player && !w.live && w.view === "map") return preview;
  return (
    <VStack gap={2}>
      {player && (
        <HStack gap={2} vAlign="center">
          <IconButton size={size} label={w.playing ? "Pause" : "Play"} variant="primary"
            icon={w.playing ? <Pause size={18} /> : <Play size={18} />} onClick={() => actions.setPlaying(!w.playing)} />
          <StackItem size="fill">
            <Slider label="Distance along the route" isLabelHidden valueDisplay="none" min={0} max={w.max} step={0.1}
              value={w.s} onChange={(v: number) => actions.scrub(v)} />
          </StackItem>
          <Button size={size} label={`Speed ${w.speed}×`} variant="ghost" onClick={actions.nextSpeed}>{`${w.speed}×`}</Button>
          {add}
        </HStack>
      )}
      {(player || !w.live) && <Underway s={s} w={w} onAvoid={onOpen} />}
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

/** Everything a first route does not need, folded away: presets (with what the picked one does), pace, round trip,
 *  then the sliders under a fold of their own. A slider re-routes when let go, not while dragged. */
function RouteOptions({ s }: { s: UIState }) {
  const r = s.route!;
  const [draft, setDraft] = useState(s.prefs);
  useEffect(() => setDraft(s.prefs), [s.prefs]);
  const preset = presetOf(draft, s.outdoorMode);
  const set = (p: Prefs, pace: Pace = s.pace, mode?: OutdoorMode) => (setDraft(p), actions.setRoutePrefs(p, pace, mode));
  const knob = (key: keyof Prefs, label: string, say: (k: number) => string, min = 0, marks?: { value: number; label?: string }[]) => (
    <Slider label={label} description={say(draft[key])} min={min} max={SLIDER_MAX} marks={marks} step={SLIDER_STEP} valueDisplay="none" formatValue={(v) => say(toK(v))}
      value={toSlider(draft[key])} onChange={(v: number) => setDraft({ ...draft, [key]: toK(v) })} onChangeEnd={(v: number) => set({ ...draft, [key]: toK(v) })} />
  );
  const name = PRESETS.find((p) => p.id === preset)?.label ?? "Custom";
  return (
    <Collapsible defaultIsOpen={false} trigger={
      <HStack gap={2} vAlign="center">
        <StackItem size="fill"><Text weight="semibold">Route options</Text></StackItem>
        <Text color="secondary">{`${name} · ${s.pace[0].toUpperCase()}${s.pace.slice(1)} pace`}</Text>
      </HStack>
    }>
      <VStack gap={4} paddingBlock={2}>
        <VStack gap={1}>
          <SegmentedControl size={size} label="Route preference" layout="fill" className="seg-fit" value={preset}
            onChange={(v) => {
              const x = presetPrefs(v, draft, s.outdoorMode);
              set(x.prefs, s.pace, x.mode);
            }}>
            {PRESETS.map((p) => <SegmentedControlItem key={p.id} value={p.id} label={p.label} />)}
          </SegmentedControl>
          <Text type="supporting" color="secondary">{PRESET_HINT[preset]}</Text>
          {s.weatherSay && <Text type="supporting" color="secondary">{s.weatherSay}</Text>}
        </VStack>
        <VStack gap={1}>
          <Text weight="semibold">Walking pace</Text>
          <SegmentedControl size={size} label="Walking pace" layout="fill" value={s.pace} onChange={(v) => set(draft, v as Pace)}>
            <SegmentedControlItem value="slow" label="Slow" />
            <SegmentedControlItem value="normal" label="Normal" />
            <SegmentedControlItem value="fast" label="Fast" />
          </SegmentedControl>
        </VStack>
        {!r.busy && (
          <Switch label="Round trip" description="End back at the start." value={r.loop} onChange={(v) => tour(r, r.stops, r.listed, v)} />
        )}
        <Collapsible defaultIsOpen={preset === "custom"} trigger={<Text weight="semibold">Fine-tune</Text>}>
          <VStack gap={4} paddingBlock={2}>
            {knob("outdoor", "Inside or outside", insideSay, SLIDER_MIN,
              [{ value: SLIDER_MIN, label: "Outside" }, { value: 0, label: "Either" }, { value: 1, label: "Inside" }])}
            {knob("stairs", "Stairs", stairsSay)}
            {knob("rooms", "Cutting through rooms", roomsSay)}
          </VStack>
        </Collapsible>
      </VStack>
    </Collapsible>
  );
}
