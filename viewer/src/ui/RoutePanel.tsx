// The route on screen: summary, alternatives, route options (presets, sliders, pace) and playback.
// Collapsible on desktop (header and summary only); on phones the sheet's peek does the same.
import { Button } from "@astryxdesign/core/Button";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Slider } from "@astryxdesign/core/Slider";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ChevronDown, ChevronUp, Pause, Play, StairsArrowUpRight, ThermometerSun } from "lucide-react";
import { useEffect, useState } from "react";
import type { Prefs } from "../route/nav";
import { farther, minutes, PRESETS, presetOf, SLIDER_MAX, SLIDER_STEP, stairsWorth, toK, toSlider, type Pace } from "../route/prefs";
import { Header, size, touch } from "./Header";
import { actions, spotName, type UIState, type View } from "./store";

const VIEW_HINT: Partial<Record<View, string>> = touch
  ? { follow: "Drag to turn the view, pinch to zoom.", walk: "Drag to look around." }
  : { follow: "Right-drag to turn the view, scroll to zoom, Esc for the map.",
      walk: "Right-drag to look around, scroll to move along the route, Esc for the map." };

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
/** What a route walks besides its length: "60 m outside · 2 floors by stairs". */
const facts = (outside: number, stairs: number) =>
  [outside >= 5 && `${Math.round(outside)} m outside`, stairs > 0 && `${plural(stairs, "floor")} by stairs`].filter(Boolean).join(" · ");

export function RoutePanel({ s, narrow }: { s: UIState; narrow: boolean }) {
  const r = s.route!, w = s.walk;
  const [folded, setFolded] = useState(false);
  const fold = !narrow && folded;
  return (
    <VStack gap={3}>
      <Header title={spotName(r.to)} sub={`From ${spotName(r.from)}`} onClose={actions.clearRoute} />
      {r.busy ? (
        <HStack gap={2} vAlign="center"><Spinner size="sm" /><Text color="secondary">{r.msg}</Text></HStack>
      ) : r.meters === undefined ? (
        <Text>{r.msg}</Text>
      ) : (
        <HStack gap={2} vAlign="center">
          <StackItem size="fill">
            <VStack gap={0.5}>
              <Text type="large" weight="semibold" hasTabularNumbers>{`${minutes(r.meters, s.pace)} min walk · ${Math.round(r.meters)} m`}</Text>
              {[r.via, facts(r.outside ?? 0, r.stairs ?? 0)].filter(Boolean).map((t) => <Text key={t} color="secondary" hasTabularNumbers>{t}</Text>)}
            </VStack>
          </StackItem>
          {!narrow && (
            <IconButton size={size} label={fold ? "Show route details" : "Hide route details"} variant="ghost"
              icon={fold ? <ChevronDown size={18} /> : <ChevronUp size={18} />} onClick={() => setFolded(!fold)} />
          )}
        </HStack>
      )}
      {!fold && <>
        {!r.busy && r.meters !== undefined && <Alternatives s={s} />}
        <RouteOptions s={s} />
        {w && (
          <VStack gap={2}>
            <HStack gap={2} vAlign="center">
              <IconButton size={size} label={w.playing ? "Pause" : "Play"} variant="primary"
                icon={w.playing ? <Pause size={18} /> : <Play size={18} />} onClick={() => actions.setPlaying(!w.playing)} />
              <StackItem size="fill">
                <Slider label="Distance along the route" isLabelHidden valueDisplay="none" min={0} max={w.max} step={0.1}
                  value={w.s} onChange={(v: number) => actions.scrub(v)} />
              </StackItem>
              <Button size={size} label={`Speed ${w.speed}×`} variant="ghost" onClick={actions.nextSpeed}>{`${w.speed}×`}</Button>
            </HStack>
            <Text color="secondary" hasTabularNumbers>{`${w.where || "Start"} · ${w.walked} of ${Math.round(w.meters)} m`}</Text>
            <SegmentedControl size={size} label="View" layout="fill" value={w.view} onChange={(v) => actions.setView(v as View)}>
              <SegmentedControlItem value="map" label="Map" />
              <SegmentedControlItem value="follow" label="Follow" />
              <SegmentedControlItem value="walk" label="Walk" />
            </SegmentedControl>
            {VIEW_HINT[w.view] && <Text type="supporting" color="secondary">{VIEW_HINT[w.view]}</Text>}
          </VStack>
        )}
      </>}
    </VStack>
  );
}

