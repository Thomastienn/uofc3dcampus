// The route options, folded away under a route and under the reach map: preset, pace, lit paths, round trip and the fine-tune sliders.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Slider } from "@astryxdesign/core/Slider";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import type { Prefs } from "./nav";
import { insideSay, LIT, PRESETS, presetOf, presetPrefs, roomsSay, SLIDER_MAX, SLIDER_MIN, SLIDER_STEP, stairsSay, toK, toSlider, type OutdoorMode, type Pace } from "./prefs";
import { Fold } from "../ui/card/Fold";
import { size } from "../ui/Header";
import { actions, type UIState } from "../ui/store";

/** What each preset does, in words, under the preset control. */
const PRESET_HINT: Record<string, string> = {
  best: "Balances distance and shelter in cold, hot or wet weather.",
  fast: "Prioritizes time, including climbs, elevator waits and icy paths.",
  warm: "Stays indoors when possible, even on a longer route.",
  easy: "Uses stairs only when they save a long detour.",
  stepfree: "Avoids mapped stairs, steps, raised kerbs and doors a wheelchair cannot use.",
  custom: "Uses the settings below under Fine-tune.",
};

/** Everything a first route does not need, folded away: presets (with what the picked one does), pace, round trip,
 *  then the sliders under a fold of their own. A slider re-routes when let go, not while dragged. With no route on screen
 *  (route/reach/ReachPanel.tsx) there is no round trip. */
export function RouteOptions({ s }: { s: UIState }) {
  const r = s.route;
  const [draft, setDraft] = useState(s.prefs);
  useEffect(() => setDraft(s.prefs), [s.prefs]);
  const preset = presetOf(draft, s.outdoorMode);
  const set = (p: Prefs, pace: Pace = s.pace, mode?: OutdoorMode) => (setDraft(p), actions.setRoutePrefs(p, pace, mode));
  const knob = (key: "outdoor" | "stairs" | "rooms", label: string, say: (k: number) => string, min = 0, marks?: { value: number; label?: string }[]) => (
    <Slider label={label} description={say(draft[key])} min={min} max={SLIDER_MAX} marks={marks} step={SLIDER_STEP} valueDisplay="none" formatValue={(v) => say(toK(v))}
      value={toSlider(draft[key])} onChange={(v: number) => setDraft({ ...draft, [key]: toK(v) })} onChangeEnd={(v: number) => set({ ...draft, [key]: toK(v) })} />
  );
  const name = PRESETS.find((p) => p.id === preset)?.label ?? "Custom";
  return (
    <Fold defaultIsOpen={false} icon={SlidersHorizontal} title="Route options" hint={`${name} · ${s.pace[0].toUpperCase()}${s.pace.slice(1)} pace${draft.dark ? " · Lit paths" : ""}`}>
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
        <Switch label="Lit paths" description="Prefers outdoor paths with lamps, up to three times longer. A guess from lamp positions: brightness is not measured." width="100%" labelPosition="start" labelSpacing="spread"
          value={!!draft.dark} onChange={(v) => set({ ...draft, dark: v ? LIT : undefined })} />
        {r && !r.busy && (
          <Switch label="Round trip" description="Return to the starting point." width="100%" labelPosition="start" labelSpacing="spread"
            value={r.loop} onChange={(v) => actions.tour(r.from, r.stops, r.listed, v)} />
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
    </Fold>
  );
}
