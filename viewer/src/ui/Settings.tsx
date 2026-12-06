import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { DateTimeInput, type ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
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
import { useState, type ReactNode } from "react";
import type { Quality } from "../quality";
import type { Credit } from "../map/places/amenities";
import { MAP_KINDS } from "../map/ground/osmGround";
import { Header, touch } from "./Header";
import { LABEL_KINDS } from "./labels";
import { CAMPUSES } from "../campus/sites";
import { MODEL_KINDS } from "./models";
import { CLOCK_KINDS, isoLocal, sceneDate, withClock } from "../life/clock";
import { actions, type Layer, type UIState } from "./store";
import { OfflineDev, OfflineSettings } from "../offline/OfflineUI";

const LAYERS: [Layer, string][] = [
  ["ground", "Ground"], ["walls", "Walls"], ["shells", "Shells"], ["textures", "Textures"],
];
type TabName = "map" | "models" | "view" | "about" | "dev";
const TABS: [TabName, string][] = [["map", "Map"], ["models", "Models"], ["view", "View"], ["about", "About"], ["dev", "Dev"]];
const DRONE_HINT = "W A S D to fly, Space or E up, Q or C down, hold Shift to slow down. Right-drag to look, scroll to jump forward or back. Esc to land.";
const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;
/** Sources whose content the map shows; amenity and place credits come with amenities.json and places.json. */
const MAP_CREDITS: Credit[] = [
  { what: "Floor plans", source: "University of Calgary", url: "https://ucalgary-gs.maps.arcgis.com" },
  { what: "Buildings, roads, paths, bus stops and parking", source: "© OpenStreetMap contributors (ODbL)", url: "https://www.openstreetmap.org/copyright" },
  { what: "Ground heights", source: "NRCan HRDEM, LiDAR Calgary West 2020 (Open Government Licence – Canada)", url: "https://open.canada.ca/data/en/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b" },
  { what: "Building heights", source: "City of Calgary Open Data, 3D Buildings – Citywide (Open Government Licence – City of Calgary)", url: "https://data.calgary.ca/d/cchr-krqg" },
];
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
      <Section title="Layers">
        {LAYERS.map(([l, label]) => <Switch key={l} label={label} value={s.layers[l]} onChange={(on) => actions.setLayer(l, on)} labelPosition="start" labelSpacing="spread" width="100%" />)}
        <Switches label="Labels" names={LABEL_KINDS} value={s.labels} set={actions.setLabels} />
        <Slider label="Floor spacing" min={1} max={4} step={0.1} value={s.explode} onChange={(v: number) => actions.setExplode(v)}
          formatValue={(v) => `${v.toFixed(1)}×`} width="100%" />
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
      <Switches label="All models" names={MODEL_KINDS} value={s.models} set={actions.setModels} />
      <Text type="supporting" color="secondary">Hide models to make the map lighter to draw on a slow device.</Text>
    </Section>,
    view: <>
      <Section title="Graphics">
        <SegmentedControl label="Graphics quality" layout="fill" className="seg-fit" value={s.quality} onChange={(v) => actions.setQuality(v as Quality)}
          isDisabled={s.switching !== null} disabledMessage="Switching graphics…">
          <SegmentedControlItem value="verylow" label="Very low" />
          <SegmentedControlItem value="low" label="Low" />
          <SegmentedControlItem value="medium" label="Medium" />
          <SegmentedControlItem value="high" label="High" />
          <SegmentedControlItem value="auto" label="Auto" />
        </SegmentedControl>
        <Text type="supporting" color="secondary">Auto lowers the quality when the map moves slowly. Low holds the scene still to save battery. Very low shows only the map: no textures, trees, cars or sky effects. Smoother edges change after a reload.</Text>
        <Switch label="Moving scenery" value={s.motion} onChange={actions.setMotion} labelPosition="start" labelSpacing="spread" width="100%" />
        {(Object.entries(CLOCK_KINDS) as [keyof typeof CLOCK_KINDS, string][]).map(([k, label]) => (
          <Switch key={k} label={label} value={s.clock[k]} onChange={(on) => actions.setClock({ ...s.clock, [k]: on })} labelPosition="start" labelSpacing="spread" width="100%" />
        ))}
        <Text type="supporting" color="secondary">Above Very low, the map follows Calgary's time of day and season. Off: always early afternoon, always summer.</Text>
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
        {s.credits.length > 0 && <Text type="supporting" color="secondary">Amenities and places</Text>}
        {s.credits.map(credit)}
      </Section>
    </>,
    dev: <Section title="Developer">
        <Switch label="Navigation graph" value={s.layers.graph} onChange={(on) => actions.setLayer("graph", on)} labelPosition="start" labelSpacing="spread" width="100%" />
        {s.navKey.map((k) => (
          <HStack key={k.label} gap={2} vAlign="center">
            <Square size={14} fill={k.color} color={k.color} aria-hidden />
            <Text>{k.label}</Text>
          </HStack>
        ))}
        {s.navCount && <Text type="supporting" color="secondary" hasTabularNumbers>{s.navCount}</Text>}
        {s.gfx && <Text type="supporting" color="secondary" hasTabularNumbers>{`Graphics: ${s.gfx}`}</Text>}
        {s.gpu && <Text type="supporting" color="secondary">{`GPU: ${s.gpu}`}</Text>}
        <Button label="Go to next bus (B)" onClick={() => (actions.nextBus(), onClose())} />
        <Button label="Go to next animal (N)" onClick={() => (actions.nextAnimal(), onClose())} />
        <Button label="Go to sidewalk plow (P)" onClick={() => (actions.goToPlow(), onClose())} />
        <DevClock />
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

/** A main switch for a group of category switches, on while any is, and the categories under it. */
function Switches<K extends string>({ label, names, value, set }: { label: string; names: Record<K, string>; value: Record<K, boolean>; set: (v: Record<K, boolean>) => void }) {
  const kinds = Object.keys(names) as K[];
  return (
    <>
      <Switch label={label} value={kinds.some((k) => value[k])} onChange={(on) => set(Object.fromEntries(kinds.map((k) => [k, on])) as Record<K, boolean>)}
        labelPosition="start" labelSpacing="spread" width="100%" />
      <VStack gap={2} paddingInlineStart={5}>
        {kinds.map((k) => (
          <Switch key={k} label={names[k]} size="sm" value={value[k]} onChange={(on) => set({ ...value, [k]: on })} labelPosition="start" labelSpacing="spread" width="100%" />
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

/** ?dev: pin the scene's date and time (the ?date= and ?time= URL params), then reload so snow and trees pick it up. */
function DevClock() {
  const [at, setAt] = useState<ISODateTimeString | undefined>(() => isoLocal(sceneDate(location.search)) as ISODateTimeString);
  const go = (iso?: ISODateTimeString) => {
    if (iso) actions.setClock({ time: true, seasons: true }); // a pinned moment shows nothing while either switch holds it
    location.search = withClock(location.search, iso);
  };
  return <>
    <DateTimeInput label="Scene date and time" description="Apply reloads the map at this moment and turns Time of day and Seasons on. Needs quality above Very low." value={at} onChange={setAt} hourFormat="24h" width="100%" />
    <HStack gap={2}>
      <Button label="Apply" onClick={() => go(at)} isDisabled={!at} />
      <Button label="Back to now" onClick={() => go()} />
    </HStack>
  </>;
}