/** Other ways to the same place and what they trade: "+1 min · 300 m less outside". A tap makes them the route. */
function Alternatives({ s }: { s: UIState }) {
  const r = s.route!;
  if (!r.alts?.length) return null;
  const extra = (m: number) => {
    const d = minutes(m, s.pace) - minutes(r.meters!, s.pace), dm = Math.round(m - r.meters!);
    return d ? `${d > 0 ? "+" : ""}${d} min` : `Same time (${dm >= 0 ? "+" : ""}${dm} m)`;
  };
  return (
    <List density="compact">
      {r.alts.map((a) => {
        const gain = a.outside < r.outside! ? `${Math.round(r.outside! - a.outside)} m less outside` : `${plural(r.stairs! - a.stairs, "floor")} less by stairs`;
        const Icon = a.outside < r.outside! ? ThermometerSun : StairsArrowUpRight;
        return <ListItem key={a.label} label={a.label} description={`${extra(a.meters)} · ${gain}`} startContent={<Icon size={18} />}
          onClick={() => actions.setRoutePrefs(a.prefs, s.pace)} />;
      })}
    </List>
  );
}

/** Presets always in view; sliders and pace behind "Adjust". A slider re-routes when let go, not while dragged. */
function RouteOptions({ s }: { s: UIState }) {
  const [draft, setDraft] = useState(s.prefs);
  useEffect(() => setDraft(s.prefs), [s.prefs]);
  const preset = presetOf(draft);
  const set = (p: Prefs, pace: Pace = s.pace) => (setDraft(p), actions.setRoutePrefs(p, pace));
  const knob = (key: keyof Prefs, label: string, say: (k: number) => string) => (
    <Slider label={label} description={say(draft[key])} min={0} max={SLIDER_MAX} step={SLIDER_STEP} valueDisplay="none" formatValue={(v) => say(toK(v))}
      value={toSlider(draft[key])} onChange={(v: number) => setDraft({ ...draft, [key]: toK(v) })} onChangeEnd={(v: number) => set({ ...draft, [key]: toK(v) })} />
  );
  return (
    <VStack gap={2}>
      <SegmentedControl size={size} label="Route preference" layout="fill" value={preset}
        onChange={(v) => set(PRESETS.find((p) => p.id === v)!.prefs)}>
        {PRESETS.map((p) => <SegmentedControlItem key={p.id} value={p.id} label={p.label} />)}
      </SegmentedControl>
      <Collapsible defaultIsOpen={false} trigger={<Text color="secondary">{preset === "custom" ? "Adjust · Custom" : "Adjust"}</Text>}>
        <VStack gap={4} paddingBlock={2}>
          {knob("outdoor", "Stay inside", farther)}
          {knob("stairs", "Avoid stairs", stairsWorth)}
          {knob("rooms", "Stay in corridors", farther)}
          <VStack gap={1}>
            <Text weight="semibold">Walking pace</Text>
            <SegmentedControl size={size} label="Walking pace" layout="fill" value={s.pace} onChange={(v) => set(draft, v as Pace)}>
              <SegmentedControlItem value="slow" label="Slow" />
              <SegmentedControlItem value="normal" label="Normal" />
              <SegmentedControlItem value="fast" label="Fast" />
            </SegmentedControl>
          </VStack>
        </VStack>
      </Collapsible>
    </VStack>
  );
}
