// The Map tab: the theme, the labels, what else the map draws, the campus, the app on this device and the map's colours.
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Slider } from "@astryxdesign/core/Slider";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Layers3, ListTree, MapPinned, MonitorSmartphone, RotateCcw, Smartphone, Square, SunMoon, Tags, type LucideIcon } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import dark from "../../../../levels/dark.avif";
import light from "../../../../levels/verylow.avif";
import { CAMPUSES } from "../../../campus/sites";
import { THEMES, type Theme } from "../../../life/clock";
import { MAP_KINDS } from "../../../map/ground/osmGround";
import { install } from "../../../offline/install";
import { Install } from "../../../offline/InstallCard";
import { OfflineSettings } from "../../../offline/OfflineUI";
import { OsmSwitch } from "../../../osm/OsmSwitch";
import { ReachKey } from "../../../route/reach/ReachPanel";
import { size } from "../../Header";
import { actions, type Layer, type UIState } from "../../store";
import { LABEL_SCALE, LABEL_SIZES, type Comfort } from "../comfort";
import { Pills } from "../controls/Pills";
import { Details, enabled, named, Needs, Segments, Toggle } from "../controls/rows";
import { Tiles } from "../controls/Tiles";
import { LABEL_KINDS } from "../labels";
import { FloorStack } from "./FloorStack";
import { LABEL_MARKS } from "./marks";

const day = <img src={light} alt="" />, night = <img src={dark} alt="" />;
const both = (Icon: LucideIcon) => <>{day}{night}<span className="ui-tile-badge"><Icon size={18} /></span></>;
const THEME_PICTURES: Record<Theme, React.ReactNode> = { auto: both(SunMoon), device: both(MonitorSmartphone), light: day, dark: night };
const letters = (k: Comfort["labels"]) => <b style={{ fontSize: `${LABEL_SCALE[k]}rem` }}>Aa</b>;
const LETTERS = { small: letters("small"), normal: letters("normal"), large: letters("large") };
const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;

export function MapTab({ s, onClose }: { s: UIState; onClose: () => void }) {
  const [resetting, setResetting] = useState(false), canInstall = !!useSyncExternalStore(install.subscribe, install.way);
  const layer = (l: Layer, label: string) => <Toggle label={label} value={s.layers[l]} onChange={(on) => actions.setLayer(l, on)} />;
  const { ground, osm, shells, walls } = s.layers;
  return (
    <>
      <VStack gap={2} paddingBlockStart={2} paddingBlockEnd={3}>
        <Tiles label="Theme" of={(Object.keys(THEMES) as Theme[]).map((value) => ({ value, label: THEMES[value], picture: THEME_PICTURES[value] }))} value={s.theme} onChange={actions.setTheme} />
        {s.theme === "auto" && !s.graphics.sky && <Needs say="Dark at night with Sky and seasons." off={s.switching !== null} onClick={() => actions.setGraphics({ ...s.graphics, sky: true })} />}
      </VStack>
      <Divider />
      <Details title="Labels" icon={Tags} hint={enabled(Object.values(s.labels))}>
        <Segments label="Size" of={named(LABEL_SIZES, LETTERS)} value={s.comfort.labels} onChange={(labels) => actions.setComfort({ ...s.comfort, labels })} />
        <Pills label="Labels on the map" names={LABEL_KINDS} marks={LABEL_MARKS} value={s.labels} set={actions.setLabels} />
      </Details>
      <Divider />
      <Details title="On the map" icon={Layers3} hint={enabled([ground, osm, shells, walls])}>
        {layer("ground", "Roads, paths, grass and water")}
        <OsmSwitch on={osm} />
        <HStack gap={4} vAlign="end">
          <FloorStack gap={s.explode} outer={shells} rooms={walls} />
          <StackItem size="fill"><VStack gap={3}>
            <Text color="secondary">A building you open</Text>
            {layer("shells", "Outer walls")}
            {layer("walls", "Room walls")}
            <Slider label="Space between floors" min={1} max={4} step={0.1} value={s.explode} onChange={(v: number) => actions.setExplode(v)} formatValue={(v) => `${v.toFixed(1)}×`} width="100%" />
          </VStack></StackItem>
        </HStack>
      </Details>
      <Divider />
      <Details title="Campus" icon={MapPinned} hint={s.campus}>
        {/* onClick, not onChange: picking the campus already checked flies back to it */}
        <RadioList label="Campus" isLabelHidden value={s.campus} onChange={() => {}}>
          {CAMPUSES.map((c) => <RadioListItem key={c} value={c} label={c} onClick={() => (actions.setCampus(c), onClose())} />)}
        </RadioList>
      </Details>
      <Divider />
      <Details title="App and offline" icon={Smartphone} hint={s.offline.version ? `${s.offline.buildings} saved` : undefined}>
        {canInstall && <Install />}
        <OfflineSettings o={s.offline} />
      </Details>
      <Divider />
      <Details title="Map key" icon={ListTree}>
        <Grid columns={2} columnGap={4} rowGap={2}>
          {Object.values(MAP_KINDS).map((k) => (
            <HStack key={k.label} gap={2} vAlign="center">
              <Square size={16} fill={hex(k.color)} color="var(--color-border-emphasized)" aria-hidden />
              <Text>{k.label}</Text>
            </HStack>
          ))}
        </Grid>
        <Text weight="medium">Reach map: minutes of walking</Text>
        <ReachKey />
      </Details>
      <Divider />
      <VStack paddingBlock={2}>
        <Button size={size} label={resetting ? "Tap again to reset every setting" : "Reset settings"} variant={resetting ? "destructive" : "secondary"} icon={<RotateCcw size={16} />}
          onClick={() => (resetting && actions.resetSettings(), setResetting(!resetting))} />
      </VStack>
    </>
  );
}
