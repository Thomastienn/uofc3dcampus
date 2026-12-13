import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Slider } from "@astryxdesign/core/Slider";
import { Switch } from "@astryxdesign/core/Switch";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Square } from "lucide-react";
import { Fragment, useState, type ReactNode } from "react";
import type { Graphics, Quality } from "../quality";
import type { Traffic } from "../life/movers/cars/rush";
import type { Credit } from "../map/places/amenities";
import { MAP_KINDS } from "../map/ground/osmGround";
import { Header, touch } from "./Header";
import { LABEL_KINDS } from "./labels";
import { OSM, PLANS } from "../campus/facts/placeSources";
import { CAMPUSES } from "../campus/sites";
import { GRAPHICS_KINDS, MODEL_KINDS, type ModelKind } from "./models";
import { BARE } from "../quality";
import { SEASONS, TIMES, type Clock } from "../life/clock";
import { actions, type Layer, type UIState } from "./store";
import { OfflineDev, OfflineSettings } from "../offline/OfflineUI";
import { dedicated } from "../ultra/gpu";
import { UltraNotice } from "../ultra/UltraNotice";

/** Layer switches with what each shows; Textures needs Scenery on (main.ts). */
const LAYERS: [Layer, string, string][] = [
  ["ground", "Ground", "Roads, paths, grass and water."],
  ["textures", "Building textures", "Brick, glass and roofs on the 3D buildings."],
  ["shells", "Outer walls", "The outside walls of an open floor."],
  ["walls", "Room walls", "The walls between rooms on an open floor."],
];
type TabName = "map" | "models" | "graphics" | "about" | "dev";
const TABS: [TabName, string][] = [["map", "Map"], ["models", "Models"], ["graphics", "Graphics"], ["about", "About"], ["dev", "Dev"]];
/** Model switches: those Graphics owns are not here (models.ts GRAPHICS_KINDS). */
const MODEL_SWITCHES = Object.fromEntries(Object.entries(MODEL_KINDS).filter(([k]) => !GRAPHICS_KINDS.includes(k as ModelKind))) as Record<ModelKind, string>;
const NEEDS_SCENERY = "Needs Scenery on (Graphics tab).";
const DRONE_HINT = "W A S D to fly, Space or E up, Q or C down, hold Shift to slow down. Right-drag to look, scroll to jump forward or back. Esc to land.";
const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;
/** Sources whose content the map shows; amenity and place credits come with amenities.json and places.json. */
const MAP_CREDITS: Credit[] = [
  PLANS,
  OSM,
  { what: "Ground heights", source: "NRCan HRDEM, LiDAR Calgary West 2020 (Open Government Licence – Canada)", url: "https://open.canada.ca/data/en/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b" },
  { what: "Building heights", source: "City of Calgary Open Data, 3D Buildings – Citywide (Open Government Licence – City of Calgary)", url: "https://data.calgary.ca/d/cchr-krqg" },
  { what: "Tree species", source: "City of Calgary Open Data, Public Trees (Open Data Terms of Use)", url: "https://data.calgary.ca/d/tfs4-3wwa" },
  { what: "Satellite imagery", source: "Esri, Maxar, Earthstar Geographics, and the GIS User Community", url: "https://www.esri.com/en-us/legal/terms/data-attributions" },
  { what: "Weather: snow on the ground, clouds, wind, and routes in the cold", source: "Weather data by Open-Meteo.com (CC BY 4.0)", url: "https://open-meteo.com/" },
];
/** What each Graphics preset does, under the preset control. */
const PRESET_HINT: Record<Quality, string> = {
  auto: "Starts at what suits this device and lowers it while the map moves slowly.",
  high: "Everything at full quality.",
  ultra: "High with photo ground, every real tree and bounced light, on the main campus. Needs a strong graphics card and a 2 GB download.",
  medium: "Lighter models, fewer trees and cars, simpler lighting.",
  low: "Holds the scene still and draws fewer trees and cars, to save battery.",
  verylow: "The map alone: no textures, trees, cars or sky effects.",
  custom: "Your own mix of the settings below.",
};
const PRESET_NAMES: [Quality, string][] = [["auto", "Auto"], ["verylow", "Very low"], ["low", "Low"], ["medium", "Medium"], ["high", "High"], ["ultra", "Ultra"], ["custom", "Custom"]];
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
  ["motion", "Moving scenery", "Wind, water and traffic. Off holds the scene still."],
  ["scenery", "Scenery", "Sky, seasons, textures, trees, cars and animals. Off shows the map alone."],
  ["smooth", "Smooth edges", "Changes after a reload."],
];
const TRAFFIC: Record<Traffic, string> = { auto: "Auto", off: "Off", light: "Light", normal: "Normal", heavy: "Heavy" };
const credit = (c: Credit) => <Text key={`${c.what} ${c.url}`}>{`${c.what}: `}<Link href={c.url} isExternalLink>{c.source}</Link></Text>;

