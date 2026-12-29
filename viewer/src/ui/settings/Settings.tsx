import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Slider } from "@astryxdesign/core/Slider";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Box, Building2, Download, ExternalLink, Flag, Info, Layers3, ListTree, MapIcon, MapPin, MapPinned, Moon, RotateCcw, Smartphone, Square, Sun, Tags, Wrench } from "lucide-react";
import { memo, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Credit } from "../../map/places/amenities";
import { THEMES } from "../../life/clock";
import { MAP_KINDS } from "../../map/ground/osmGround";
import { Header, size } from "../Header";
import { GraphicsTab } from "./GraphicsTab";
import { LABEL_SIZES } from "./comfort";
import { LABEL_KINDS } from "./labels";
import { OSM, PLANS } from "../../campus/facts/placeSources";
import { CAMPUSES } from "../../campus/sites";
import { GRAPHICS_KINDS, MODEL_KINDS, type ModelKind } from "./models";
import { BARE } from "../../quality";
import { actions, type Layer, type UIState } from "../store";
import { report } from "../../report/live";
import { install } from "../../offline/install";
import { Install } from "../../offline/InstallCard";
import { OfflineDev, OfflineSettings } from "../../offline/OfflineUI";
import { OsmSwitch } from "../../osm/OsmSwitch";
import { ReachKey } from "../../route/reach/ReachPanel";
import { AllSwitch, Details, DiscRow, enabled, KindSwitches, NEEDS_SCENERY, Pick, Toggle } from "./rows";

/** Layer switches with what each shows. */
const LAYERS: [Layer, string][] = [["ground", "Roads, paths, grass and water"]];
/** Seen once a floor is open. */
const FLOOR_LAYERS: [Layer, string][] = [["shells", "Outer walls"], ["walls", "Room walls"]];
type TabName = "map" | "models" | "graphics" | "about" | "dev";
const TABS: [TabName, string][] = [["map", "Map"], ["models", "Models"], ["graphics", "Graphics"], ["about", "About"], ["dev", "Dev"]];
/** Model switches: those Graphics owns are not here (models.ts GRAPHICS_KINDS). */
const models = (keep: (k: ModelKind) => boolean) => Object.fromEntries(Object.entries(MODEL_KINDS).filter(([k]) => !GRAPHICS_KINDS.includes(k as ModelKind) && keep(k as ModelKind))) as Partial<Record<ModelKind, string>>;
const ALL_MODELS = models(() => true), PLAIN_MODELS = models((k) => !BARE.includes(k)), SCENERY_MODELS = models((k) => BARE.includes(k));
const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;
/** Sources whose content the map shows; amenity and place credits come with amenities.json and places.json. */
const MAP_CREDITS: Credit[] = [
  PLANS,
  OSM,
  { what: "Ground heights", source: "NRCan HRDEM, LiDAR Calgary West 2020 (Open Government Licence – Canada)", url: "https://open.canada.ca/data/en/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b" },
  { what: "Building heights", source: "City of Calgary Open Data, 3D Buildings – Citywide (Open Government Licence – City of Calgary)", url: "https://data.calgary.ca/d/cchr-krqg" },
  { what: "Tree species", source: "City of Calgary Open Data, Public Trees (Open Data Terms of Use)", url: "https://data.calgary.ca/d/tfs4-3wwa" },
  { what: "Tree bark", source: "Poly Haven, Charlotte Baglioni and Dimitrios Savva (CC0)", url: "https://polyhaven.com/textures/bark" },
  { what: "Clouds", source: "Poly Haven, Greg Zaal and Jarod Guest (CC0)", url: "https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky" },
  { what: "Track, road paint and street furniture: places", source: "City of Calgary aerial photos, 2025 and Sep 2026; looks after Google Street View by UC Geospatial, 2026", url: "https://maps.calgary.ca/" },
  { what: "When the buses and CTrains on the map run", source: "City of Calgary Open Data, Calgary Transit Scheduling Data (Open Data Terms of Use)", url: "https://data.calgary.ca/d/npk7-z3bj" },
  { what: "Satellite imagery", source: "Esri, Maxar, Earthstar Geographics, and the GIS User Community", url: "https://www.esri.com/en-us/legal/terms/data-attributions" },
  { what: "Stars", source: "Bright Star Catalogue, 5th Revised Ed. (Hoffleit and Warren, 1991)", url: "http://tdc-www.harvard.edu/catalogs/bsc5.html" },
  { what: "Weather: snow on the ground, clouds, wind, and routes in the cold", source: "Weather data by Open-Meteo.com (CC BY 4.0)", url: "https://open-meteo.com/" },
  { what: "Weather warnings and air quality", source: "Environment Canada", url: "https://weather.gc.ca/" },
  { what: "Air quality near campus", source: "City of Calgary Open Data (Open Data Terms of Use)", url: "https://data.calgary.ca/d/g9s5-qhu5" },
  { what: "What words mean, for search", source: "Minish Lab, potion-base-32M, distilled from BAAI bge-base-en-v1.5 (MIT)", url: "https://huggingface.co/minishlab/potion-base-32M" },
  { what: "The most common English words, for search", source: "wordfreq, Robyn Speer (CC BY-SA 4.0)", url: "https://github.com/rspeer/wordfreq" },
];
/** What each thing on the map is from: a tap on a row opens its source. */
const Credits = ({ of }: { of: Credit[] }) => (
  <List density="compact" edge="flush">
    {of.map((c) => <ListItem key={`${c.what} ${c.url}`} href={c.url} target="_blank" rel="noopener noreferrer" label={<Text>{c.what}</Text>}
      description={<Text type="supporting" color="secondary">{c.source}</Text>} endContent={<ExternalLink size={16} aria-hidden />} />)}
  </List>
);

