import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Clock, Gauge, Minus, Square, X } from "lucide-react";
import { clock, dayName } from "../../courses/pulse/pulse";
import { sceneDate } from "../../life/clock";
import { hourSay } from "../../map/places/parking/parking";
import { Guess } from "../../ui/card/Guess";
import { actions, type UIState } from "../../ui/store";
import { leaveSay } from "../facts/hours/closed";
import { legend, MAP_MODES } from "./mapModes";

/** What the colours on the map mean; "Open now" and "Indoor links" go by the planned leave time when there is one (routeClock). onPulse:
 *  opens How busy?, where another time is picked. */
export function MapLegend({ s, onPulse }: { s: UIState; onPulse: () => void }) {
  const open = s.mapMode === "open", later = (open || s.mapMode === "indoors") && s.leaveAt !== null;
  const when = s.mapMode === "busy" ? s.busy?.when : undefined;
  const title = open && later ? "Open when you leave" : s.mapMode === "indoors" && s.joined?.length === 0 ? "No buildings joined indoors at this hour" : when && when.row === undefined ? "No guess for this day" : MAP_MODES[s.mapMode][1];
  return (
    <Card elevation="med" padding={2} className="ui-legend">
      <VStack gap={0.5}>
        <HStack gap={2} vAlign="start">
          <StackItem size="fill"><Text weight="semibold">{title}</Text></StackItem>
          <IconButton size="sm" variant="ghost" label="Back to the normal map" tooltip="Back to the normal map" icon={<X size={16} />} onClick={() => actions.setMapMode("none")} />
        </HStack>
        {later && <Text type="supporting" color="secondary" hasTabularNumbers>{leaveSay(new Date(s.leaveAt!), sceneDate(location.search))}</Text>}
        {when && <HStack><Button size="sm" variant="secondary" label={when.live ? "Now" : `${dayName(when.date)}, ${clock(when.slot)}`} tooltip="Another time" icon={<Clock size={14} />} onClick={onPulse} /></HStack>}
        {legend(s.mapMode, s.parking ? hourSay(s.parking.publicAfter) : undefined, s.foundModes).map((r) => (
          <HStack key={r.label} gap={2} vAlign="center">
            <Square size={14} fill={r.color} color={r.color} aria-hidden style={{ flexShrink: 0 }} />
            <Text type="supporting" hasTabularNumbers>{r.label}</Text>
          </HStack>
        ))}
        {s.mapMode === "busy" && <HStack gap={2} vAlign="center"><Minus size={14} strokeWidth={5} aria-hidden style={{ flexShrink: 0 }} /><Text type="supporting">Halls, wider where more walk</Text></HStack>}
        {s.mapMode === "busy" && <HStack><Guess icon={Gauge} what="How busy each place is is our guess" why="Each building and hall is against its own busiest time. Worked out from class times and sizes, where such courses met before, and where people between classes can eat or sit; nobody counts people there. The library is the exception: when the map shows now, its colour is how full it is, by its own live count.">Our guess</Guess></HStack>}
      </VStack>
    </Card>
  );
}