export function SettingsScreen({ s, isOpen, onClose, narrow }: { s: UIState; isOpen: boolean; onClose: () => void; narrow: boolean }) {
  const [tab, setTab] = useState<TabName>("map");
  const tabs: Record<TabName, ReactNode> = {
    map: <>
      <Section title="Campus">
        {/* onClick, not onChange: picking the campus already checked flies back to it */}
        <RadioList label="Campus" isLabelHidden value={s.campus} onChange={() => {}}>
          {CAMPUSES.map((c) => <RadioListItem key={c} value={c} label={c} onClick={() => (actions.setCampus(c), onClose())} />)}
        </RadioList>
        <Text type="supporting" color="secondary">The map starts on the campus you last picked or opened a building on.</Text>
      </Section>
      <Section title="Labels">
        <Switches label="All labels" names={LABEL_KINDS} value={s.labels} set={actions.setLabels} />
      </Section>
      <Section title="Layers">
        {LAYERS.map(([l, label, say]) => {
          const off = l === "textures" && !s.graphics.scenery;
          return <Switch key={l} label={label} description={off ? NEEDS_SCENERY : say} value={s.layers[l]} isDisabled={off}
            onChange={(on) => actions.setLayer(l, on)} labelPosition="start" labelSpacing="spread" width="100%" />;
        })}
        <Slider label="Floor spacing" min={1} max={4} step={0.1} value={s.explode} onChange={(v: number) => actions.setExplode(v)}
          formatValue={(v) => `${v.toFixed(1)}×`} width="100%" />
        <Text type="supporting" color="secondary">How far apart the floors of an open building stand.</Text>
      </Section>
      <Section title="Offline">
        <OfflineSettings o={s.offline} />
      </Section>
      <Section title="Map key">
        {Object.values(MAP_KINDS).map((k) => (
          <HStack key={k.label} gap={2} vAlign="center">
            <Square size={14} fill={hex(k.color)} color={hex(k.color)} aria-hidden />
            <Text>{k.label}</Text>
          </HStack>
        ))}
      </Section>
    </>,
    models: <Section title="Models">
      <Text type="supporting" color="secondary">The 3D things on the map. Hide some to make it lighter on a slow device. Trees, parked cars and traffic are under Graphics.</Text>
      <Switches label="All models" names={MODEL_SWITCHES} value={s.models} set={actions.setModels} why={(k) =>
        !s.graphics.scenery && BARE.includes(k) ? NEEDS_SCENERY : k === "surroundings" && s.graphics.detail !== "high" ? "Needs High model detail (Graphics tab)." : undefined} />
    </Section>,
    graphics: <>
      <GraphicsSettings s={s} />
      <Section title="Scene">
        {([["time", "Time of day", TIMES], ["season", "Season", SEASONS]] as const).map(([k, label, names]) => <Fragment key={k}>
          <Text>{label}</Text>
          <SegmentedControl label={label} layout="fill" className="seg-fit" value={s.clock[k]} isDisabled={!s.graphics.scenery} disabledMessage={NEEDS_SCENERY} onChange={(v) => actions.setClock({ ...s.clock, [k]: v } as Clock)}>
            {Object.entries(names).map(([v, l]) => <SegmentedControlItem key={v} value={v} label={l} />)}
          </SegmentedControl>
        </Fragment>)}
        <Text type="supporting" color="secondary">Needs Scenery on. Auto follows Calgary's clock and calendar, with today's real snow and clouds when online. Each season shows its best day: Bermuda Shorts Day, mid-July, early October's gold, January's deep snow.</Text>
        <Text>Traffic</Text>
        <SegmentedControl label="Traffic" layout="fill" className="seg-fit" value={s.traffic} onChange={(v) => actions.setTraffic(v as Traffic)}>
          {Object.entries(TRAFFIC).map(([v, l]) => <SegmentedControlItem key={v} value={v} label={l} />)}
        </SegmentedControl>
        <Text type="supporting" color="secondary">Cars and buses on the roads. Auto follows the scene's clock: busy at rush hour, quiet at night. They hold still while Moving scenery is off.</Text>
      </Section>
      {!touch && (
        <Section title="Drone view">
          <Switch label="Fly with the keyboard" value={s.drone} onChange={(on) => (actions.setDrone(on), on && onClose())} labelPosition="start" labelSpacing="spread" width="100%" />
          <Text type="supporting" color="secondary">{DRONE_HINT}</Text>
        </Section>
      )}
    </>,
    about: <>
      <Section title="About">
        <Text type="supporting" color="secondary">Student-made project. Not official, not affiliated with or endorsed by the University of Calgary.</Text>
      </Section>
      <Section title="Data credits">
        <Text type="supporting" color="secondary">Map data</Text>
        {MAP_CREDITS.map(credit)}
        {s.credits.length > 0 && <Text type="supporting" color="secondary">Buildings, amenities and places</Text>}
        {s.credits.map(credit)}
      </Section>
    </>,
    dev: <Section title="Developer">
        <Text type="supporting" color="secondary">Tools (graph, clock, fly-to) are in the Dev tools card over the map.</Text>
        {s.navKey.map((k) => (
          <HStack key={k.label} gap={2} vAlign="center">
            <Square size={14} fill={k.color} color={k.color} aria-hidden />
            <Text>{k.label}</Text>
          </HStack>
        ))}
        {s.navCount && <Text type="supporting" color="secondary" hasTabularNumbers>{s.navCount}</Text>}
        {s.gfx && <Text type="supporting" color="secondary" hasTabularNumbers>{`Graphics: ${s.gfx}`}</Text>}
        {s.gpu && <Text type="supporting" color="secondary">{`GPU: ${s.gpu}`}</Text>}
        <OfflineDev o={s.offline} />
      </Section>,
  };
  const body = (
    <>
      <TabList value={tab} onChange={(v) => setTab(v as TabName)} layout="fill" hasDivider role="tablist">
        {TABS.filter(([t]) => t !== "dev" || s.dev).map(([t, label]) => <Tab key={t} value={t} label={label} panelId={`settings-${t}`} />)}
      </TabList>
      <VStack gap={5} isScrollable minHeight={0} id={`settings-${tab}`} role="tabpanel" aria-label={TABS.find(([t]) => t === tab)![1]}>
        {tabs[tab]}
      </VStack>
    </>
  );
  return narrow ? (
    <BottomSheet isOpen={isOpen} onOpenChange={(o) => !o && onClose()} label="Settings" height="tall" padding={4}>
      <VStack gap={4}><Header title="Settings" onClose={onClose} />{body}</VStack>
    </BottomSheet>
  ) : (
    <Dialog isOpen={isOpen} onOpenChange={(o) => !o && onClose()} width={420} padding={5}>
      <VStack gap={4} minHeight={0}>
        <DialogHeader title="Settings" onOpenChange={(o) => !o && onClose()} hasDivider={false} />
        {body}
      </VStack>
    </Dialog>
  );
}

