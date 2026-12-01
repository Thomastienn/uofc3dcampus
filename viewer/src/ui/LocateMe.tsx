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

/** Locate me at the bottom right (on phones above the sheet, `bottom` px up), its message, and in dev mode the raw fix. */
export function LocateMe({ s, bottom }: { s: UIState; bottom: number | null }) {
  const g = s.gps;
  return (
    <VStack gap={2} hAlign="end" className="ui-locate" style={bottom === null ? undefined : { bottom: bottom + 8 }}>
      {g.msg && <Card elevation="low" padding={2}><Text>{g.msg}</Text></Card>}
      {s.dev && g.raw && <Card elevation="low" padding={2}><Text type="supporting" color="secondary" hasTabularNumbers>{g.raw}</Text></Card>}
      <Card elevation="med" padding={0.5}>
        <IconButton size={size} label={g.on ? "Centre on my location" : "Show my location"} variant="ghost" isLoading={g.on && !g.fixed}
          icon={g.on ? <LocateFixed size={18} /> : <Locate size={18} />} onClick={actions.locate} />
      </Card>
    </VStack>
  );
}
