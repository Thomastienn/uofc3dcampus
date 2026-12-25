import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Slider } from "@astryxdesign/core/Slider";
import { StackItem } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Box, Download, Flag, Gauge, Layers3, ListTree, MapPinned, SlidersHorizontal, Square, Sun, Tags, type LucideIcon } from "lucide-react";
import { memo, useState, type ReactNode } from "react";
import type { Graphics, Quality } from "../../quality";
import type { Traffic } from "../../life/movers/cars/rush";
import type { Credit } from "../../map/places/amenities";
import { MAP_KINDS } from "../../map/ground/osmGround";
import { Disc, type Hue } from "../card/Disc";
import { Fold } from "../card/Fold";
import { Header, size, touch } from "../Header";
import { LABEL_KINDS } from "./labels";
import { OSM, PLANS } from "../../campus/facts/placeSources";
import { CAMPUSES } from "../../campus/sites";
import { GRAPHICS_KINDS, MODEL_KINDS, type ModelKind } from "./models";
import { BARE } from "../../quality";
import { SEASONS, TIMES, type Clock } from "../../life/clock";
import { actions, type Layer, type UIState } from "../store";
import { report } from "../../report/live";
import { OfflineDev, OfflineSettings } from "../../offline/OfflineUI";
import { dedicated } from "../../ultra/gpu";
import { UltraNotice } from "../../ultra/UltraNotice";
import { OsmSwitch } from "../../osm/OsmSwitch";
import { ReachKey } from "../../route/reach/ReachPanel";

/** Layer switches with what each shows; Textures needs Scenery on (main.ts). */
const LAYERS: [Layer, string][] = [["ground", "Roads, paths, grass and water"], ["textures", "Brick, glass and roofs"]];
/** Seen once a floor is open. */
const FLOOR_LAYERS: [Layer, string][] = [["shells", "Outer walls"], ["walls", "Room walls"]];
type TabName = "map" | "models" | "graphics" | "about" | "dev";
const TABS: [TabName, string][] = [["map", "Map"], ["models", "Models"], ["graphics", "Graphics"], ["about", "About"], ["dev", "Dev"]];
/** Model switches: those Graphics owns are not here (models.ts GRAPHICS_KINDS). */
const MODEL_SWITCHES = Object.fromEntries(Object.entries(MODEL_KINDS).filter(([k]) => !GRAPHICS_KINDS.includes(k as ModelKind))) as Record<ModelKind, string>;
const NEEDS_SCENERY = "Turn on Scenery in Graphics.";
const DRONE_HINT = "W A S D to fly, Space or E up, Q or C down, hold Shift to slow down. Right-drag to look, scroll to jump forward or back. Esc to land.";
const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;
/** Sources whose content the map shows; amenity and place credits come with amenities.json and places.json. */
const MAP_CREDITS: Credit[] = [
  PLANS,
  OSM,
  { what: "Ground heights", source: "NRCan HRDEM, LiDAR Calgary West 2020 (Open Government Licence – Canada)", url: "https://open.canada.ca/data/en/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b" },
  { what: "Building heights", source: "City of Calgary Open Data, 3D Buildings – Citywide (Open Government Licence – City of Calgary)", url: "https://data.calgary.ca/d/cchr-krqg" },
  { what: "Tree species", source: "City of Calgary Open Data, Public Trees (Open Data Terms of Use)", url: "https://data.calgary.ca/d/tfs4-3wwa" },
  { what: "Track, road paint and street furniture: places", source: "City of Calgary aerial photos, 2025 and Sep 2026; looks after Google Street View by UC Geospatial, 2026", url: "https://maps.calgary.ca/" },
  { what: "Satellite imagery", source: "Esri, Maxar, Earthstar Geographics, and the GIS User Community", url: "https://www.esri.com/en-us/legal/terms/data-attributions" },
  { what: "Stars", source: "Bright Star Catalogue, 5th Revised Ed. (Hoffleit and Warren, 1991)", url: "http://tdc-www.harvard.edu/catalogs/bsc5.html" },
  { what: "Weather: snow on the ground, clouds, wind, and routes in the cold", source: "Weather data by Open-Meteo.com (CC BY 4.0)", url: "https://open-meteo.com/" },
];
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
const credit = (c: Credit) => <VStack key={`${c.what} ${c.url}`} gap={0.5}>
  <Text weight="medium">{c.what}</Text>
  <Link href={c.url} isExternalLink>{c.source}</Link>
