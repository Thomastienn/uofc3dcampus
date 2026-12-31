// The Graphics tab: the preset, picked by what the map looks like at it, the sky with its time, season and weather, the scenery, the buildings, the other settings a preset sets, how Explore 3D feels, and the drone view.
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Kbd } from "@astryxdesign/core/Kbd";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Building2, CalendarDays, Clock, Cloud, CloudRain, CloudSnow, CloudSun, Drone, Footprints, Leaf, Moon, SlidersHorizontal, Snowflake, Sparkles, Sprout, Sun, Sunrise, Sunset, Trees } from "lucide-react";
import { useState } from "react";
import high from "../../../../levels/high.avif";
import low from "../../../../levels/low.avif";
import medium from "../../../../levels/medium.avif";
import verylow from "../../../../levels/verylow.avif";
import { asked, SEASONS, SKIES, THEMES, TIMES } from "../../../life/clock";
import type { Traffic } from "../../../life/movers/cars/rush";
import { BARE, GRAPHICS_KEY, presetOf, readGraphics, type Graphics, type Level, type Quality } from "../../../quality";
import { dedicated } from "../../../ultra/gpu";
import { UltraNotice } from "../../../ultra/UltraNotice";
import { size, touch } from "../../Header";
import { actions, type UIState } from "../../store";
import { LOOK_SPEEDS, VIEWS } from "../comfort";
import { Pills } from "../controls/Pills";
import { Details, enabled, named, Needs, Segments, Toggle } from "../controls/rows";
import { Tiles, type Tile } from "../controls/Tiles";
import { recall } from "../labels";
import { GRAPHICS_KINDS, MODEL_KINDS, type ModelKind } from "../models";
import { AMOUNT, amountOf, SHARES, withScenery } from "../scenery";
import { MODEL_MARKS } from "./marks";

const LEVELS: [Level, string, string][] = [["verylow", "Very low", verylow], ["low", "Low", low], ["medium", "Medium", medium], ["high", "High", high]];
const LEVEL_TILES: Tile<Quality>[] = LEVELS.map(([value, label, src]) => ({ value, label, picture: <img src={src} alt="" /> }));
const ULTRA: Tile<Quality> = { value: "ultra", label: "Ultra (experimental)", picture: <Sparkles size={24} aria-hidden /> };
const ULTRA_HINT = "Experimental and not recommended: trees may turn black. High with photo ground, every real tree and bounced light, on the main campus. Needs a strong graphics card and a 650 MB download.";
const icon = (Icon: typeof Sun) => <Icon size={18} aria-hidden />;
const TIME_OF_DAY = named(TIMES, { auto: icon(Clock), sunrise: icon(Sunrise), noon: icon(Sun), sunset: icon(Sunset), night: icon(Moon) });
const SEASON = named(SEASONS, { auto: icon(CalendarDays), spring: icon(Sprout), summer: icon(Sun), fall: icon(Leaf), winter: icon(Snowflake) });
const WEATHER = named(SKIES, { auto: icon(CloudSun), clear: icon(Sun), cloudy: icon(Cloud), rain: icon(CloudRain), snow: icon(CloudSnow) });
/** How much a view of so many degrees to each side takes in. */
const cone = (side: number) => {
  const x = 18 * Math.sin((side * Math.PI) / 180), y = 21 - 18 * Math.cos((side * Math.PI) / 180);
  return <svg viewBox="0 0 24 24" width={18} height={18} fill="currentColor" fillOpacity={0.25} stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden><path d={`M12 21L${12 - x} ${y}A18 18 0 0 1 ${12 + x} ${y}z`} /></svg>;
};
const FIELD = named(VIEWS, { narrow: cone(16), normal: cone(26), wide: cone(38) });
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
/** Model switches: those Graphics owns are not here (models.ts GRAPHICS_KINDS). */
const models = (keep: (k: ModelKind) => boolean) => Object.fromEntries(Object.entries(MODEL_KINDS).filter(([k]) => !GRAPHICS_KINDS.includes(k as ModelKind) && keep(k as ModelKind))) as Partial<Record<ModelKind, string>>;
const BUILT = models((k) => !BARE.includes(k)), SCENERY = models((k) => BARE.includes(k) && k !== "surroundings"), SCENERY_HIGH = models((k) => BARE.includes(k));
/** What the drone does, and its keys (Kbd), or how the mouse does it. */
const DRONE: [string, string[] | string][] = [
  ["Fly", ["w", "a", "s", "d"]], ["Look", "Right-drag"],
  ["Up", ["space", "e"]], ["Jump ahead or back", "Scroll"],
  ["Down", ["q", "c"]], ["Slow down (hold)", ["shift"]],
  ["Land", ["esc"]],
];

