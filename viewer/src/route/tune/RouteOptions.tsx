// The route options, folded away under a route and under the reach map: preference and the sliders it sets, the buildings to go round, pace,
// round trip, and how the way they make differs from Best's.
import { HStack } from "@astryxdesign/core/HStack";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Slider } from "@astryxdesign/core/Slider";
import { StackItem } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Check, DoorOpen, SlidersHorizontal, TrafficCone } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { Prefs } from "../nav";
import { minutes, PRESETS, presetOf, presetPrefs, SLIDER_MAX, SLIDER_STEP, type OutdoorMode, type Pace } from "../prefs";
import { firstOf, fit } from "../../campus/facts/hints";
import { Fold } from "../../ui/card/Fold";
import { planFold } from "../../ui/card/kept";
import { size } from "../../ui/Header";
import { actions, type UIState } from "../../ui/store";
import { against } from "./effect";
import { KNOBS, tuned, type Knob } from "./knobs";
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
  custom: "The sliders as you set them",
};
const CHOICES = [...PRESETS, { id: "custom", label: "Custom" }].map(({ id, label }) => ({ value: id, label, description: PRESET_HINT[id] }));

/** An option's name at the start, its control at the row's end. */
const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <HStack gap={3} vAlign="center" hAlign="between">
    <Text weight="semibold" style={{ flexShrink: 0 }}>{label}</Text>
    <StackItem className="ui-option ui-tight">{children}</StackItem>
  </HStack>
);

const MIDDLE = [{ value: 0 }];

/** Everything a first route does not need, folded away; closed, the line says only what is not as usual. The preference, the sliders it sets, pace, round trip, and what they did to the route.
 *  A slider re-routes when let go, not while dragged. With no route on screen (route/reach/ReachPanel.tsx) there is no round trip. */
export function RouteOptions({ s }: { s: UIState }) {
  const r = s.route;
  const [draft, setDraft] = useState(s.prefs);
  useEffect(() => setDraft(s.prefs), [s.prefs]);
  const preset = presetOf(draft, draft.outdoor === s.prefs.outdoor ? s.outdoorMode : "hand");
  const set = (p: Prefs, pace: Pace = s.pace, mode?: OutdoorMode) => (setDraft(p), actions.setRoutePrefs(p, pace, mode));
  const knob = ({ id, label, ends, min, at, put, say }: Knob) => {
    const v = at(draft), part = (x: number) => (x - min) / (SLIDER_MAX - min), two = ends.length === 3;
    return (
      <VStack key={id} gap={0} className={two ? "ui-two-way" : undefined} style={{ "--lo": part(Math.min(v, 0)), "--hi": part(Math.max(v, 0)) } as CSSProperties}>
        <HStack gap={3} vAlign="center" hAlign="between" aria-hidden>
          <Text weight="semibold">{label}</Text>
          <Text type="supporting" color="secondary" hasTabularNumbers>{say(draft)}</Text>
        </HStack>
        <Slider label={label} isLabelHidden min={min} max={SLIDER_MAX} marks={two ? MIDDLE : undefined} step={SLIDER_STEP} valueDisplay="none" formatValue={(x) => say(put(draft, x))}
          value={v} onChange={(x: number) => setDraft(put(draft, x))} onChangeEnd={(x: number) => set(put(draft, x))} />
        <div className="ui-ends">{ends.map((end) => <Text key={end} type="supporting" color="secondary">{end}</Text>)}</div>
      </VStack>
    );
  };
  const [outside, ...others] = KNOBS.main.map(knob), round = r ? s.around : [];
  /** What is moved in a closed group: a name, or how many where none fits. */
  const inside = (title: string, knobs: Knob[]) => { const names = tuned(knobs, draft); return firstOf(title, names) ?? (names.length ? `${names.length} changed` : undefined); };
  const way = r && !r.busy && r.meters !== undefined ? { meters: r.meters, seconds: r.seconds!, outside: r.outside!, stairs: r.stairs! } : null;
  return (
    <Fold {...planFold("options")} icon={SlidersHorizontal} title="Route options" hint={fit("Route options", [
      ...(preset === "best" ? [] : [CHOICES.find((p) => p.value === preset)!.label]),
      ...(s.pace === "normal" ? [] : [preset === "best" ? `${s.pace} pace` : s.pace]),
      ...(round.length ? [`round ${round.length > 1 ? `${round.length} buildings` : round[0]}`] : []),
    ])}>
      <VStack gap={4} paddingBlock={2}>
        <Row label="Preference">
          <Selector label="Route preference" isLabelHidden width="100%" size={size} value={preset} options={CHOICES.filter((c) => c.value !== "custom" || preset === "custom")}
            renderOption={(o) => <VStack paddingBlock={1} className="ui-choice"><Text>{o.label}</Text><Text type="supporting" color="secondary">{o.description}</Text></VStack>} // Astryx cuts a description at one line
            onChange={(v) => {
              if (v === "custom") return;
              const x = presetPrefs(v, draft, s.outdoorMode);
              set(x.prefs, s.pace, x.mode);
            }} />
        </Row>
        <VStack gap={1}>
          {outside}
          {s.weatherSay && <Text type="supporting" color="secondary">{s.weatherSay}</Text>}
        </VStack>
        {others}
        <Fold {...planFold("doors")} icon={DoorOpen} title="Doors and rooms" hint={inside("Doors and rooms", KNOBS.inside)}>
          <VStack gap={4} paddingBlock={2}>{KNOBS.inside.map(knob)}</VStack>
        </Fold>
        <Fold {...planFold("roads")} icon={TrafficCone} title="Roads and paths" hint={inside("Roads and paths", KNOBS.ground)}>
          <VStack gap={4} paddingBlock={2}>
            {KNOBS.ground.map(knob)}
            <Text type="supporting" color="secondary">From OpenStreetMap, which does not say of every path what it is made of.</Text>
          </VStack>
        </Fold>
        {r && <Around s={s} passed={r.passed ?? []} stuck={!!r.stuck} />}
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
        {way && (
          <div className="ui-effect" role="status">
            <Text weight="semibold" hasTabularNumbers>{`${minutes(way.meters, s.pace, way.seconds)} min · ${Math.round(way.meters)} m`}</Text>
            {r?.best && !(preset === "best" && r.best.same) && <Text type="supporting" color="secondary" display="block">{against(way, r.best, r.best.same, s.pace)}</Text>}
          </div>
        )}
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
          <ToggleButton key={id} size={size} className="ui-filter" pressedIcon={<Check size={16} />} label={`Go round ${id}, ${buildings.find((b) => b.id === id)?.name ?? ""}`} isPressed={around.includes(id)}
            onPressedChange={(on) => actions.goRound(on ? [...around, id] : around.filter((x) => x !== id))}>{id}</ToggleButton>
        ))}
      </HStack>
      {stuck && still.length > 0 && <Text type="supporting" color="secondary">No open way round {still.join(", ")}.</Text>}
    </VStack>
  );
}
