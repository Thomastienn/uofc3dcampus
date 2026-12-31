// The route on screen, one card at a time: planned here, or walked (walkthrough/WalkCard.tsx) once "Show me the way" is pressed.
// The plan, top to bottom: where from and when (a tap changes them; App.tsx picks the start), the time, length and arrival, warnings, the
// way as a strip and a line (walkthrough/WayStrip.tsx), one "Show me the way" button with the add-stop button beside it (App.tsx searches
// for the stop), then at most three closed lines: the steps in words (walkthrough/Steps.tsx), the stops of a route with several or else
// the other routes, and Route options (tune/RouteOptions.tsx).
// On phones the sheet opens down to the first step ([data-peek="open"]) and folds to the time, length and warnings (the first [data-peek]).
import { Button } from "@astryxdesign/core/Button";
import { DateTimeInput, type ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { Popover } from "@astryxdesign/core/Popover";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowUp, ChevronDown, Clock, IdCard, MapPin, MapPinPlus, Play, Route, StairsArrowUpRight, ThermometerSun, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { FromButton, fromName } from "./start/FromButton";
import { Caveats, Warnings } from "./walkthrough/Notes";
import { Steps } from "./walkthrough/Steps";
import { WalkCard } from "./walkthrough/WalkCard";
import { Answer, WayStrip } from "./walkthrough/WayStrip";
import { ALTERNATIVES, minutes, PRESETS, presetOf } from "./prefs";
import { RouteOptions } from "./tune/RouteOptions";
import { MAX_STOPS } from "./tour";
import { fit } from "../campus/facts/hints";
import { leaveSay, throughSay } from "../campus/facts/hours/closed";
import { campusIso, fromCampusIso } from "../campus/facts/hours/hours";
import { sceneDate } from "../life/clock";
import { Disc } from "../ui/card/Disc";
import { Fold } from "../ui/card/Fold";
import { planFold, useTop } from "../ui/card/kept";
import { Header, size } from "../ui/Header";
import { routeQuery } from "../camera/link";
import { actions, openWalk, spotName, walking, type Spot, type UIState } from "../ui/store";
import "./route.css";

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
/** What a route walks besides its length: "60 m outside, 2 floors by stairs". What may stop you comes first. */
const facts = (outside: number, stairs: number, locked = 0, unsure = 0, emergency = 0) =>
  [locked > 0 ? "card needed" : unsure > 0 && "may need a card", emergency > 0 && "emergency exit", outside >= 5 && `${Math.round(outside)} m outside`, stairs > 0 && `${plural(stairs, "floor")} by stairs`].filter(Boolean).join(", ");

export function RoutePanel({ s, onEdit }: { s: UIState; onEdit: (what: "start" | "stop") => void }) {
  return walking(s) ? <WalkCard s={s} onAddStop={() => onEdit("stop")} /> : <Plan s={s} onEdit={onEdit} />;
}

/** While the same trip is found again (an option moved), the way last shown stays, or the sheet would fold and scroll up under the finger. */
function Plan({ s: now, onEdit }: { s: UIState; onEdit: (what: "start" | "stop") => void }) {
  const last = useRef(now), old = last.current.route, again = now.route!.busy && old?.from === now.route!.from && old.to === now.route!.to && !old.busy;
  const s = again ? { ...now, route: old, walk: last.current.walk } : now;
  useEffect(() => { if (!now.route!.busy) last.current = now; });
  const r = s.route!, found = !r.busy && r.meters !== undefined, full = r.stops.length >= MAX_STOPS, body = useRef<HTMLDivElement>(null);
  useTop(body, r.stops);
  return (
    <VStack gap={3} ref={body}>
      <VStack gap={0}>
        <Header title={!r.loop ? spotName(r.to) : r.stops.length > 1 ? "Round trip" : `${spotName(r.to)} and back`} onClose={actions.clearRoute} share={routeQuery(r)} />
        {/* the same row in every state, so the leave time's picker stays open while the route is found again */}
        <HStack gap={2} wrap="wrap">
          <FromButton name={fromName(r.from)} more={r.stops.length > 1 ? ` · ${r.stops.length} stops` : ""} onClick={() => onEdit("start")} />
          <LeaveAt s={s} />
        </HStack>
      </VStack>
      {r.busy ? <HStack gap={2} vAlign="center" data-peek="open"><Spinner size="sm" /><Text color="secondary">{r.msg}</Text></HStack>
        : !found ? <Text>{r.msg}</Text> // no way found: the sheet shows all of it, the options to change included
        : <VStack gap={2}>
          <VStack gap={2} data-peek><Answer s={s} /><Warnings r={r} /></VStack>
          {s.walk && <WayStrip r={r} w={s.walk} icy={s.icy} />}
        </VStack>}
      {found && <Caveats r={r} />}
      {found && s.walk && (
        <HStack gap={2} vAlign="center" data-peek="open">
          <StackItem size="fill">
            {/* by GPS where it has the walker on the route, else played */}
            <Button size={size} label="Show me the way" variant="primary" width="100%" isLoading={again} icon={<Play size={16} />} onClick={() => (openWalk(), s.walk?.live || actions.setPlaying(true))} />
          </StackItem>
          <IconButton size={size} label="Add stop" tooltip={full ? `A route takes at most ${MAX_STOPS} stops` : "Add stop"} isDisabled={full} icon={<MapPinPlus size={18} />} onClick={() => onEdit("stop")} />
        </HStack>
      )}
      <CollapsibleGroup hasDividers density={size === "lg" ? "spacious" : "balanced"}>
        {found && s.walk && <Steps r={r} w={s.walk} walking={false} />}
        {r.stops.length > 1 && <Stops r={r} />}
        {found && <Alternatives s={s} />}
        <RouteOptions s={s} />
      </CollapsibleGroup>
    </VStack>
  );
}

/** When the route leaves: now, or a time picked (campus time). The hours on the way are read for when it gets there. */
function LeaveAt({ s }: { s: UIState }) {
  const now = sceneDate(location.search), at = s.leaveAt === null ? null : new Date(s.leaveAt);
  return (
    <Popover label="Leave time" content={
      <VStack gap={2}>
        <DateTimeInput label="Leave at" description="Calgary time. Routes avoid buildings expected to be closed when you arrive."
          value={campusIso(at ?? now) as ISODateTimeString} min={campusIso(now) as ISODateTimeString} hourFormat="24h" size="sm" width="100%"
          onChange={(v) => v && actions.setLeaveAt(fromCampusIso(v.slice(0, 16)).getTime())} />
        {at && <Button size={size} label="Leave now" variant="secondary" width="100%" icon={<Clock size={16} />} onClick={() => actions.setLeaveAt(null)} />}
      </VStack>
    }>
      <Button size={size} label={leaveSay(at, now)} variant="ghost" className="ui-from" style={{ maxWidth: "none" }} endContent={<ChevronDown size={16} />} />
    </Popover>
  );
}

/** Other ways to the same place, as their grey lines on the map offer them: what each is like, and what it adds. A tap walks that way. */
function Alternatives({ s }: { s: UIState }) {
  const r = s.route!;
  if (!r.alts?.length) return null;
  const extra = (m: number, sec: number) => {
    const d = minutes(m, s.pace, sec) - minutes(r.meters!, s.pace, r.seconds), dm = Math.round(m - r.meters!);
    return d ? `${d > 0 ? "+" : ""}${d} min` : dm ? `${dm > 0 ? "+" : ""}${dm} m` : "Same time";
  };
  return (
    <Fold {...planFold("alts")} icon={Route} title="Other routes" hint={[...new Set(r.alts.map((a) => minutes(a.meters, s.pace, a.seconds)))].sort((a, b) => a - b).map((m) => `${m} min`).join(", ")}>
      <List density="compact" edge="flush">
        {r.alts.map((a) => {
          const label = a.kind === "best" ? PRESETS.find((p) => p.id === presetOf(s.prefs, s.outdoorMode))?.label ?? "Your options"
            : a.kind === "card" ? throughSay(a.through) : ALTERNATIVES.find((x) => x.id === a.kind)?.label ?? "Other way";
          const Icon = a.kind === "warm" ? ThermometerSun : a.kind === "easy" ? StairsArrowUpRight : a.kind === "card" ? IdCard : Route;
          return <ListItem key={a.i} label={label} description={facts(a.outside, a.stairs, a.locked + a.through.length, a.unsure, a.emergency) || undefined}
            startContent={<Disc icon={Icon} />} endContent={<Text size="lg" weight="bold" hasTabularNumbers>{extra(a.meters, a.seconds)}</Text>} onClick={() => actions.chooseRoute(a.i)} />;
        })}
      </List>
    </Fold>
  );
}

const tour = (r: NonNullable<UIState["route"]>, stops: Spot[], listed = r.listed) => actions.tour(r.from, stops, listed, r.loop);

/** The stops of a route with several, numbered like their tags on the map: drop one, or (in your own order) move it earlier.
 *  Then how they are ordered. It stays while the route is found again, so it is still open for the next change. */
function Stops({ r }: { r: NonNullable<UIState["route"]> }) {
  return (
    <Fold {...planFold("stops")} icon={MapPin} title={`${r.stops.length} stops`} hint={fit(`${r.stops.length} stops`, r.stops.map(spotName))}>
      <VStack gap={2} paddingBlock={2}>
        <List density="compact" edge="flush">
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
    </Fold>
  );
}