/** Whether the settings kept as Custom are no preset's: Reset keeps Very low's there. */
const mixed = () => {
  const saved = recall(GRAPHICS_KEY);
  return !!saved && !presetOf(readGraphics(saved));
};

/** Changing a setting a preset sets makes the preset Custom: then no picture is the one picked. */
export function GraphicsTab({ s, onClose }: { s: UIState; onClose: () => void }) {
  const g = s.graphics, busy = s.switching !== null, switching = busy ? "Switching graphics…" : undefined, auto = s.quality === "auto";
  const [asking, setAsking] = useState(false);
  const set = (k: keyof Graphics, v: Graphics[keyof Graphics]) => actions.setGraphics({ ...g, [k]: v });
  const level = auto ? (presetOf(g) ?? "high") : s.quality;
  /** Why k does nothing now, if so. */
  const idle = (k: keyof Graphics) => (g.ultra && ["satellite", "lighting", "shadows"].includes(k) ? "Part of Ultra" : undefined);
  const { time, season, weather } = s.clock, light = asked(s.theme), pinned = [time !== "auto" && TIMES[time], season !== "auto" && SEASONS[season], weather !== "auto" && SKIES[weather]].filter(Boolean);
  return (
    <>
      <VStack gap={3} paddingBlockStart={2} paddingBlockEnd={3}>
        <Tiles big label="Graphics quality" value={level} off={busy} onChange={(v) => (v === "ultra" ? setAsking(true) : actions.setQuality(v))}
          of={s.ultra || g.ultra ? [...LEVEL_TILES, ULTRA] : LEVEL_TILES} />
        {level === "ultra" && <Text type="supporting" color="secondary">{ULTRA_HINT}</Text>}
        <Toggle label="Auto" description="Starts at what suits this device, and goes lower when the map slows down." value={auto} onChange={(on) => actions.setQuality(on ? "auto" : level)} isDisabled={busy} />
      </VStack>
      <UltraNotice isOpen={asking} strongGpu={dedicated(s.gpu)} onClose={() => setAsking(false)} onUse={() => (setAsking(false), actions.setQuality("ultra"))} />
      <Divider />
      <Details title="Sky and seasons" icon={Sun} hint={!g.sky ? "Off" : pinned.length ? pinned.join(", ") : light ? (light === "dark" ? "Night" : "Day") : "As it is now"}>
        <Toggle label="Day and night, weather, snow" value={g.sky} onChange={(v) => set("sky", v)} isDisabled={busy} />
        {g.sky && <>
          <Segments label="Time of day" of={TIME_OF_DAY} value={time} onChange={(time) => actions.setClock({ ...s.clock, time })} />
          <Segments label="Season" of={SEASON} value={season} onChange={(season) => actions.setClock({ ...s.clock, season })} />
          <Segments label="Weather" of={WEATHER} value={weather} onChange={(weather) => actions.setClock({ ...s.clock, weather })} />
          {["rain", "snow"].includes(weather) && !g.motion && <Needs say="It falls with Moving scenery." off={busy} onClick={() => set("motion", true)} />}
          <Text type="supporting" color="secondary">{s.theme !== "auto" && time === "auto" ? `The ${THEMES[s.theme]} theme sets Auto to ${light === "dark" ? "night" : "day"}.` : "Auto is Calgary right now."}
            {weather !== "auto" && " Routes keep to the real weather."}</Text>
        </>}
      </Details>
      <Divider />
      <Details title="Scenery" icon={Trees} hint={g.scenery ? "On" : "Off"}>
        <Toggle label="Trees, cars, animals and more" value={g.scenery} onChange={(on) => actions.setGraphics(withScenery(g, on))} isDisabled={busy} />
        {g.scenery && <>
          <Segments label="Trees" of={named(AMOUNT)} value={amountOf("trees", g.trees)} onChange={(a) => set("trees", SHARES.trees[a])} off={switching} />
          <Segments label="Parked cars" of={named(AMOUNT)} value={amountOf("cars", g.cars)} onChange={(a) => set("cars", SHARES.cars[a])} off={switching} />
          <Segments label="Traffic" of={named(TRAFFIC)} value={s.traffic} onChange={actions.setTraffic} />
          {!g.motion && s.traffic !== "off" && <Needs say="It stands still without Moving scenery." off={busy} onClick={() => set("motion", true)} />}
          <Pills label="Scenery on the map" names={g.detail === "high" ? SCENERY_HIGH : SCENERY} marks={MODEL_MARKS} value={s.models} set={actions.setModels} />
          {g.detail !== "high" && <Needs say="Surrounding buildings need High model detail." off={busy} onClick={() => set("detail", "high")} />}
        </>}
      </Details>
      <Divider />
      <Details title="Buildings and structures" icon={Building2} hint={enabled(Object.keys(BUILT).map((k) => s.models[k as ModelKind]))}>
        <Pills label="Buildings and structures on the map" names={BUILT} marks={MODEL_MARKS} value={s.models} set={actions.setModels} />
      </Details>
      <Divider />
      <Details title="Advanced graphics" icon={SlidersHorizontal} open={level === "custom"} hint={level === "custom" ? "Your own mix" : undefined}>
        {level !== "custom" && mixed() && <Button size={size} label="Back to your own mix" isDisabled={busy} onClick={() => actions.setQuality("custom")} />}
        {CHOICES.filter(([k]) => k !== "fps" || g.motion).map(([k, label, of]) => (
          <Segments key={k} label={label} of={of.map(([v, name]) => [String(v), name])} value={String(g[k])} off={idle(k) ?? switching} onChange={(v) => set(k, of.find(([n]) => String(n) === v)![0] as Graphics[keyof Graphics])} />
        ))}
        {SWITCHES.map(([k, label, say]) => (
          <Toggle key={k} label={label} description={idle(k) ?? say} value={g[k] as boolean} onChange={(on) => set(k, on)} isDisabled={busy || !!idle(k)} />
        ))}
      </Details>
      <Divider />
      <Details title="Explore 3D" icon={Footprints}>
        <Segments label="Look speed" of={named(LOOK_SPEEDS)} value={s.comfort.look} onChange={(look) => actions.setComfort({ ...s.comfort, look })} />
        <Segments label="Field of view" of={FIELD} value={s.comfort.view} onChange={(view) => actions.setComfort({ ...s.comfort, view })} />
      </Details>
      {!touch && <>
        <Divider />
        <Details title="Drone view" icon={Drone} hint={s.drone ? "On" : undefined}>
          <Button size={size} label={s.drone ? "Land the drone" : "Fly the drone"} icon={<Drone size={16} />} onClick={() => (actions.setDrone(!s.drone), onClose())} />
          <Grid columns={2} columnGap={6} rowGap={2}>
            {DRONE.map(([does, by]) => (
              <HStack key={does} gap={1} vAlign="center">
                <StackItem size="fill"><Text color="secondary">{does}</Text></StackItem>
                {typeof by === "string" ? <Text weight="medium">{by}</Text> : by.map((k) => <Kbd key={k} keys={k} />)}
              </HStack>
            ))}
          </Grid>
        </Details>
      </>}
    </>
  );
}
