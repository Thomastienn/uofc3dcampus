// The route options, folded away under a route and under the reach map: preference, pace and round trip, then Fine tuning, folded again:
// the buildings to go round and the sliders.
import { HStack } from "@astryxdesign/core/HStack";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Slider } from "@astryxdesign/core/Slider";
import { StackItem } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { DoorOpen, SlidersHorizontal, SlidersVertical, TrafficCone } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import type { Prefs } from "../nav";
import { PRESETS, presetOf, presetPrefs, SLIDER_MAX, SLIDER_STEP, toK, toSlider, type OutdoorMode, type Pace } from "../prefs";
import { fit } from "../../campus/facts/hints";
import { Fold } from "../../ui/card/Fold";
import { planFold } from "../../ui/card/kept";
import { size } from "../../ui/Header";
import { actions, type UIState } from "../../ui/store";
import { KNOBS, moved, type Knob } from "./knobs";
import "../route.css";

/** What each preset does, in words, in the preference list. */
const PRESET_HINT: Record<string, string> = {
  best: "Short, and sheltered in bad weather",
  fast: "Least time, counting waits and ice",
  warm: "Stays inside when it can, even if longer",
  easy: "Stairs only to save a long detour",
  stepfree: "No mapped stairs, steps, raised kerbs or doors a wheelchair cannot use",
  outside: "Stays outside when it can, even if longer",
  nolift: "Stairs, wherever there are some",
  wheels: "Few stairs, paved where known",
  public: "Few doors and halls that may need a card",
  custom: "Set each thing under Fine tuning",
};
const CHOICES = [...PRESETS, { id: "custom", label: "Custom" }].map(({ id, label }) => ({ value: id, label, description: PRESET_HINT[id] }));

/** An option's name at the start, its control at the row's end. */
const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <HStack gap={3} vAlign="center" hAlign="between">
    <Text weight="semibold" style={{ flexShrink: 0 }}>{label}</Text>
    <StackItem className="ui-option ui-tight">{children}</StackItem>
  </HStack>
);

/** Everything a first route does not need, folded away. Closed, a line says what is not as usual: the preference, the pace, a building gone round.
 *  A slider re-routes when let go, not while dragged. With no route on screen (route/reach/ReachPanel.tsx) there is no round trip. */
export function RouteOptions({ s }: { s: UIState }) {
  const r = s.route;
  const [draft, setDraft] = useState(s.prefs);
  useEffect(() => setDraft(s.prefs), [s.prefs]);
  /** Custom was picked or a slider moved: the sliders stay, also where they land on a preset's values. */
  const [custom, setCustom] = useState(false);
  const preset = custom ? "custom" : presetOf(draft, s.outdoorMode);
  const set = (p: Prefs, pace: Pace = s.pace, mode?: OutdoorMode) => (setDraft(p), actions.setRoutePrefs(p, pace, mode));
  const keep = planFold("tune"), [tune, setTune] = useState(keep.defaultIsOpen), openTune = (on: boolean) => (setTune(on), keep.onOpenChange(on));
  const changed = (knobs: Knob[], more = 0) => { const n = more + (preset === "custom" ? moved(knobs, draft, s.outdoorMode === "hand") : 0); return n ? `${n} changed` : undefined; };
  const round = r ? s.around : [];
  const knob = ({ key, label, say, min = 0, marks }: Knob) => (
    <VStack key={key} gap={0}>
      <HStack gap={3} vAlign="center" hAlign="between" aria-hidden>
        <Text weight="semibold">{label}</Text>
        <Text type="supporting" color="secondary" hasTabularNumbers>{say(draft[key])}</Text>
      </HStack>
      <Slider label={label} isLabelHidden min={min} max={SLIDER_MAX} marks={marks} step={SLIDER_STEP} valueDisplay="none" formatValue={(v) => say(toK(v))}
        value={toSlider(draft[key])} onChange={(v: number) => (setCustom(true), setDraft({ ...draft, [key]: toK(v) }))} onChangeEnd={(v: number) => set({ ...draft, [key]: toK(v) })} />
    </VStack>
  );
  return (
    <Fold {...planFold("options")} icon={SlidersHorizontal} title="Route options" hint={fit("Route options", [
      ...(preset === "best" ? [] : [CHOICES.find((p) => p.value === preset)!.label]),
      ...(s.pace === "normal" ? [] : [preset === "best" ? `${s.pace} pace` : s.pace]),
      ...(round.length ? [`round ${round.length > 1 ? `${round.length} buildings` : round[0]}`] : []),
    ])}>
      <VStack gap={4} paddingBlock={2}>
        <VStack gap={1}>
          <Row label="Preference">
            <Selector label="Route preference" isLabelHidden width="100%" size={size} value={preset} options={CHOICES}
              renderOption={(o) => <VStack paddingBlock={1} className="ui-choice"><Text>{o.label}</Text><Text type="supporting" color="secondary">{o.description}</Text></VStack>} // Astryx cuts a description at one line
              onChange={(v) => {
                setCustom(v === "custom");
                if (v === "custom") return openTune(true);
                const x = presetPrefs(v, draft, s.outdoorMode);
                set(x.prefs, s.pace, x.mode);
              }} />
          </Row>
          {s.weatherSay && <Text type="supporting" color="secondary">{s.weatherSay}</Text>}
        </VStack>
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
        <Fold isOpen={tune} onOpenChange={openTune} icon={SlidersVertical} title="Fine tuning" hint={changed(Object.values(KNOBS).flat(), round.length)}>
          <VStack gap={4} paddingBlock={2}>
            {r && <Around s={s} passed={r.passed ?? []} stuck={!!r.stuck} />}
            {KNOBS.main.map(knob)}
            <Fold {...planFold("doors")} icon={DoorOpen} title="Doors and rooms" hint={changed(KNOBS.inside)}>
              <VStack gap={4} paddingBlock={2}>{KNOBS.inside.map(knob)}</VStack>
            </Fold>
            <Fold {...planFold("roads")} icon={TrafficCone} title="Roads and paths" hint={changed(KNOBS.ground)}>
              <VStack gap={4} paddingBlock={2}>
                {KNOBS.ground.map(knob)}
                <Text type="supporting" color="secondary">From OpenStreetMap, which does not say of every path what it is made of.</Text>
              </VStack>
            </Fold>
          </VStack>
        </Fold>
      </VStack>
    </Fold>
  );
}

/** The buildings on the way, each to go round by a tap, and those it goes round already, to let back in. */
function Around({ s: { around, buildings }, passed, stuck }: { s: UIState; passed: string[]; stuck: boolean }) {
  const ids = [...new Set([...around, ...passed])].sort(), still = around.filter((id) => passed.includes(id));
  if (!ids.length) return null;
  return (
    <VStack gap={2}>
      <Text weight="semibold">Go round a building</Text>
      <HStack gap={2} wrap="wrap">
        {ids.map((id) => (
          <ToggleButton key={id} size={size} label={`Go round ${id}, ${buildings.find((b) => b.id === id)?.name ?? ""}`} isPressed={around.includes(id)}
            onPressedChange={(on) => actions.goRound(on ? [...around, id] : around.filter((x) => x !== id))}>{id}</ToggleButton>
        ))}
      </HStack>
      {stuck && still.length > 0 && <Text type="supporting" color="secondary">No open way round {still.join(", ")}.</Text>}
    </VStack>
  );
}
