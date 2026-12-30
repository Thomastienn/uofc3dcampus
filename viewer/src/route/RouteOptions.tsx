// The route options, folded away under a route and under the reach map: preference, with its sliders when it is Custom, pace and round trip.
import { HStack } from "@astryxdesign/core/HStack";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Slider } from "@astryxdesign/core/Slider";
import { StackItem } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { SlidersHorizontal } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import type { Prefs } from "./nav";
import { insideSay, PRESETS, presetOf, presetPrefs, roomsSay, SLIDER_MAX, SLIDER_MIN, SLIDER_STEP, stairsSay, toK, toSlider, type OutdoorMode, type Pace } from "./prefs";
import { Fold } from "../ui/card/Fold";
import { planFold } from "../ui/card/kept";
import { size } from "../ui/Header";
import { actions, type UIState } from "../ui/store";
import "./route.css";

/** What each preset does, in words, in the preference list. */
const PRESET_HINT: Record<string, string> = {
  best: "Balances distance and shelter in bad weather",
  fast: "Least time, with climbs, elevator waits and ice",
  warm: "Stays inside when it can, even if longer",
  easy: "Stairs only to save a long detour",
  stepfree: "No mapped stairs, steps, raised kerbs or doors a wheelchair cannot use",
  custom: "Set inside or outside, stairs and rooms yourself",
};
const CHOICES = [...PRESETS, { id: "custom", label: "Custom" }].map(({ id, label }) => ({ value: id, label, description: PRESET_HINT[id] }));

/** An option's name at the start, its control at the row's end. */
const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <HStack gap={3} vAlign="center" hAlign="between">
    <Text weight="semibold" style={{ flexShrink: 0 }}>{label}</Text>
    <StackItem className="ui-option ui-tight">{children}</StackItem>
  </HStack>
);

/** Everything a first route does not need, folded away: the preference (its sliders under it while it is Custom), pace, round trip.
 *  A slider re-routes when let go, not while dragged. With no route on screen (route/reach/ReachPanel.tsx) there is no round trip. */
export function RouteOptions({ s }: { s: UIState }) {
  const r = s.route;
  const [draft, setDraft] = useState(s.prefs);
  useEffect(() => setDraft(s.prefs), [s.prefs]);
  /** Custom was picked or a slider moved: the sliders stay, also where they land on a preset's values. */
  const [custom, setCustom] = useState(false);
  const preset = custom ? "custom" : presetOf(draft, s.outdoorMode);
  const set = (p: Prefs, pace: Pace = s.pace, mode?: OutdoorMode) => (setDraft(p), actions.setRoutePrefs(p, pace, mode));
  const knob = (key: keyof Prefs, label: string, say: (k: number) => string, min = 0, marks?: { value: number; label?: string }[]) => (
    <VStack gap={0}>
      <HStack gap={3} vAlign="center" hAlign="between" aria-hidden>
        <Text weight="semibold">{label}</Text>
        <Text type="supporting" color="secondary" hasTabularNumbers>{say(draft[key])}</Text>
      </HStack>
      <Slider label={label} isLabelHidden min={min} max={SLIDER_MAX} marks={marks} step={SLIDER_STEP} valueDisplay="none" formatValue={(v) => say(toK(v))}
        value={toSlider(draft[key])} onChange={(v: number) => (setCustom(true), setDraft({ ...draft, [key]: toK(v) }))} onChangeEnd={(v: number) => set({ ...draft, [key]: toK(v) })} />
    </VStack>
  );
  return (
    <Fold {...planFold("options")} icon={SlidersHorizontal} title="Route options" hint={`${CHOICES.find((p) => p.value === preset)!.label} · ${s.pace[0].toUpperCase()}${s.pace.slice(1)} pace`}>
      <VStack gap={4} paddingBlock={2}>
        <VStack gap={1}>
          <Row label="Preference">
            <Selector label="Route preference" isLabelHidden width="100%" size={size} value={preset} options={CHOICES}
              renderOption={(o) => <VStack paddingBlock={1} className="ui-choice"><Text>{o.label}</Text><Text type="supporting" color="secondary">{o.description}</Text></VStack>} // Astryx cuts a description at one line
              onChange={(v) => {
                setCustom(v === "custom");
                if (v === "custom") return;
                const x = presetPrefs(v, draft, s.outdoorMode);
                set(x.prefs, s.pace, x.mode);
              }} />
          </Row>
          {s.weatherSay && <Text type="supporting" color="secondary">{s.weatherSay}</Text>}
        </VStack>
        {preset === "custom" && <>
          {knob("outdoor", "Inside or outside", insideSay, SLIDER_MIN,
            [{ value: SLIDER_MIN, label: "Outside" }, { value: 0, label: "Either" }, { value: 1, label: "Inside" }])}
          {knob("stairs", "Stairs", stairsSay)}
          {knob("rooms", "Cutting through rooms", roomsSay)}
        </>}
        <Row label="Walking pace">
          <SegmentedControl size={size} label="Walking pace" layout="fill" value={s.pace} onChange={(v) => set(draft, v as Pace)}>
            <SegmentedControlItem value="slow" label="Slow" />
            <SegmentedControlItem value="normal" label="Normal" />
            <SegmentedControlItem value="fast" label="Fast" />
          </SegmentedControl>
        </Row>
        {r && !r.busy && (
          <Switch label="Round trip" width="100%" labelPosition="start" labelSpacing="spread"
            value={r.loop} onChange={(v) => actions.tour(r.from, r.stops, r.listed, v)} />
        )}
      </VStack>
    </Fold>
  );
}