</VStack>;

/** A short summary lets people check a setting without expanding its controls. */
const Details = ({ summary, open, children, ...fold }: { title: string; icon: LucideIcon; hue: Hue; summary?: string; open?: boolean; children: ReactNode }) => (
  <Fold {...fold} defaultIsOpen={!!open} end={summary && <Text color="secondary" hasTabularNumbers>{summary}</Text>}>
    <VStack gap={3} paddingBlockStart={2} paddingBlockEnd={3}>{children}</VStack>
  </Fold>
);

const enabled = (values: boolean[]) => (values.every(Boolean) ? "All on" : values.some(Boolean) ? `${values.filter(Boolean).length} of ${values.length} on` : "All off");

/** Closed, it keeps its last drawing: the dialog draws its content even then, on every store write (each frame of a route preview). */
export const SettingsScreen = memo(Screen, (was, is) => !was.isOpen && !is.isOpen && was.narrow === is.narrow);

function Screen({ s, isOpen, onClose, narrow }: { s: UIState; isOpen: boolean; onClose: () => void; narrow: boolean }) {
  const [tab, setTab] = useState<TabName>("map");
  const layer = ([l, label]: [Layer, string]) => {
    const off = l === "textures" && !s.graphics.scenery;
    return <Switch key={l} label={label} description={off ? NEEDS_SCENERY : undefined} value={s.layers[l]} isDisabled={off}
      onChange={(on) => actions.setLayer(l, on)} labelPosition="start" labelSpacing="spread" width="100%" />;
  };
  const tabs: Record<TabName, ReactNode> = {
    map: <>
      <Details title="Campus" icon={MapPinned} hue="red" summary={s.campus}>
        <Text type="supporting" color="secondary">The map opens here next time too.</Text>
        {/* onClick, not onChange: picking the campus already checked flies back to it */}
        <RadioList label="Campus" isLabelHidden value={s.campus} onChange={() => {}}>
          {CAMPUSES.map((c) => <RadioListItem key={c} value={c} label={c} onClick={() => (actions.setCampus(c), onClose())} />)}
        </RadioList>
      </Details>
      <Divider />
      <Details title="Labels" icon={Tags} hue="blue" summary={enabled(Object.values(s.labels))}>
        <Switches label="All labels" names={LABEL_KINDS} value={s.labels} set={actions.setLabels} />
      </Details>
      <Divider />
      <Details title="On the map" icon={Layers3} hue="green" summary={enabled([s.layers.osm, ...[...LAYERS, ...FLOOR_LAYERS].map(([k]) => s.layers[k])])} open>
        {LAYERS.map(layer)}
        <OsmSwitch on={s.layers.osm} />
        <Text type="label" color="secondary">Once you open a floor</Text>
        {FLOOR_LAYERS.map(layer)}
        <Slider label="Space between floors" min={1} max={4} step={0.1} value={s.explode} onChange={(v: number) => actions.setExplode(v)}
          formatValue={(v) => `${v.toFixed(1)}×`} width="100%" />
      </Details>
      <Divider />
      <Details title="Offline maps" icon={Download} hue="teal" summary={s.offline.version ? `${s.offline.buildings} saved` : undefined}>
        <OfflineSettings o={s.offline} />
      </Details>
      <Divider />
      <Details title="Map key" icon={ListTree} hue="purple">
        {Object.values(MAP_KINDS).map((k) => (
          <HStack key={k.label} gap={2} vAlign="center">
            <Square size={14} fill={hex(k.color)} color={hex(k.color)} aria-hidden />
            <Text>{k.label}</Text>
          </HStack>
        ))}
        <Text weight="semibold">Reach map: minutes of walking</Text>
        <ReachKey />
      </Details>
    </>,
    models: <Section title="3D models" icon={Box}>
      <Text type="supporting" color="secondary">{`What stands on the map. Trees, parked cars and traffic are in Graphics.${s.graphics.scenery ? "" : " The grey ones need Scenery, which is there too."}`}</Text>
      <Switches label="All models" names={MODEL_SWITCHES} value={s.models} set={actions.setModels} why={(k) =>
        !s.graphics.scenery && BARE.includes(k) ? NEEDS_SCENERY : k === "surroundings" && s.graphics.detail !== "high" ? "Needs High model detail (Graphics tab)." : undefined} />
    </Section>,
    graphics: <GraphicsSettings s={s} onClose={onClose} />,
    about: <>
      <Section title="Campus Finder">
        <Text color="secondary">A student project independent of the University of Calgary. The university does not endorse it.</Text>
        <Link href="/buildings/">Buildings, food, study spots, parking and dates as plain pages</Link>
        <Button size={size} label="Report a problem or idea" icon={<Flag size={16} />} onClick={() => report.open()} />
      </Section>
      <Divider />
      <Section title="Map data">{MAP_CREDITS.map(credit)}</Section>
      {s.credits.length > 0 && <Section title="Buildings, amenities and places">{s.credits.map(credit)}</Section>}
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
      <TabList value={tab} onChange={(v) => setTab(v as TabName)} layout="fill" size={size} hasDivider role="tablist">
        {TABS.filter(([t]) => t !== "dev" || s.dev).map(([t, label]) => <Tab key={t} value={t} label={label} panelId={`settings-${t}`} />)}
      </TabList>
      <VStack key={tab} gap={tab === "map" ? 1 : 4} isScrollable minHeight={0} height={narrow ? "100%" : "min(61dvh, 34rem)"}
        id={`settings-${tab}`} role="tabpanel" aria-label={TABS.find(([t]) => t === tab)![1]}>
        {tabs[tab]}
      </VStack>
    </>
  );
  return narrow ? (
    <BottomSheet isOpen={isOpen} onOpenChange={(o) => !o && onClose()} label="Settings" height="tall" padding={4}>
      <VStack gap={4} height="100%"><Header title="Settings" onClose={onClose} />{body}</VStack>
    </BottomSheet>
  ) : (
    <Dialog isOpen={isOpen} onOpenChange={(o) => !o && onClose()} width="30rem" maxHeight="90dvh" padding={0}>
      <VStack padding={5} gap={4} minHeight={0}>
        <DialogHeader title="Settings" onOpenChange={(o) => !o && onClose()} hasDivider={false} />
        {body}
      </VStack>
    </Dialog>
  );
}

