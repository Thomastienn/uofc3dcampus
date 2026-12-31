// The Graphics tab: the preset and what it does, the sky with its time, season and weather, the scenery with its trees, cars and traffic, the other settings a preset sets, how Explore 3D feels, and the drone view.
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Kbd } from "@astryxdesign/core/Kbd";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Drone, Footprints, Gauge, Keyboard, SlidersHorizontal, Sun, Trees } from "lucide-react";
import { useState } from "react";
import { asked, SEASONS, SKIES, THEMES, TIMES, type Clock } from "../../life/clock";
import type { Traffic } from "../../life/movers/cars/rush";
import type { Graphics, Quality } from "../../quality";
import { dedicated } from "../../ultra/gpu";
import { UltraNotice } from "../../ultra/UltraNotice";
import { size, touch } from "../Header";
import { actions, type UIState } from "../store";
import { LOOK_SPEEDS, VIEWS } from "./comfort";
import { Details, IconRow, Pick, Toggle } from "./rows";
import { AMOUNT, amountOf, SHARES, withScenery } from "./scenery";

/** What each Graphics preset does, under the preset control. */
const PRESET_HINT: Record<Quality, string> = {
  auto: "Set for your device, lower if the map slows down.",
  high: "Full detail, lighting and motion.",
  ultra: "Experimental and not recommended: trees may turn black. High with photo ground, every real tree and bounced light, on the main campus. Needs a strong graphics card and a 650 MB download.",
  medium: "Satellite ground, finer buildings, moving scenery.",
  low: "Real buildings on a plain map, few trees, no motion.",
  verylow: "No textures, trees, cars or sky effects.",
  custom: "Your own mix of the settings below.",
};
const PRESET_NAMES: [Quality, string][] = [["auto", "Auto"], ["verylow", "Very low"], ["low", "Low"], ["medium", "Medium"], ["high", "High"], ["ultra", "Ultra (experimental)"], ["custom", "Custom"]];
/** The Graphics settings a preset sets, as segmented choices (value: label) or switches with what they do. */
const CHOICES: [keyof Graphics, string, [unknown, string][]][] = [
  ["resolution", "Resolution", [[1, "Low"], [1.5, "Medium"], [2, "High"]]],
  ["detail", "Model detail", [["low", "Low"], ["medium", "Medium"], ["high", "High"]]],
  ["satellite", "Satellite ground", [["off", "Off"], ["standard", "Standard"], ["sharp", "Sharp"]]],
  ["fps", "Moving scenery, frames a second", [[30, "30"], [60, "60"], [120, "120"]]],
];
const SWITCHES: [keyof Graphics, string, string][] = [
  ["textures", "Textures", "Brick, glass, roofs and grass."],
  ["shadows", "Shadows", "The sun’s, on the ground and buildings."],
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

/** Changing a setting a preset sets makes the preset Custom. */
export function GraphicsTab({ s, onClose }: { s: UIState; onClose: () => void }) {
  const g = s.graphics, busy = s.switching !== null, switching = "Switching graphics…";
  const [asking, setAsking] = useState(false);
  const set = (k: keyof Graphics, v: Graphics[keyof Graphics]) => actions.setGraphics({ ...g, [k]: v });
  /** Why k does nothing now, if so. */
  const idle = (k: keyof Graphics) => (g.ultra && ["satellite", "lighting", "shadows"].includes(k) ? "Part of Ultra" : undefined);
  return (
    <>
      <IconRow icon={Gauge}>
        <VStack gap={1}>
          <HStack gap={3} vAlign="center">
            <StackItem size="fill"><Text weight="semibold">Graphics quality</Text></StackItem>
            <Selector label="Graphics quality" isLabelHidden width="9rem" size={size}
              options={PRESET_NAMES.filter(([v]) => v !== "ultra" || s.ultra || g.ultra).map(([value, label]) => ({ value, label }))} value={s.quality}
              onChange={(v) => (v === "ultra" && !g.ultra ? setAsking(true) : actions.setQuality(v as Quality))} isDisabled={busy} disabledMessage={switching}
              renderValue={(o) => (o.value === "ultra" ? "Ultra" : o.label)} />
          </HStack>
          <Text type="supporting" color="secondary">{PRESET_HINT[s.quality]}</Text>
        </VStack>
      </IconRow>
      <UltraNotice isOpen={asking} strongGpu={dedicated(s.gpu)} onClose={() => setAsking(false)} onUse={() => (setAsking(false), actions.setQuality("ultra"))} />
      <Divider />
      <IconRow icon={Sun}>
        <Toggle label="Sky and seasons" description={`Day and night, weather, snow.${g.sky ? "" : " For a dark map alone, pick the Dark theme in Map."}`} value={g.sky} onChange={(v) => set("sky", v)} isDisabled={busy} />
      </IconRow>
      {g.sky && <VStack gap={2} paddingBlockStart={1} paddingBlockEnd={3}>
        <Pick label="Time of day" names={TIMES} value={s.clock.time} onChange={(time: Clock["time"]) => actions.setClock({ ...s.clock, time })} />
        <Pick label="Season" names={SEASONS} value={s.clock.season} onChange={(season: Clock["season"]) => actions.setClock({ ...s.clock, season })} />
        <Pick label="Weather" names={SKIES} value={s.clock.weather} onChange={(weather: Clock["weather"]) => actions.setClock({ ...s.clock, weather })} />
        <Text type="supporting" color="secondary">{s.theme !== "auto" && s.clock.time === "auto" ? `The ${THEMES[s.theme]} theme sets Auto to ${asked(s.theme) === "dark" ? "night" : "day"}.` : "Auto follows Calgary’s clock, season and live weather."}</Text>
        {s.clock.weather !== "auto" && <Text type="supporting" color="secondary">{["rain", "snow"].includes(s.clock.weather) && !g.motion ? "It falls once Moving scenery is on, in Advanced graphics. Routes" : "For the map alone: routes"} keep to the real weather.</Text>}
      </VStack>}
      <Divider />
      <IconRow icon={Trees}>
        <Toggle label="Scenery" description="Trees, cars, animals and more." value={g.scenery} onChange={(on) => actions.setGraphics(withScenery(g, on))} isDisabled={busy} />
      </IconRow>
      {g.scenery && <VStack gap={2} paddingBlockStart={1} paddingBlockEnd={3}>
        <Pick label="Trees" names={AMOUNT} value={amountOf("trees", g.trees)} onChange={(a) => set("trees", SHARES.trees[a])} off={busy ? switching : undefined} />
        <Pick label="Parked cars" names={AMOUNT} value={amountOf("cars", g.cars)} onChange={(a) => set("cars", SHARES.cars[a])} off={busy ? switching : undefined} />
        <Pick label="Traffic" names={TRAFFIC} value={s.traffic} onChange={actions.setTraffic} />
        {!g.motion && <Text type="supporting" color="secondary">Traffic moves once Moving scenery is on, in Advanced graphics.</Text>}
      </VStack>}
      <Divider />
      <Details title="Advanced graphics" icon={SlidersHorizontal} open={s.quality === "custom"}>
        {CHOICES.filter(([k]) => k !== "fps" || g.motion).map(([k, label, names]) => (
          <VStack key={k} gap={1}>
            <Text weight="semibold">{label}</Text>
            <SegmentedControl size={size} label={label} layout="fill" className="seg-fit" value={String(g[k])} isDisabled={busy || !!idle(k)} disabledMessage={idle(k) ?? switching}
              onChange={(v) => set(k, names.find(([n]) => String(n) === v)![0] as Graphics[keyof Graphics])}>
              {names.map(([v, l]) => <SegmentedControlItem key={l} value={String(v)} label={l} />)}
            </SegmentedControl>
          </VStack>
        ))}
        {SWITCHES.map(([k, label, say]) => (
          <Toggle key={k} label={label} description={idle(k) ?? say} value={g[k] as boolean} onChange={(on) => set(k, on)} isDisabled={busy || !!idle(k)} />
        ))}
      </Details>
      <Divider />
      <Details title="Explore 3D" icon={Footprints}>
        <Pick label="Look speed" names={LOOK_SPEEDS} value={s.comfort.look} onChange={(look) => actions.setComfort({ ...s.comfort, look })} />
        <Pick label="Field of view" names={VIEWS} value={s.comfort.view} onChange={(view) => actions.setComfort({ ...s.comfort, view })} />
      </Details>
      {!touch && <>
        <Divider />
        <IconRow icon={Drone}>
          <Toggle label="Drone view" value={s.drone} onChange={(on) => (actions.setDrone(on), on && onClose())} />
        </IconRow>
        <Divider />
        <Details title="Drone keys" icon={Keyboard}><Grid columns={2} columnGap={6} rowGap={2}>
          {DRONE.map(([does, by]) => (
            <HStack key={does} gap={1} vAlign="center">
              <StackItem size="fill"><Text color="secondary">{does}</Text></StackItem>
              {typeof by === "string" ? <Text weight="medium">{by}</Text> : by.map((k) => <Kbd key={k} keys={k} />)}
            </HStack>
          ))}
        </Grid></Details>
      </>}
    </>
  );
}
