// The map mode picker and its colour legend, beside the compass (ui/LocateMe.tsx).
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Popover } from "@astryxdesign/core/Popover";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Armchair, Building2, CalendarDays, CircleParking, DoorOpen, Footprints, GraduationCap, History, LampDesk, Layers, Map, Mountain, Square, Toilet, Utensils, Zap, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { sceneDate } from "../../life/clock";
import { loadIndex } from "../../findings/load";
import { hourSay } from "../../map/places/parking/parking";
import { size } from "../../ui/Header";
import { actions, type UIState } from "../../ui/store";
import { leaveSay } from "../facts/hours/closed";
import { noPastYears, pastYears } from "../years/YearSlider";
import { GROUPS, isFound, legend, MAP_MODES, type MapMode } from "./mapModes";

const ICONS: Record<MapMode, LucideIcon> = {
  none: Map, open: DoorOpen, study: LampDesk, food: Utensils, seats: Armchair, parking: CircleParking,
  washrooms: Toilet, energy: Zap, faculty: GraduationCap, year: CalendarDays, height: Building2, ground: Mountain,
};

/** The modes as tiles, one on at a time. A pick closes them, as they cover the legend (and much of the map on a phone).
 *  Under them, what goes on or off with any mode: past years and the street counts. */
export function MapModePicker({ s }: { s: UIState }) {
  const [open, setOpen] = useState(false), mode = s.mapMode, found = s.foundModes, noPast = noPastYears(s);
  const extra = (name: string, what: string, Icon: LucideIcon, on: boolean, set: (on: boolean) => void, off = false) =>
    <ToggleButton size={size} label={name} tooltip={what} icon={<Icon size={16} />} isPressed={on} isDisabled={off} onPressedChange={(v) => { set(v); setOpen(false); }}>{name}</ToggleButton>;
  const tile = (m: MapMode) => {
    const [name, what] = MAP_MODES[m], Icon = ICONS[m];
    return <ToggleButton key={m} size={size} label={name} tooltip={what} icon={<Icon size={16} />} isPressed={m === mode} onPressedChange={() => { actions.setMapMode(m); setOpen(false); }}>{name}</ToggleButton>;
  };
  return (
    <Popover label="Map mode" placement="above" alignment="end" width={420} isOpen={open} onOpenChange={(o) => { if (o) loadIndex().catch((e) => console.warn("no map modes from the findings", e)); setOpen(o); }} content={
      <VStack gap={3} className="ui-modes">
        {tile("none")}
        {Object.entries(GROUPS).map(([g, title]) => (
          <VStack key={g} gap={1} role="group" aria-label={title}>
            <Text type="label" color="secondary">{title}</Text>
            <Grid columns={{ minWidth: 124, max: 3 }} gap={1}>{(Object.keys(MAP_MODES) as MapMode[]).filter((m) => MAP_MODES[m][2] === g && (!isFound(m) || found?.[m])).map(tile)}</Grid>
          </VStack>
        ))}
        <VStack gap={1} role="group" aria-label="With any mode">
          <Text type="label" color="secondary">With any mode</Text>
          <Grid columns={{ minWidth: 124, max: 3 }} gap={1}>
            {extra("Past years", noPast ?? "Campus as it stood in a year since 1960", History, s.year !== null, pastYears, !!noPast)}
            {extra("Busy spots", "Where people, bikes or cars were counted, and where we guess walks between classes pass", Footprints, s.layers.counts, (on) => actions.setLayer("counts", on))}
          </Grid>
        </VStack>
      </VStack>
    }>
      <IconButton size={size} variant={mode === "none" ? "ghost" : "secondary"} icon={<Layers size={18} />} tooltip="Map mode"
        label={mode === "none" ? "Map mode" : `Map mode: ${MAP_MODES[mode][0]}`} />
    </Popover>
  );
}

/** What the colours on the map mean; "Open now" goes by the planned leave time when there is one (routeClock). */
export function MapLegend({ s }: { s: UIState }) {
  const later = s.mapMode === "open" && s.leaveAt !== null;
  return (
    <Card elevation="med" padding={2}>
      <VStack gap={1}>
        <Text weight="semibold">{later ? "Open when you leave" : MAP_MODES[s.mapMode][1]}</Text>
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
