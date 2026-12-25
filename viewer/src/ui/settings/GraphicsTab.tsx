// The Graphics tab: the preset and what it does, the scenery and its time, season and traffic, the settings a preset sets, and the drone view.
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Kbd } from "@astryxdesign/core/Kbd";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Drone, Gauge, SlidersHorizontal, Sun } from "lucide-react";
import { useState } from "react";
import { SEASONS, TIMES, type Clock } from "../../life/clock";
import type { Traffic } from "../../life/movers/cars/rush";
import type { Graphics, Quality } from "../../quality";
import { dedicated } from "../../ultra/gpu";
import { UltraNotice } from "../../ultra/UltraNotice";
import { size, touch } from "../Header";
import { actions, type UIState } from "../store";
import { Details, DiscRow, NEEDS_SCENERY, Toggle } from "./rows";

/** What each Graphics preset does, under the preset control. */
const PRESET_HINT: Record<Quality, string> = {
  auto: "Starts with your device’s recommended settings and lowers detail if the map slows down.",
  high: "Full detail, lighting and motion.",
  ultra: "Experimental and not recommended: trees may turn black. High with photo ground, every real tree and bounced light, on the main campus. Needs a strong graphics card and a 650 MB download.",
  medium: "Lighter models and simpler lighting.",
  low: "Saves battery with fewer trees and cars and no motion.",
  verylow: "Simple map without textures, trees, cars or sky effects.",
  custom: "Use Advanced graphics to adjust individual settings.",
};
const PRESET_NAMES: [Quality, string][] = [["auto", "Auto"], ["verylow", "Very low"], ["low", "Low"], ["medium", "Medium"], ["high", "High"], ["ultra", "Ultra (experimental)"], ["custom", "Custom"]];
const AMOUNT = (few: number, some: number): [unknown, string][] => [[0, "None"], [few, "Few"], [some, "Some"], [1, "All"]];
/** The Graphics settings a preset sets, as segmented choices (value: label) or switches with what they do. */
const CHOICES: [keyof Graphics, string, [unknown, string][]][] = [
  ["resolution", "Resolution", [[1, "Low"], [1.5, "Medium"], [2, "High"]]],
  ["detail", "Model detail", [["low", "Low"], ["medium", "Medium"], ["high", "High"]]],
  ["satellite", "Satellite ground", [["off", "Off"], ["standard", "Standard"], ["sharp", "Sharp"]]],
  ["trees", "Trees", AMOUNT(0.35, 0.6)],
  ["cars", "Parked cars", AMOUNT(0.25, 0.5)],
];
const SWITCHES: [keyof Graphics, string, string][] = [
  ["lighting", "Rich lighting", "Lit ground, soft shading and crisper shadows."],
  ["motion", "Moving scenery", "Animate wind, water and traffic."],
  ["smooth", "Smooth edges", "Changes after a reload."],
];
const TRAFFIC: Record<Traffic, string> = { auto: "Auto", off: "Off", light: "Light", normal: "Normal", heavy: "Heavy" };
/** What the drone does, and its keys (Kbd), or how the mouse does it. */
const DRONE: [string, string[] | string][] = [
  ["Fly", ["w", "a", "s", "d"]], ["Look", "Right-drag"],
  ["Up", ["space", "e"]], ["Jump ahead or back", "Scroll"],
  ["Down", ["q", "c"]], ["Slow down (hold)", ["shift"]],
  ["Land", ["esc"]],
];

/** A choice in line with the others of its group: its name at the start, the list at the row's end. */
const Pick = <K extends string>({ label, names, value, onChange, off }: { label: string; names: Record<K, string>; value: K; onChange: (v: K) => void; off?: string }) => (
  <HStack gap={3} vAlign="center">
    <StackItem size="fill"><Text weight="semibold" color={off ? "disabled" : undefined}>{label}</Text></StackItem>
    <Selector label={label} isLabelHidden size={size} width="9rem" value={value} isDisabled={!!off} disabledMessage={off} onChange={(v) => onChange(v as K)}
      options={Object.entries<string>(names).map(([value, label]) => ({ value, label }))} />
  </HStack>
);

