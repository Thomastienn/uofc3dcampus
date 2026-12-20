// The route on screen, top to bottom: summary and warnings, one "Preview route" button (or the player, or where GPS has you) with the
// add-stop button beside it (App.tsx searches for the stop), what else the route is like, other routes,
// the stops of a route with several, then everything else folded into Route options. While walked (GPS or the player), "Avoid
// the way ahead" shows under where you are.
// Collapsible on desktop (header and summary only); on phones the sheet's stops do the same: it opens down to the preview
// ([data-peek="open"]) and folds to the time and length (the first [data-peek]), or both end at the avoid button while GPS has you.
import { Button } from "@astryxdesign/core/Button";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { DateTimeInput, type ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { Popover } from "@astryxdesign/core/Popover";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Slider } from "@astryxdesign/core/Slider";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StackItem } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Accessibility, ArrowUp, Building2, ChevronDown, ChevronRight, ChevronUp, Clock, DoorClosed, Footprints, IdCard, LocateFixed, Map as MapIcon, MapPinPlus, Navigation, Pause, Play, RotateCcw, Route, RouteOff, Siren, SlidersHorizontal, Snowflake, StairsArrowUpRight, ThermometerSun, TrafficCone, Trees, Umbrella, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { GroundLine } from "../route/ground";
import type { Prefs } from "../route/nav";
import { ALTERNATIVES, insideSay, minutes, PRESETS, presetOf, presetPrefs, roomsSay, SLIDER_MAX, SLIDER_MIN, SLIDER_STEP, stairsSay, toK, toSlider, type OutdoorMode, type Pace } from "../route/prefs";
import { MAX_STOPS } from "../route/tour";
import { hoursNotes, leaveSay, throughSay } from "../campus/facts/hours/closed";
import { readOn } from "../campus/facts/sources";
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
  best: "Balances distance and shelter in cold, hot or wet weather.",
  fast: "Prioritizes time, including climbs, elevator waits and icy paths.",
  warm: "Stays indoors when possible, even on a longer route.",
  easy: "Uses stairs only when they save a long detour.",
  stepfree: "Avoids mapped stairs, steps, raised kerbs and doors a wheelchair cannot use.",
  custom: "Uses the settings below under Fine-tune.",
};

const GROUND_ICON: Record<GroundLine["kind"], typeof Clock> = { barrier: Accessibility, rough: Accessibility, steps: StairsArrowUpRight, crossing: TrafficCone, covered: Umbrella };

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
/** What a route walks besides its length: "60 m outside · 2 floors by stairs". */
const facts = (outside: number, stairs: number, locked = 0, emergency = 0) =>
  [outside >= 5 && `${Math.round(outside)} m outside`, stairs > 0 && `${plural(stairs, "floor")} by stairs`, locked > 0 && "card needed", emergency > 0 && "emergency exit"].filter(Boolean).join(" · ");

export function RoutePanel({ s, narrow, onAddStop }: { s: UIState; narrow: boolean; onAddStop: () => void }) {
  const r = s.route!;
  const [folded, setFolded] = useState(false);
  /** The player was opened. Kept here, as Preview goes away while the route is found again. */
  const [opened, setOpened] = useState(false);
  const fold = !narrow && folded, found = !r.busy && r.meters !== undefined;
  /** GPS has the walker: where you are and the way round go up with the time, so a folded sheet shows them. */
  const tracked = found && !!s.walk?.live && !s.walk.playing;
  const out = facts(r.outside ?? 0, 0);
  const full = r.stops.length >= MAX_STOPS;
  const add = !r.busy && <AddStop full={full} onClick={onAddStop} />;
  const ground = r.ground ?? [], hours = found ? hoursNotes(r.warnings ?? [], r.shut ?? [], r.buildings?.at(-1)) : [];
  const groundNotes = (warn: boolean) => ground.filter((g) => (g.kind === "barrier") === warn).map((g) => <Note key={g.text} icon={GROUND_ICON[g.kind]} text={g.text} quiet={!warn} />);
  const hourNotes = (warn: boolean) => hours.filter((n) => !n.quiet === warn).map((n) => <Note key={n.text} icon={n.closed ? DoorClosed : Clock} text={n.text} quiet={!warn} />);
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
              <HStack gap={2} vAlign="center" wrap="wrap" data-peek={tracked ? undefined : true}>
                <HStack gap={1} vAlign="center">
                  <Footprints size={18} color="var(--color-icon-accent)" aria-hidden />
                  <Text size="xl" weight="semibold" hasTabularNumbers>{`${minutes(r.meters, s.pace, r.seconds)} min`}</Text>
                </HStack>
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
          {!!r.locked && <Note icon={IdCard} text={`Card access needed at ${plural(r.locked, "door")}`} />}
          {!!r.emergency && <Note icon={Siren} text={`Leaves by ${r.emergency === 1 ? "an emergency exit" : `${r.emergency} emergency exits`}, which may sound an alarm`} />}
          {groundNotes(true)}
          {hourNotes(true)}
        </>}
      </VStack>
      {/* no way found: the sheet shows all of it, the options to change included */}
      {!fold && <VStack data-peek={!tracked && (found || r.busy) ? "open" : undefined}>
        {found && s.walk ? <Preview s={s} w={s.walk} onAddStop={onAddStop} full={full} opened={opened} onOpen={() => setOpened(true)} /> : add}
      </VStack>}
      {found && (out || !!r.stairs || !!r.via || !!ground.length || hours.some((n) => n.quiet)) && (
        <VStack gap={2}>
          {(out || !!r.stairs) && (
            <HStack gap={4} wrap="wrap">
              {out && <Note icon={s.icy ? Snowflake : Trees} text={`${out}${s.icy ? ", icy" : ""}`} quiet />}
              {!!r.stairs && <Note icon={StairsArrowUpRight} text={facts(0, r.stairs)} quiet />}
            </HStack>
          )}
          {r.via && <Note icon={Building2} text={r.via} quiet />}
          {groundNotes(false)}
          {!!ground.length && <Text type="supporting" color="secondary">{`Outside: © OpenStreetMap contributors, ${readOn(r.groundDay!)}`}</Text>}
          {hourNotes(false)}
        </VStack>
      )}
      {!fold && <>
        {!r.busy && r.stops.length > 1 && <Stops r={r} />}
        <Divider />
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
    <Collapsible defaultIsOpen={false} trigger={
      <HStack gap={2} vAlign="center" paddingBlock={1}>
        <Route size={18} color="var(--color-icon-secondary)" aria-hidden />
        <Text weight="semibold">{`Other routes (${r.alts.length})`}</Text>
      </HStack>
    }>
      <List density="compact">
        {r.alts.map((a) => {
          const label = a.kind === "best" ? PRESETS.find((p) => p.id === presetOf(s.prefs, s.outdoorMode))?.label ?? "Your options"
            : a.kind === "card" ? throughSay(a.through) : ALTERNATIVES.find((x) => x.id === a.kind)?.label ?? "Other way";
          const Icon = a.kind === "warm" ? ThermometerSun : a.kind === "easy" ? StairsArrowUpRight : a.kind === "card" ? IdCard : Route;
          return <ListItem key={a.i} label={label} description={[extra(a.meters, a.seconds), facts(a.outside, a.stairs, a.locked + a.through.length, a.emergency)].filter(Boolean).join(" · ")}
            startContent={<Icon size={18} />} endContent={<ChevronRight size={18} />} onClick={() => actions.chooseRoute(a.i)} />;
        })}
      </List>
    </Collapsible>
  );
}