/** Closed, it keeps its last drawing: the dialog draws its content even then, on every store write (each frame of a route preview). */
export const SettingsScreen = memo(Screen, (was, is) => !was.isOpen && !is.isOpen && was.narrow === is.narrow);

function Screen({ s, isOpen, onClose, narrow }: { s: UIState; isOpen: boolean; onClose: () => void; narrow: boolean }) {
  const [tab, setTab] = useState<TabName>("map"), [resetting, setResetting] = useState(false), canInstall = !!useSyncExternalStore(install.subscribe, install.way);
  const layer = ([l, label]: [Layer, string]) => <Toggle key={l} label={label} value={s.layers[l]} onChange={(on) => actions.setLayer(l, on)} />;
  const noScenery = !s.graphics.scenery, modelsOn = (names: object) => enabled(Object.keys(names).map((k) => s.models[k as ModelKind]));
  const tabs: Record<TabName, ReactNode> = {
    map: <>
      <DiscRow icon={Moon} hue="purple">
        <VStack gap={1}>
          <Pick label="Theme" names={THEMES} value={s.theme} onChange={actions.setTheme} />
          {s.theme === "auto" && <Text type="supporting" color="secondary">{s.graphics.sky ? "Dark at night, as the map." : "Light, or dark at night with Sky and seasons on in Graphics."}</Text>}
        </VStack>
      </DiscRow>
      <Divider />
      {canInstall && <>
        <Details title="Use it like an app" icon={Smartphone} hue="blue" open><Install /></Details>
        <Divider />
      </>}
      <Details title="Campus" icon={MapPinned} hue="red" summary={s.campus}>
        <Text type="supporting" color="secondary">The map opens here next time too.</Text>
        {/* onClick, not onChange: picking the campus already checked flies back to it */}
        <RadioList label="Campus" isLabelHidden value={s.campus} onChange={() => {}}>
          {CAMPUSES.map((c) => <RadioListItem key={c} value={c} label={c} onClick={() => (actions.setCampus(c), onClose())} />)}
        </RadioList>
      </Details>
      <Divider />
      <Details title="Labels" icon={Tags} hue="blue" summary={enabled(Object.values(s.labels))}>
        <Pick label="Label size" names={LABEL_SIZES} value={s.comfort.labels} onChange={(labels) => actions.setComfort({ ...s.comfort, labels })} />
        <AllSwitch label="All labels" names={LABEL_KINDS} value={s.labels} set={actions.setLabels} />
        <VStack gap={3} paddingInlineStart={5}><KindSwitches names={LABEL_KINDS} value={s.labels} set={actions.setLabels} /></VStack>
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
      <Divider />
      <VStack paddingBlock={2}>
        <Button size={size} label={resetting ? "Tap again to reset every setting" : "Reset settings"} variant={resetting ? "destructive" : "secondary"} icon={<RotateCcw size={16} />}
          onClick={() => (resetting && actions.resetSettings(), setResetting(!resetting))} />
      </VStack>
    </>,
    models: <>
      <DiscRow icon={Box} hue="blue"><AllSwitch label="All models" description="The 3D things that stand on the map." names={ALL_MODELS} value={s.models} set={actions.setModels} /></DiscRow>
      <Divider />
      <Details title="Buildings and structures" icon={Building2} hue="green" summary={modelsOn(PLAIN_MODELS)} open>
        <KindSwitches names={PLAIN_MODELS} value={s.models} set={actions.setModels} />
      </Details>
      <Divider />
      <Details title="Part of Scenery" icon={Sun} hue="orange" summary={noScenery ? "Scenery is off" : modelsOn(SCENERY_MODELS)} open>
        {noScenery && <Text type="supporting" color="secondary">Turn on Scenery in Graphics to show these.</Text>}
        <KindSwitches names={SCENERY_MODELS} value={s.models} set={actions.setModels} off={noScenery ? NEEDS_SCENERY : undefined}
          why={(k) => (k === "surroundings" && s.graphics.detail !== "high" ? "Needs High model detail (Graphics tab)." : undefined)} />
        <Text type="supporting" color="secondary">Trees, parked cars and traffic are in Graphics.</Text>
      </Details>
    </>,
    graphics: <GraphicsTab s={s} onClose={onClose} />,
    about: <>
      <Details title="Campus Finder" icon={Info} hue="gray" open>
        <Text color="secondary">A student project independent of the University of Calgary. The university does not endorse it.</Text>
        <Link href="/buildings/">Buildings, food, study spots, parking and dates as plain pages</Link>
        <Button size={size} label="Report a problem or idea" icon={<Flag size={16} />} onClick={() => report.open()} />
        <Text type="supporting" color="secondary">A search that nothing here matches is sent to the student who makes this app: only its words and the day, never who or where you are. It is deleted after 90 days.</Text>
      </Details>
      <Divider />
      <Details title="Map data" hint={`OpenStreetMap and ${MAP_CREDITS.length - 1} more sources`} icon={MapIcon} hue="green"><Credits of={MAP_CREDITS} /></Details>
      {s.credits.length > 0 && <>
        <Divider />
        <Details title="Buildings, amenities and places" hint={`${s.credits.length} sources`} icon={MapPin} hue="red"><Credits of={s.credits} /></Details>
      </>}
    </>,
    dev: <Details title="Developer" icon={Wrench} hue="gray" open>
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
      </Details>,
  };
  const body = (
    <>
      <TabList value={tab} onChange={(v) => (setTab(v as TabName), setResetting(false))} layout="fill" size={size} hasDivider role="tablist">
        {TABS.filter(([t]) => t !== "dev" || s.dev).map(([t, label]) => <Tab key={t} value={t} label={label} panelId={`settings-${t}`} />)}
      </TabList>
      <VStack key={tab} gap={1} isScrollable minHeight={0} height={narrow ? "100%" : "min(61dvh, 34rem)"}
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
