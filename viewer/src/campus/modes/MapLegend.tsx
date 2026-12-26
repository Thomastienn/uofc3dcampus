import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Square, X } from "lucide-react";
import { sceneDate } from "../../life/clock";
import { hourSay } from "../../map/places/parking/parking";
import { actions, type UIState } from "../../ui/store";
import { leaveSay } from "../facts/hours/closed";
import { legend, MAP_MODES } from "./mapModes";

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
