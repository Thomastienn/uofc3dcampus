import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Gauge, Square, X } from "lucide-react";
import { clock, dayName } from "../../courses/pulse/pulse";
import { sceneDate } from "../../life/clock";
import { hourSay } from "../../map/places/parking/parking";
import { Guess } from "../../ui/card/Guess";
import { actions, type UIState } from "../../ui/store";
import { momentSay } from "../facts/hours/hours";
import { isFound, legend, MAP_MODES, twoColumns } from "./mapModes";

/** What the colours on the map mean; "Open now" and "Indoor links" go by the planned leave time when there is one (routeClock). onPulse:
 *  opens How busy?, where another time is picked. */
export function MapLegend({ s, onPulse }: { s: UIState; onPulse: () => void }) {
  const mode = s.mapMode, [name, what]: readonly [string, string?] = MAP_MODES[mode];
  const leave = (mode === "open" || mode === "indoors") && s.leaveAt !== null ? momentSay(new Date(s.leaveAt), sceneDate(location.search)) : undefined;
  const when = mode === "busy" ? s.busy?.when : undefined, unit = isFound(mode) ? s.foundModes?.[mode]?.unit : undefined;
  const line = when && when.row === undefined ? "No guess for this day" : mode === "indoors" && s.joined?.length === 0 ? "No buildings joined indoors at this hour" : [what, unit].filter(Boolean).join(", ");
  const rows = legend(mode, s.parking ? hourSay(s.parking.publicAfter) : undefined, s.foundModes);
  return (
    <Card elevation="med" padding={2} className="ui-legend">
      <VStack gap={1}>
        <HStack gap={2} vAlign="center">
          <StackItem size="fill"><Text weight="semibold" hasTabularNumbers>{mode === "open" && leave ? `Open at ${leave}` : name}</Text></StackItem>
          <IconButton size="sm" variant="ghost" label="Back to the normal map" tooltip="Back to the normal map" icon={<X size={16} />} onClick={() => actions.setMapMode("none")} />
        </HStack>
        {line && <Text type="supporting" color="secondary">{line}</Text>}
        {leave && <Text type="supporting" color="secondary" hasTabularNumbers>{mode === "open" ? "When you leave" : `When you leave, ${leave}`}</Text>}
        <VStack gap={0.5} className="ui-legend-rows" data-short={twoColumns(rows) || undefined} style={{ gridTemplateRows: `repeat(${Math.ceil(rows.length / 2)}, auto)` }}>
          {rows.map((r) => (
            <HStack key={r.label} gap={1} vAlign="center">
              <Square size={12} fill={r.color} color="var(--color-border-emphasized)" aria-hidden style={{ flexShrink: 0 }} />
              <Text type="supporting" hasTabularNumbers>{r.label}</Text>
            </HStack>
          ))}
        </VStack>
        {when && <HStack gap={1} vAlign="center" wrap="wrap">
          <Button size="sm" variant="secondary" label={when.live ? "Now" : `${dayName(when.date)}, ${clock(when.slot)}`} tooltip="Another time" onClick={onPulse} />
          <Text type="supporting"><Guess icon={Gauge} what="How busy each place is is our guess" why="Each building and hall is against its own busiest time; the lines are halls, wider where more people walk. Worked out from class times and sizes, where such courses met before, and where people between classes can eat or sit; nobody counts people there. The library is the exception: when the map shows now, its colour is how full it is, by its own live count.">Our guess</Guess></Text>
        </HStack>}
      </VStack>
    </Card>
  );
}
