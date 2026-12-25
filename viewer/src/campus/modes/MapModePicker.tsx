// The Layers button with its panel (2D or 3D, the map modes and the rest of how the map looks) and a mode's colour legend, beside Locate me (ui/LocateMe.tsx).
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Popover } from "@astryxdesign/core/Popover";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { StackItem } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Armchair, Building2, CalendarDays, CircleParking, DoorOpen, Footprints, GraduationCap, History, LampDesk, Layers, Map, Maximize, Mountain, Navigation2, Square, Toilet, Utensils, Workflow, X, Zap, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { sceneDate } from "../../life/clock";
import { loadIndex } from "../../findings/load";
import { hourSay } from "../../map/places/parking/parking";
import { Disc, type Hue } from "../../ui/card/Disc";
import { size, touch } from "../../ui/Header";
import { actions, type UIState } from "../../ui/store";
import type { Item } from "../../warnings/list";
import { WarningPill } from "../../warnings/WarningPill";
import { leaveSay } from "../facts/hours/closed";
import { noPastYears, pastYears } from "../years/YearSlider";
import { GROUPS, isFound, legend, MAP_MODES, type MapMode } from "./mapModes";

const TILES: Record<MapMode, [LucideIcon, Hue]> = {
  none: [Map, "gray"], open: [DoorOpen, "green"], study: [LampDesk, "purple"], food: [Utensils, "orange"], seats: [Armchair, "blue"], parking: [CircleParking, "gray"],
  washrooms: [Toilet, "purple"], indoors: [Workflow, "blue"], energy: [Zap, "orange"], faculty: [GraduationCap, "teal"], year: [CalendarDays, "red"], height: [Building2, "cyan"], ground: [Mountain, "green"],
};
/** Under a tile's name, where the name alone does not say what is coloured. */
const HINTS: Partial<Record<MapMode, string>> = { seats: "in classrooms", parking: "who can park", washrooms: "seats for each", energy: "per m²", ground: "of the ground" };

/** Layers: how the map looks, in one panel. 2D or 3D; the modes as tiles, one on at a time; what goes on or off with any mode (past
 *  years and the street counts); then the weather and the `warnings`, where the screen has no room for them (`weather`), and Hide controls. Picking a
 *  mode closes it, as it covers the legend (and much of the map on a phone). */
export function MapModePicker({ s, weather, warnings, onHide }: { s: UIState; weather: boolean; warnings: Item[]; onHide?: () => void }) {
  const [open, setOpen] = useState(false), mode = s.mapMode, found = s.foundModes, noPast = noPastYears(s);
  const extra = (name: string, what: string, Icon: LucideIcon, on: boolean, set: (on: boolean) => void, off = false) =>
    <Switch label={name} description={what} labelIcon={<Icon size={18} />} value={on} isDisabled={off} onChange={(v) => { set(v); setOpen(false); }} labelPosition="start" labelSpacing="spread" width="100%" />;
  const tile = (m: MapMode) => {
    const [name, what] = MAP_MODES[m], [icon, hue] = TILES[m];
    return (
      <ToggleButton key={m} className="ui-mode" label={name} tooltip={what} icon={<Disc icon={icon} hue={hue} />} isPressed={m === mode}
        isDisabled={isFound(m) && !found?.[m]} onPressedChange={() => { actions.setMapMode(m); setOpen(false); }}>
        <VStack gap={0}>
          <Text weight={m === mode ? "semibold" : "medium"}>{name}</Text>
          {HINTS[m] && <Text type="supporting" color="secondary">{HINTS[m]}</Text>}
        </VStack>
      </ToggleButton>
    );
  };
  return (
    <Popover label="Layers" placement="above" alignment="end" width={400} isOpen={open} onOpenChange={(o) => { if (o) loadIndex().catch((e) => console.warn("no map modes from the findings", e)); setOpen(o); }} content={
      <VStack gap={3} className="ui-modes">
        <SegmentedControl size={size} label="Flat or tilted map" layout="fill" value={s.topDown ? "2D" : "3D"} onChange={(v) => actions.setTopDown(v === "2D")}>
          <SegmentedControlItem value="2D" label="2D" />
          <SegmentedControlItem value="3D" label="3D" />
        </SegmentedControl>
        {tile("none")}
        {Object.entries(GROUPS).map(([g, title]) => (
          <VStack key={g} gap={1} role="group" aria-label={title}>
            <Text type="label" color="secondary">{title}</Text>
            <Grid columns={3} gap={1}>{(Object.keys(MAP_MODES) as MapMode[]).filter((m) => MAP_MODES[m][2] === g).map(tile)}</Grid>
          </VStack>
        ))}
        <VStack gap={1} role="group" aria-label="With any mode">
          <Text type="label" color="secondary">With any mode</Text>
          {extra("Past years", noPast ?? "Campus as it stood since 1960", History, s.year !== null, pastYears, !!noPast)}
          {extra("Busy spots", "Street counts, and our guess of busy walks", Footprints, s.layers.counts, (on) => actions.setLayer("counts", on))}
          {touch && extra("Turn with my phone", "The way you face is up", Navigation2, s.headingUp, actions.turnWithPhone)}
        </VStack>
        {warnings.length > 0 && <HStack><WarningPill items={warnings} weather="" /></HStack>}
        {((weather && s.weather) || onHide) && (
          <HStack gap={2} vAlign="center">
            <StackItem size="fill">{weather && s.weather && <Text type="supporting" color="secondary" hasTabularNumbers>{`Weather now: ${s.weather}`}</Text>}</StackItem>
            {onHide && <Button size={size} variant="ghost" label="Hide controls" icon={<Maximize size={16} />} onClick={onHide} />}
          </HStack>
        )}
      </VStack>
    }>
      <IconButton size={size} variant={mode === "none" ? "ghost" : "secondary"} icon={<Layers size={18} />} tooltip="Layers"
        label={mode === "none" ? "Layers" : `Layers: ${MAP_MODES[mode][0]}`} />
    </Popover>
  );
}

/** What the colours on the map mean; "Open now" and "Indoor links" go by the planned leave time when there is one (routeClock). */
export function MapLegend({ s }: { s: UIState }) {
  const open = s.mapMode === "open", later = (open || s.mapMode === "indoors") && s.leaveAt !== null;
  const title = open && later ? "Open when you leave" : s.mapMode === "indoors" && s.joined?.length === 0 ? "No buildings joined indoors at this hour" : MAP_MODES[s.mapMode][1];
  return (
    <Card elevation="med" padding={2} className="ui-legend">
      <VStack gap={0.5}>
        <HStack gap={2} vAlign="start">
          <StackItem size="fill"><Text weight="semibold">{title}</Text></StackItem>
          <IconButton size="sm" variant="ghost" label="Back to the normal map" tooltip="Back to the normal map" icon={<X size={16} />} onClick={() => actions.setMapMode("none")} />
        </HStack>
        {later && <Text type="supporting" color="secondary" hasTabularNumbers>{leaveSay(new Date(s.leaveAt!), sceneDate(location.search))}</Text>}
        {legend(s.mapMode, s.parking ? hourSay(s.parking.publicAfter) : undefined, s.foundModes).map((r) => (
          <HStack key={r.label} gap={2} vAlign="center">
            <Square size={14} fill={r.color} color={r.color} aria-hidden style={{ flexShrink: 0 }} />
            <Text type="supporting" hasTabularNumbers>{r.label}</Text>
          </HStack>
        ))}
      </VStack>
    </Card>
  );
}