const tour = (r: NonNullable<UIState["route"]>, stops: Spot[], listed = r.listed, loop = r.loop) => actions.tour(r.from, stops, listed, loop);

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
    <VStack gap={2} data-peek={live ? "open" : undefined}>
      <Progress s={s} w={w} live={live} />
      {s.route!.stuck && <Note icon={RouteOff} text="No detour found. This route still includes the section you avoided." />}
      {w.walked < Math.round(w.meters) && (
        <Button size={size} label="Avoid the way ahead" width="100%" icon={<RouteOff size={16} />} onClick={() => (onAvoid?.(), actions.avoidAhead())} />
      )}
    </VStack>
  );
}

/** One "Preview route" button until used, then the player (play, scrub, speed), where it is and the camera view. While GPS has
 *  the walker (`live`), only the view shows (so GPS navigation can use Follow and Walk), the preview below. */
function Preview({ s, w, full, onAddStop, opened, onOpen }: { s: UIState; w: NonNullable<UIState["walk"]>; full: boolean; onAddStop: () => void; opened: boolean; onOpen: () => void }) {
  // the walk can also move without the button (Walk view scroll, keys): then show the player too
  const player = w.playing || (!w.live && (opened || w.s !== 0));
  const replay = !w.playing && w.s >= w.max;
  const preview = (
    <HStack gap={2} vAlign="center">
      <StackItem size="fill">
        <Button size={size} label="Preview route" variant={w.live ? "ghost" : "primary"} width="100%" icon={<Play size={16} />} onClick={() => (onOpen(), actions.setPlaying(true))} />
      </StackItem>
      <AddStop full={full} onClick={onAddStop} />
    </HStack>
  );
  if (!player && !w.live && w.view === "map") return preview;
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
 *  then the sliders under a fold of their own. A slider re-routes when let go, not while dragged. With no route on screen
 *  (route/reach/ReachPanel.tsx) there is no round trip. */
export function RouteOptions({ s }: { s: UIState }) {
  const r = s.route;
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
      <HStack gap={2} vAlign="center" paddingBlock={1}>
        <SlidersHorizontal size={18} color="var(--color-icon-secondary)" aria-hidden />
        <VStack gap={0.5}>
          <Text weight="semibold">Route options</Text>
          <Text type="supporting" color="secondary">{`${name} · ${s.pace[0].toUpperCase()}${s.pace.slice(1)} pace`}</Text>
        </VStack>
      </HStack>
    }>
      <VStack gap={4} paddingBlock={2}>
        <VStack gap={1}>
          <Selector label="Route preference" width="100%" size={size} value={preset === "custom" ? undefined : preset} placeholder="Custom"
            options={PRESETS.map(({ id, label }) => ({ value: id, label }))}
            onChange={(v) => {
              if (!v) return;
              const x = presetPrefs(v, draft, s.outdoorMode);
              set(x.prefs, s.pace, x.mode);
            }} />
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
        {r && !r.busy && (
          <Switch label="Round trip" description="Return to the starting point." width="100%" labelPosition="start" labelSpacing="spread"
            value={r.loop} onChange={(v) => tour(r, r.stops, r.listed, v)} />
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