/** Changing a setting a preset sets makes the preset Custom. */
export function GraphicsTab({ s, onClose }: { s: UIState; onClose: () => void }) {
  const g = s.graphics, busy = s.switching !== null, off = g.scenery ? undefined : NEEDS_SCENERY;
  const [asking, setAsking] = useState(false);
  const set = (k: keyof Graphics, v: Graphics[keyof Graphics]) => actions.setGraphics({ ...g, [k]: v });
  /** Why k does nothing now, if so. */
  const idle = (k: keyof Graphics) => (g.ultra && (k === "satellite" || k === "lighting") ? "Part of Ultra" : !g.scenery && (k === "trees" || k === "cars") ? "Needs Scenery on" : undefined);
  return (
    <>
      <DiscRow icon={Gauge} hue="purple">
        <VStack gap={1}>
          <HStack gap={3} vAlign="center">
            <StackItem size="fill"><Text weight="semibold">Graphics quality</Text></StackItem>
            <Selector label="Graphics quality" isLabelHidden width="9rem" size={size}
              options={PRESET_NAMES.filter(([v]) => v !== "ultra" || s.ultra || g.ultra).map(([value, label]) => ({ value, label }))} value={s.quality}
              onChange={(v) => (v === "ultra" && !g.ultra ? setAsking(true) : actions.setQuality(v as Quality))} isDisabled={busy} disabledMessage="Switching graphics…"
              renderValue={(o) => (o.value === "ultra" ? "Ultra" : o.label)} />
          </HStack>
          <Text type="supporting" color="secondary">{PRESET_HINT[s.quality]}</Text>
        </VStack>
      </DiscRow>
      <UltraNotice isOpen={asking} strongGpu={dedicated(s.gpu)} onClose={() => setAsking(false)} onUse={() => (setAsking(false), actions.setQuality("ultra"))} />
      <Divider />
      <DiscRow icon={Sun} hue="orange">
        <Toggle label="Scenery" description="Sky, seasons, textures, trees, cars and animals." value={g.scenery} onChange={(v) => set("scenery", v)} isDisabled={busy} />
      </DiscRow>
      <VStack gap={2} paddingBlockStart={1} paddingBlockEnd={3}>
        <Pick label="Time of day" names={TIMES} value={s.clock.time} onChange={(time: Clock["time"]) => actions.setClock({ ...s.clock, time })} off={off} />
        <Pick label="Season" names={SEASONS} value={s.clock.season} onChange={(season: Clock["season"]) => actions.setClock({ ...s.clock, season })} off={off} />
        <Pick label="Traffic" names={TRAFFIC} value={s.traffic} onChange={actions.setTraffic} off={off} />
        <VStack gap={0}>
          <Text type="supporting" color="secondary">{off ? "Turn on Scenery to change these." : "Auto follows Calgary’s clock, season and live weather."}</Text>
          {!off && !g.motion && <Text type="supporting" color="secondary">Traffic moves once Moving scenery is on, in Advanced graphics.</Text>}
        </VStack>
      </VStack>
      <Divider />
      <Details title="Advanced graphics" icon={SlidersHorizontal} hue="gray" open={s.quality === "custom"}>
        {CHOICES.map(([k, label, names]) => (
          <VStack key={k} gap={1}>
            {k === "trees" && off && <Text type="supporting" color="secondary">Trees and parked cars need Scenery on.</Text>}
            <Text weight="semibold">{label}</Text>
            <SegmentedControl size={size} label={label} layout="fill" className="seg-fit" value={String(g[k])} isDisabled={busy || !!idle(k)} disabledMessage={idle(k) ?? "Switching graphics…"}
              onChange={(v) => set(k, names.find(([n]) => String(n) === v)![0] as Graphics[keyof Graphics])}>
              {names.map(([v, l]) => <SegmentedControlItem key={l} value={String(v)} label={l} />)}
            </SegmentedControl>
          </VStack>
        ))}
        {SWITCHES.map(([k, label, say]) => (
          <Toggle key={k} label={label} description={idle(k) ?? say} value={g[k] as boolean} onChange={(on) => set(k, on)} isDisabled={busy || !!idle(k)} />
        ))}
      </Details>
      {!touch && <>
        <Divider />
        <DiscRow icon={Drone} hue="blue">
          <Toggle label="Drone view" value={s.drone} onChange={(on) => (actions.setDrone(on), on && onClose())} />
        </DiscRow>
        <VStack paddingBlockStart={1} paddingBlockEnd={3}><Grid columns={2} columnGap={6} rowGap={2}>
          {DRONE.map(([does, by]) => (
            <HStack key={does} gap={1} vAlign="center">
              <StackItem size="fill"><Text color="secondary">{does}</Text></StackItem>
              {typeof by === "string" ? <Text weight="medium">{by}</Text> : by.map((k) => <Kbd key={k} keys={k} />)}
            </HStack>
          ))}
        </Grid></VStack>
      </>}
    </>
  );
}