/** The Graphics preset, what it does, and the settings it sets: changing one makes it Custom. */
function GraphicsSettings({ s }: { s: UIState }) {
  const g = s.graphics, busy = s.switching !== null;
  const [asking, setAsking] = useState(false);
  const set = (k: keyof Graphics, v: Graphics[keyof Graphics]) => actions.setGraphics({ ...g, [k]: v });
  /** Why k does nothing now, if so. */
  const idle = (k: keyof Graphics) => (g.ultra && (k === "satellite" || k === "lighting") ? "Part of Ultra" : !g.scenery && (k === "trees" || k === "cars") ? "Needs Scenery on" : undefined);
  return (
    <Section title="Graphics">
      <VStack gap={1}>
        <SegmentedControl label="Graphics preset" layout="fill" className="seg-fit" value={s.quality} onChange={(v) => (v === "ultra" && !g.ultra && !dedicated(s.gpu) ? setAsking(true) : actions.setQuality(v as Quality))}
          isDisabled={busy} disabledMessage="Switching graphics…">
          {PRESET_NAMES.filter(([v]) => v !== "ultra" || s.ultra || g.ultra).map(([v, l]) => <SegmentedControlItem key={v} value={v} label={l} />)}
        </SegmentedControl>
        <Text type="supporting" color="secondary">{PRESET_HINT[s.quality]}</Text>
        <UltraNotice isOpen={asking} onClose={() => setAsking(false)} onUse={() => (setAsking(false), actions.setQuality("ultra"))} />
      </VStack>
      {CHOICES.map(([k, label, names]) => (
        <VStack key={k} gap={1}>
          <Text>{label}</Text>
          <SegmentedControl label={label} layout="fill" value={String(g[k])} isDisabled={busy || !!idle(k)} disabledMessage={idle(k) ?? "Switching graphics…"}
            onChange={(v) => set(k, names.find(([n]) => String(n) === v)![0] as Graphics[keyof Graphics])}>
            {names.map(([v, l]) => <SegmentedControlItem key={l} value={String(v)} label={l} />)}
          </SegmentedControl>
        </VStack>
      ))}
      {SWITCHES.map(([k, label, say]) => (
        <Switch key={k} label={label} description={idle(k) ?? say} value={g[k] as boolean} onChange={(on) => set(k, on)} isDisabled={busy || !!idle(k)}
          labelPosition="start" labelSpacing="spread" width="100%" />
      ))}
    </Section>
  );
}

/** A main switch for a group of category switches, on while any is, and the categories under it; why(k): a reason k does nothing now,
 *  shown under it, greyed out. Kinds not in names keep their value. */
function Switches<K extends string>({ label, names, value, set, why }: { label: string; names: Partial<Record<K, string>>; value: Record<K, boolean>; set: (v: Record<K, boolean>) => void; why?: (k: K) => string | undefined }) {
  const kinds = Object.keys(names) as K[];
  return (
    <>
      <Switch label={label} value={kinds.some((k) => value[k])} onChange={(on) => set({ ...value, ...Object.fromEntries(kinds.map((k) => [k, on])) })}
        labelPosition="start" labelSpacing="spread" width="100%" />
      <VStack gap={2} paddingInlineStart={5}>
        {kinds.map((k) => (
          <Switch key={k} label={names[k]!} description={why?.(k)} isDisabled={!!why?.(k)} size="sm" value={value[k]} onChange={(on) => set({ ...value, [k]: on })}
            labelPosition="start" labelSpacing="spread" width="100%" />
        ))}
      </VStack>
    </>
  );
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <VStack gap={2}>
    <Heading level={3}>{title}</Heading>
    <Divider />
    {children}
  </VStack>
);
