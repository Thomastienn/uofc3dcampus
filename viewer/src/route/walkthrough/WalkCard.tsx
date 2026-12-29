// The route while it is walked, by GPS (`live`) or in a preview: the next step first, then the player or the time left, then the map's
// views with the speaker, and the rest in a More menu. The whole route's steps are folded under them.
// On phones the sheet folds to the first [data-peek] part and opens down to the views.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { MoreMenu } from "@astryxdesign/core/MoreMenu";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Slider } from "@astryxdesign/core/Slider";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import { VStack } from "@astryxdesign/core/VStack";
import { Flag, MapPin, MapPinPlus, Pause, Play, RotateCcw, RouteOff, Share2, X } from "lucide-react";
import { useSyncExternalStore } from "react";
import { routeQuery } from "../../camera/link";
import { report } from "../../report/live";
import { Disc } from "../../ui/card/Disc";
import { size, touch, useShare } from "../../ui/Header";
import { actions, spotName, ui, type UIState, type View } from "../../ui/store";
import { minutes } from "../prefs";
import { stepAt } from "../steps";
import { MAX_STOPS } from "../tour";
import { VoiceButton, VoiceNote } from "../voice/VoiceButton";
import { Caveats, Note, Warnings } from "./Notes";
import { lookOf, metres, Steps, useWalk, type Walk } from "./Steps";
import { leftOf } from "./walk";
import { Answer } from "./WayStrip";
import "../route.css";

/** How the mouse moves each view; a finger finds out by itself. */
const VIEW_HINT: Partial<Record<View, string>> = {
  follow: "Right-drag to turn the view, scroll to zoom, Esc for the map.",
  walk: "Right-drag to look around, scroll to move along the route, Esc for the map.",
};

export function WalkCard({ s, live, onOpen, onLeave, onAddStop }: { s: UIState; live: boolean; onOpen: () => void; onLeave: () => void; onAddStop: () => void }) {
  const r = s.route!, w = s.walk, title = r.loop ? "Round trip" : spotName(r.to), query = routeQuery(r), { said, share } = useShare(title, query);
  const arrived = useSyncExternalStore(ui.subscribe, () => { const w = ui.get().walk; return !!w && leftOf(w).arrived; });
  const close = <IconButton size={size} label={live ? "Close" : "Close preview"} icon={<X size={18} />} variant="ghost" onClick={live ? actions.clearRoute : onLeave} />;
  if (!w) return (
    <HStack gap={2} vAlign="center" data-peek="open">
      <Spinner size="sm" />
      <StackItem size="fill"><Text color="secondary">{r.msg}</Text></StackItem>
      {close}
    </HStack>
  );
  const avoid = () => (live || onOpen(), actions.avoidAhead()), hint = touch ? undefined : VIEW_HINT[w.view];
  return (
    <VStack gap={3}>
      <VStack gap={3} data-peek>
        <HStack gap={3} vAlign="start">
          <StackItem size="fill"><Next s={s} w={w} live={live} /></StackItem>
          {close}
        </HStack>
        {!live && <Player w={w} />}
        {live && !arrived && <>
          <Left s={s} w={w} />
          <Button size={size} label="Avoid the way ahead" width="100%" icon={<RouteOff size={16} />} onClick={avoid} />
        </>}
      </VStack>
      <VStack gap={2} data-peek="open">
        <HStack gap={2} vAlign="center">
          <StackItem size="fill" className="ui-tight">
            {/* always there, on or off: the switch would be drawn anew without it and lose the focus */}
            <Tooltip content={hint} isEnabled={!!hint}>
              <SegmentedControl size={size} label="View" layout="fill" value={w.view} onChange={(v) => actions.setView(v as View)}>
                <SegmentedControlItem value="map" label="Map" />
                <SegmentedControlItem value="follow" label="Follow" />
                <SegmentedControlItem value="walk" label="Walk" />
              </SegmentedControl>
            </Tooltip>
          </StackItem>
          <VoiceButton />
          <MoreMenu size={size} label="More" alignment="end" items={[
            ...(live ? [{ label: "Show me the way", icon: <Play size={16} />, onClick: () => (onOpen(), actions.setPlaying(true)) }]
              : arrived ? [] : [{ label: "Avoid the way ahead", icon: <RouteOff size={16} />, onClick: avoid }]),
            { label: "Add stop", icon: <MapPinPlus size={16} />, isDisabled: r.stops.length >= MAX_STOPS, onClick: onAddStop },
            { label: "Share link", icon: <Share2 size={16} />, onClick: () => void share() },
            { label: "Report a problem", icon: <Flag size={16} />, onClick: () => report.open(title, query) },
          ]} />
        </HStack>
        {said && <Text color="secondary" role="status">{said}</Text>}
      </VStack>
      <VoiceNote />
      {r.stuck && <Note icon={RouteOff} text="No detour found. This route still includes the section you avoided." />}
      {live && <Warnings r={r} />}
      <Caveats r={r} />
      <Steps r={r} w={w} walking onOpen={onOpen} />
    </VStack>
  );
}

/** What to do next and how far off it is, then where the walker is now: "Leave MS on the north side", "In 53 m · MS Floor 01". */
function Next({ s, w, live }: { s: UIState; w: Walk; live: boolean }) {
  w = useWalk(w);
  const r = s.route!, left = leftOf(w, r.seconds), step = r.steps!.at(stepAt(r.steps!, w.cum, w.s).next)!; // none ahead (-1): the last, the arrival
  const [icon, hue] = left.arrived ? [MapPin, "orange" as const] : lookOf(step), off = metres(w, w.cum[step.i] - w.s);
  return (
    <HStack gap={3} vAlign="start">
      <Disc icon={icon} hue={hue} />
      <StackItem size="fill">
        <VStack gap={0}>
          <Text type="large" weight="semibold">{left.arrived ? "Arrived" : step.text}</Text>
          <Text color="secondary" hasTabularNumbers>
            {left.arrived ? (r.loop ? "Back at the start" : spotName(r.to)) : <>
              <Text color="primary" weight="semibold">{off > 0 ? `In ${off} m` : "Now"}</Text>
              {` · ${w.here.b ? `${w.here.b} Floor ${w.here.level}` : "Outside"}`}
              {!live && <>{" · "}<span style={{ whiteSpace: "nowrap" }}>{`${minutes(left.meters, s.pace, left.seconds)} min left`}</span></>}
            </>}
          </Text>
        </VStack>
      </StackItem>
    </HStack>
  );
}

const Left = ({ s, w }: { s: UIState; w: Walk }) => <Answer s={s} left={leftOf(useWalk(w), s.route!.seconds)} />;

/** Play, scrub, speed (store.ts previewing). */
function Player({ w }: { w: Walk }) {
  w = useWalk(w);
  const replay = !w.playing && w.s >= w.max;
  return (
    <HStack gap={2} vAlign="center">
      <IconButton size={size} label={w.playing ? "Pause" : replay ? "Replay" : "Play"} variant="primary"
        icon={w.playing ? <Pause size={18} /> : replay ? <RotateCcw size={18} /> : <Play size={18} />} onClick={() => actions.setPlaying(!w.playing)} />
      <StackItem size="fill">
        <Slider label="Distance along the route" isLabelHidden valueDisplay="none" min={0} max={w.max} step={0.1}
          value={w.s} onChange={(v: number) => actions.scrub(v)} />
      </StackItem>
      <Button size={size} label={`Speed ${w.speed}×`} variant="ghost" onClick={actions.nextSpeed}>{`${w.speed}×`}</Button>
    </HStack>
  );
}
