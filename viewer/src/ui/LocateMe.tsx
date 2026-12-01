import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Locate, LocateFixed } from "lucide-react";
import { actions, type UIState } from "./store";

/** Finger-sized (44 px) on phones and touch screens, as in App.tsx. */
const size = matchMedia("(pointer: coarse)").matches || matchMedia("(max-width: 640px)").matches ? "lg" : "md";
/** Height the control takes at the bottom right (lg button, card padding, gap), px; the phone floor switcher stops above it. */
export const LOCATE_H = 56;

/** Locate me at the bottom right (on phones above the sheet, `bottom` px up), its message, the tracked floor, and in dev mode
 *  the raw fix, the tracker state and the recorder. */
export function LocateMe({ s, bottom }: { s: UIState; bottom: number | null }) {
  const g = s.gps;
  return (
    <VStack gap={2} hAlign="end" className="ui-locate" style={bottom === null ? undefined : { bottom: bottom + 8 }}>
      {g.msg && <Card elevation="low" padding={2}><Text>{g.msg}</Text></Card>}
      {g.floor && <Card elevation="low" padding={2}><Text>{g.floor}</Text></Card>}
      {s.dev && g.raw && (
        <Card elevation="low" padding={2}>
          <VStack gap={1}>
            <Text type="supporting" color="secondary" hasTabularNumbers>{g.raw}</Text>
            {g.track && <Text type="supporting" color="secondary">{g.track}</Text>}
          </VStack>
        </Card>
      )}
      {s.dev && g.on && <Button size={size} elevation="low" label={g.rec === null ? "Record" : `Stop and save (${g.rec})`} onClick={actions.record} />}
      <Card elevation="med" padding={0.5}>
        <IconButton size={size} label={g.on ? "Centre on my location" : "Show my location"} variant="ghost" isLoading={g.on && !g.fixed}
          icon={g.on ? <LocateFixed size={18} /> : <Locate size={18} />} onClick={actions.locate} />
      </Card>
    </VStack>
  );
}
