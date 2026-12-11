// The map mode picker and its colour legend, beside the compass (ui/LocateMe.tsx).
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Popover } from "@astryxdesign/core/Popover";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Layers, Square } from "lucide-react";
import { sceneDate } from "../../life/clock";
import { size } from "../../ui/Header";
import { actions, type UIState } from "../../ui/store";
import { leaveSay } from "../facts/closed";
import { legend, MAP_MODES, type MapMode } from "./mapModes";

/** Stays open on a pick, so the modes can be compared; a tap outside closes it. */
export function MapModePicker({ mode }: { mode: MapMode }) {
  return (
    <Popover label="Map mode" placement="above" alignment="end" content={
      <RadioList label="Map mode" value={mode} onChange={(m) => actions.setMapMode(m as MapMode)}>
        {Object.entries(MAP_MODES).map(([m, [name, what]]) => <RadioListItem key={m} value={m} label={name} description={what} />)}
      </RadioList>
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
        <Text weight="semibold">{later ? "Open when you leave" : MAP_MODES[s.mapMode][0]}</Text>
        {later && <Text type="supporting" color="secondary" hasTabularNumbers>{leaveSay(new Date(s.leaveAt!), sceneDate(location.search))}</Text>}
        {legend(s.mapMode).map((r) => (
          <HStack key={r.label} gap={2} vAlign="center">
            <Square size={14} fill={r.color} color={r.color} aria-hidden />
            <Text type="supporting" hasTabularNumbers>{r.label}</Text>
          </HStack>
        ))}
      </VStack>
    </Card>
  );
}