/** The Graphics preset, what it does, and the settings it sets: changing one makes it Custom. */
function GraphicsSettings({ s, onClose }: { s: UIState; onClose: () => void }) {
  const g = s.graphics, busy = s.switching !== null;
  const [asking, setAsking] = useState(false);
  const set = (k: keyof Graphics, v: Graphics[keyof Graphics]) => actions.setGraphics({ ...g, [k]: v });
  /** Why k does nothing now, if so. */
  const idle = (k: keyof Graphics) => (g.ultra && (k === "satellite" || k === "lighting") ? "Part of Ultra" : !g.scenery && (k === "trees" || k === "cars") ? "Needs Scenery on" : undefined);
  return (
    <>
      <VStack gap={1}>
        <Selector label="Graphics quality" startIcon={<Gauge size={18} />} width="100%" size={size}
          options={PRESET_NAMES.filter(([v]) => v !== "ultra" || s.ultra || g.ultra).map(([value, label]) => ({ value, label }))} value={s.quality}
          onChange={(v) => (v === "ultra" && !g.ultra ? setAsking(true) : actions.setQuality(v as Quality))} isDisabled={busy} disabledMessage="Switching graphics…" />
        <Text type="supporting" color="secondary">{PRESET_HINT[s.quality]}</Text>
        <UltraNotice isOpen={asking} strongGpu={dedicated(s.gpu)} onClose={() => setAsking(false)} onUse={() => (setAsking(false), actions.setQuality("ultra"))} />
      </VStack>
      <Divider />
      <VStack gap={3}>
        <Switch label="Scenery" labelIcon={<Sun size={18} />} labelPosition="start" labelSpacing="spread" width="100%"
          description="Sky, seasons, textures, trees, cars and animals." value={g.scenery} onChange={(v) => set("scenery", v)} isDisabled={busy} />
        <HStack gap={3}>
          {([["time", "Time of day", TIMES], ["season", "Season", SEASONS]] as const).map(([k, label, names]) => (
            <StackItem key={k} size="fill">
              <Selector label={label} size={size} width="100%" value={s.clock[k]} isDisabled={!g.scenery} disabledMessage={NEEDS_SCENERY}
                onChange={(v) => actions.setClock({ ...s.clock, [k]: v } as Clock)}
                options={Object.entries(names).map(([value, label]) => ({ value, label }))} />
            </StackItem>
          ))}
        </HStack>
        <Text type="supporting" color="secondary">{!g.scenery ? "Turn on Scenery to change time and season."
          : "Auto follows Calgary’s clock, season and live weather."}</Text>
        <VStack gap={1}>
          <Selector label="Traffic" size={size} width="100%" value={s.traffic} onChange={(v) => actions.setTraffic(v as Traffic)}
            options={Object.entries(TRAFFIC).map(([value, label]) => ({ value, label }))} />
          <Text type="supporting" color="secondary">{!g.scenery ? "Turn on Scenery to show traffic."
            : g.motion ? "Auto follows the time of day." : "Turn on Moving scenery in Advanced graphics to animate traffic."}</Text>
        </VStack>
      </VStack>
      <Divider />
      <Details title="Advanced graphics" icon={SlidersHorizontal} hue="gray" open={s.quality === "custom"}>
        {CHOICES.map(([k, label, names]) => (
          <VStack key={k} gap={1}>
            <Text weight="medium">{label}</Text>
            <SegmentedControl size={size} label={label} layout="fill" className="seg-fit" value={String(g[k])} isDisabled={busy || !!idle(k)} disabledMessage={idle(k) ?? "Switching graphics…"}
              onChange={(v) => set(k, names.find(([n]) => String(n) === v)![0] as Graphics[keyof Graphics])}>
              {names.map(([v, l]) => <SegmentedControlItem key={l} value={String(v)} label={l} />)}
            </SegmentedControl>
          </VStack>
        ))}
        {SWITCHES.map(([k, label, say]) => (
          <Switch key={k} label={label} description={idle(k) ?? say} value={g[k] as boolean} onChange={(on) => set(k, on)} isDisabled={busy || !!idle(k)}
            labelPosition="start" labelSpacing="spread" width="100%" />
        ))}
      </Details>
      {!touch && <Switch label="Drone view" description={DRONE_HINT} value={s.drone} onChange={(on) => (actions.setDrone(on), on && onClose())} labelPosition="start" labelSpacing="spread" width="100%" />}
    </>
  );
}

