// The Layers button's panel: the map modes and the rest of how the map looks. MapModePicker.tsx has the button, and brings this in on its first tap.
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Popover } from "@astryxdesign/core/Popover";
import { StackItem } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Armchair, Building2, CalendarDays, Car, CircleParking, DoorOpen, Gauge, GraduationCap, History, LampDesk, LocateFixed, Map, Maximize, Mountain, Navigation2, Toilet, Utensils, Workflow, Zap, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { loadIndex } from "../../findings/load";
import { meet } from "../../route/meet/live";
import { Disc, type Hue } from "../../ui/card/Disc";
import { Fold } from "../../ui/card/Fold";
import { size, touch } from "../../ui/Header";
import { actions, type UIState } from "../../ui/store";
import type { Item } from "../../warnings/list";
import { WarningPill } from "../../warnings/WarningPill";
import { noPastYears, pastYears } from "../years/YearSlider";
import { isFound, LAND, MAP_MODES, type MapMode } from "./mapModes";

const TILES: Record<MapMode, [LucideIcon, Hue]> = {
  none: [Map, "gray"], open: [DoorOpen, "green"], busy: [Gauge, "cyan"], study: [LampDesk, "purple"], food: [Utensils, "orange"], seats: [Armchair, "blue"], parking: [CircleParking, "gray"],
  washrooms: [Toilet, "purple"], indoors: [Workflow, "blue"], energy: [Zap, "orange"], faculty: [GraduationCap, "teal"], year: [CalendarDays, "red"], height: [Building2, "cyan"], ground: [Mountain, "green"],
};

/** Layers: how the map looks, in one panel. The modes as tiles, one on at a time, those of buildings and land folded; what goes on or off with any
 *  mode (past years and the street counts); then the weather and the `warnings`, where the screen has no room for them (`weather`), and Hide controls. Picking a
 *  mode closes it, as it covers the legend (and much of the map on a phone). Drawn first by the tap on its `button`, so it starts open. */
export function MapModes({ s, weather, warnings, onHide, button }: { s: UIState; weather: boolean; warnings: Item[]; onHide?: () => void; button: (open: boolean) => ReactNode }) {
  const [open, setOpen] = useState(true), mode = s.mapMode, found = s.foundModes, noPast = noPastYears(s);
  useEffect(() => { if (open) loadIndex().catch((e) => console.warn("no map modes from the findings", e)); }, [open]);
  /** what: only what has to be known before it is touched. */
  const extra = (name: string, what: string | undefined, Icon: LucideIcon, on: boolean, set: (on: boolean) => void, off = false) =>
    <Switch label={name} description={what} labelIcon={<Icon size={18} />} value={on} isDisabled={off} onChange={(v) => { set(v); setOpen(false); }} labelPosition="start" labelSpacing="spread" width="100%" />;
  const tile = (m: MapMode) => {
    const [name] = MAP_MODES[m], [icon, hue] = TILES[m];
    return (
      <ToggleButton key={m} className="ui-mode" label={name} icon={<Disc icon={icon} hue={hue} />} isPressed={m === mode}
        isDisabled={isFound(m) && !found?.[m]} onPressedChange={() => { actions.setMapMode(m); setOpen(false); }}>
        {name}
      </ToggleButton>
    );
  };
  return (
    <Popover label="Layers" placement="above" alignment="end" width={400} isOpen={open} onOpenChange={setOpen} content={
      <VStack gap={2} className="ui-modes">
        <Grid columns={4} gap={1} className="ui-tiles">{(Object.keys(MAP_MODES) as MapMode[]).filter((m) => !LAND.includes(m)).map(tile)}</Grid>
        {/* key: open again when its mode is on, however it was left */}
        <Fold key={`${LAND.includes(mode)}`} defaultIsOpen={LAND.includes(mode)} icon={Building2} title="Buildings and land">
          <Grid columns={3} gap={1}>{LAND.map(tile)}</Grid>
        </Fold>
        <VStack gap={touch ? 0 : 2} role="group" aria-label="With any mode">
          {extra("Past years", noPast, History, s.year !== null, pastYears, !!noPast)}
          {extra("Traffic counts", s.layers.counts ? "Counted by the City, not live" : undefined, Car, s.layers.counts, (on) => actions.setLayer("counts", on))}
          {(s.gps.on || s.gps.fixed) && extra("My location", meet.tracking() ? "Off stops live sharing too" : "Off saves battery", LocateFixed, true, actions.locateOff)}
          {touch && extra("Turn with my phone", undefined, Navigation2, s.headingUp, actions.turnWithPhone)}
        </VStack>
        {warnings.length > 0 && <HStack><WarningPill items={warnings} weather="" /></HStack>}
        {((weather && s.weather) || onHide) && (
          <HStack gap={2} vAlign="center" justify="end" wrap="wrap">
            <StackItem size="fill">{weather && s.weather && <Text type="supporting" color="secondary" hasTabularNumbers>{`Weather now: ${s.weather}`}</Text>}</StackItem>
            {onHide && <Button size={size} variant="ghost" label="Hide controls" icon={<Maximize size={16} />} onClick={onHide} />}
          </HStack>
        )}
      </VStack>
    }>
      {button(open)}
    </Popover>
  );
}
