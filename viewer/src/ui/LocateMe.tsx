import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Locate, LocateFixed, Minus, Navigation2, Plus, Maximize, Minimize } from "lucide-react";
import { useState } from "react";
import { DropPerson } from "../explore/controls/DropPerson";
import { MAIN } from "../campus/sites";
import { MapLegend, MapModePicker } from "../campus/modes/MapModePicker";
import { size } from "./Header";
import { actions, type UIState } from "./store";

/** Height the control takes at the bottom right (lg button, card padding, gap), px; the phone floor switcher stops above it. */
export const LOCATE_H = 56;

/** Locate me at the bottom right (on phones above the sheet, `bottom` px up) beside the map mode picker, the compass and the 2D / 3D switch,
 *  its message, the tracked floor, and in dev mode the raw fix, the tracker state and the recorder. */
export function LocateMe({ s, bottom }: { s: UIState; bottom: number | null }) {
  const g = s.gps, legend = s.mapMode !== "none" && !bottom; // over a phone's open sheet it would cover what map is left
  const [minimal, setMinimal] = useState(false);
  const overview = !s.place && !s.building && !bottom && !s.drone && !s.route && !s.shown;
  if (minimal && overview) return (
    <VStack className="ui-locate ui-minimal">
      <Card className="ui-tools" padding={1} elevation="med">
        <IconButton label="Show map controls" size={size} variant="ghost" icon={<Minimize size={18} />} onClick={() => setMinimal(false)} />
      </Card>
    </VStack>
  );
  return (
    <VStack gap={2} hAlign="end" className="ui-locate" style={bottom === null ? undefined : { bottom: bottom + 8 }}>
      {g.msg && <Card elevation="low" padding={2}><Text>{g.msg}</Text></Card>}
      {g.floor && <Card elevation="low" padding={2}><Text>{g.floor}</Text></Card>}
      {s.dev && (g.raw || g.track) && (
        <Card elevation="low" padding={2}>
          <VStack gap={1}>
            {g.raw && <Text type="supporting" color="secondary" hasTabularNumbers>{g.raw}</Text>}
            {g.track && <Text type="supporting" color="secondary">{g.track}</Text>}
          </VStack>
        </Card>
      )}
      {s.dev && g.on && <Button size={size} elevation="low" label={g.rec === null ? "Record" : `Stop and save (${g.rec})`} onClick={actions.record} />}
      {s.canExplore && s.campus === MAIN && overview && (
        <DropPerson />
      )}
      <HStack gap={2} vAlign={legend ? "end" : "center"}>
      {/* the map mode's legend, else the live weather, quietly beside the map controls so the column keeps its height */}
      {legend ? <MapLegend s={s} /> : s.weather && <Card elevation="low" padding={2}><Text type="supporting" color="secondary" hasTabularNumbers>{s.weather}</Text></Card>}
      {bottom === null && !s.drone && !s.route && <Card className="ui-zoom" padding={1} elevation="med">
        <HStack gap={0.5}>
          <IconButton size={size} variant="ghost" label="Zoom out" tooltip="Zoom out" icon={<Minus size={18} />} onClick={() => actions.zoom(false)} />
          <IconButton size={size} variant="ghost" label="Zoom in" tooltip="Zoom in" icon={<Plus size={18} />} onClick={() => actions.zoom(true)} />
        </HStack>
      </Card>}
      <Card className="ui-tools" elevation="med" padding={0.5} style={{ flexShrink: 0 }}>
        <HStack gap={0.5}>
          {overview && !s.loading && <IconButton size={size} variant="ghost" label="Hide map controls" tooltip="Hide controls"
            icon={<Maximize size={18} />} onClick={() => setMinimal(true)} />}
          <MapModePicker mode={s.mapMode} found={s.foundModes} />
          {/* the needle points north on screen: camera/topDown.ts updates its transform directly once per frame */}
          <IconButton size={size} variant={s.headingUp ? "primary" : "ghost"} onClick={actions.compass}
            label={s.headingUp ? "Turning with your phone: tap for north up" : "North up; tap again to turn with your phone"}
            icon={<Navigation2 size={18} ref={actions.compassNeedle} />} />
          <Button size={size} variant="ghost" label={s.topDown ? "2D" : "3D"} tooltip={s.topDown ? "Flat 2D map from above; tap for tilted 3D" : "Tilted 3D map; tap for flat 2D"}
            onClick={() => actions.setTopDown(!s.topDown)} />
          <IconButton size={size} label={g.on ? "Centre on my location" : "Show my location"} variant="ghost" isLoading={g.on && !g.fixed}
            icon={g.on ? <LocateFixed size={18} /> : <Locate size={18} />} onClick={actions.locate} />
        </HStack>
      </Card>
      </HStack>
    </VStack>
  );
}