/** A main switch for a group of category switches, on while any is, and the categories under it; why(k): a reason k does nothing now,
 *  greyed out, shown under it unless it is Scenery, which many wait for and the group's own text says. Kinds not in names keep their value. */
function Switches<K extends string>({ label, names, value, set, why }: { label: string; names: Partial<Record<K, string>>; value: Record<K, boolean>; set: (v: Record<K, boolean>) => void; why?: (k: K) => string | undefined }) {
  const kinds = Object.keys(names) as K[];
  return (
    <>
      <Switch label={label} value={kinds.some((k) => value[k])} onChange={(on) => set({ ...value, ...Object.fromEntries(kinds.map((k) => [k, on])) })}
        labelPosition="start" labelSpacing="spread" width="100%" />
      <VStack gap={3} paddingInlineStart={5}>
        {kinds.map((k) => {
          const reason = why?.(k);
          return <Switch key={k} label={names[k]!} description={reason === NEEDS_SCENERY ? undefined : reason} disabledMessage={reason} isDisabled={!!reason} value={value[k]}
            onChange={(on) => set({ ...value, [k]: on })} labelPosition="start" labelSpacing="spread" width="100%" />;
        })}
      </VStack>
    </>
  );
}

const Section = ({ title, icon, children }: { title: string; icon?: LucideIcon; children: ReactNode }) => (
  <VStack gap={3}>
    <HStack gap={2} vAlign="center">
      {icon && <Disc icon={icon} hue="blue" />}
      <Heading level={3}>{title}</Heading>
    </HStack>
    {children}
  </VStack>
);
