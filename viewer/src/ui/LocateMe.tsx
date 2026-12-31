import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarDays, Compass, Locate, LocateFixed, Minimize, Minus, Navigation2, Plus } from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";
import { soon } from "../events/soon";
import { DropPerson } from "../explore/controls/DropPerson";
import { MAIN } from "../campus/sites";
import { MapModePicker } from "../campus/modes/MapModePicker";
import { size, touch } from "./Header";
import { Apart } from "./later/Apart";
import { MapLegend, WarningPill } from "./later/parts";
import { actions, type UIState } from "./store";
import { useWarnings } from "../warnings/live";

/** Height the control takes at the bottom right (lg button, card padding, gap), px; the phone floor switcher stops above it. */
export const LOCATE_H = 56;

/** Locate me, Layers (how the map looks) and 2D or 3D at the bottom right, on phones above the sheet, `bottom` px up. A wide screen adds the
 *  weather and zoom; the compass shows only while the map is turned. Over them Explore 3D, Locate me's message,
 *  the tracked floor, and in dev mode the raw fix, the tracker state and the recorder. onPulse: opens How busy?, from the legend. */
export function LocateMe({ s, bottom, onEvents, onPulse }: { s: UIState; bottom: number | null; onEvents: () => void; onPulse: () => void }) {
  const g = s.gps, wide = bottom === null, legend = s.mapMode !== "none" && !bottom; // over a phone's open sheet it would cover what map is left
  const [minimal, setMinimal] = useState(false), warnings = useWarnings(), on = useSyncExternalStore(soon.subscribe, soon.get), flat = useRef<HTMLButtonElement>(null);
  const overview = !s.place && !s.building && !bottom && !s.drone && !s.route && !s.shown;
  /** Whether the warning's pill is on the map; else Layers has it. A phone's only on the plain map. */
  const shown = !legend && (wide || overview), warned = shown && warnings.length > 0;
  const weather = wide && !legend && s.weather && <Card className="ui-weather" elevation="med" padding={0}><Text type="supporting" color="secondary" hasTabularNumbers>{s.weather}</Text></Card>;
  if (minimal && overview) return (
    <VStack className="ui-locate ui-minimal">
      <Card className="ui-tools" padding={1} elevation="med">
        <IconButton label="Show map controls" size={size} variant="ghost" icon={<Minimize size={18} />} onClick={() => setMinimal(false)} />
      </Card>
    </VStack>
  );
  // the needle points north on screen: camera/topDown.ts updates its transform directly once per frame. Pressed it goes, so a keyboard's focus (no detail) moves on
  const compass = (s.turned || s.headingUp) && <Card className="ui-tools" padding={1} elevation="med">
    <IconButton size={size} variant={s.headingUp ? "secondary" : "ghost"} onClick={(e) => (actions.compass(), e.detail || flat.current?.focus())}
      label={s.headingUp ? "Turning with your phone: tap for north up" : "Turn the map north up"} icon={<Navigation2 size={18} ref={actions.compassNeedle} />} />
  </Card>;
  return (
    <VStack gap={2} hAlign="end" className="ui-locate" style={wide ? undefined : { bottom: bottom + 8 }}>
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
      <HStack gap={2} vAlign="end" className="ui-through">
        <Apart when={legend}>{legend && <MapLegend s={s} onPulse={onPulse} />}</Apart>
        <VStack gap={2} hAlign="end" className="ui-through">
          {/* over the others on a wide screen, left of them on a phone: none of them moves when it comes or goes */}
          {wide && compass}
          {s.canExplore && s.campus === MAIN && overview && <DropPerson />}
          <HStack gap={2} vAlign="center" className="ui-through">
            {/* a wide screen's live weather, a pill as tall as the map controls beside it; a phone has one only during a warning, without the degrees (Layers has them) */}
            <Apart when={warned} fallback={weather}>{warned ? <WarningPill items={warnings} weather={wide ? s.weather : ""} /> : weather}</Apart>
            {wide && !s.drone && !s.route && <Card className="ui-zoom" padding={1} elevation="med">
              <HStack gap={0.5}>
                <IconButton size={size} variant="ghost" label="Zoom out" tooltip="Zoom out" icon={<Minus size={18} />} onClick={() => actions.zoom(false)} />
                <IconButton size={size} variant="ghost" label="Zoom in" tooltip="Zoom in" icon={<Plus size={18} />} onClick={() => actions.zoom(true)} />
              </HStack>
            </Card>}
            {!wide && compass}
            <Card className="ui-tools" elevation="med" padding={1}>
              <HStack gap={0.5}>
                {/* first in the row, which ends at the screen's edge: the others stay where they are when it goes. On a phone a warning needs the room of its word */}
                {overview && !legend && s.year === null && <Button size={size} variant="ghost" label={on.label} tooltip={on.label} isIconOnly={!on.today} icon={<CalendarDays size={18} />} onClick={onEvents}>{!on.today ? null : warned && !wide ? on.today : `${on.today} ${on.today === 1 ? "event" : "events"}`}</Button>}
                {/* after Events, which is only on the plain map: this one goes at eye level and in the drone, when Events is gone already */}
                {!s.drone && (s.walk?.view ?? "map") === "map" && <IconButton ref={flat} size={size} variant="ghost" onClick={() => actions.setTopDown(!s.topDown)}
                  label={s.topDown ? "Switch to the 3D map" : "Switch to the 2D map"} tooltip={s.topDown ? "Switch to the 3D map" : "Switch to the 2D map"} icon={<Text weight="semibold">{s.topDown ? "3D" : "2D"}</Text>} />}
                <MapModePicker s={s} weather={!wide} warnings={shown ? [] : warnings} onHide={overview && !s.loading ? () => setMinimal(true) : undefined} />
                <IconButton size={size} variant={g.on && s.headingUp ? "secondary" : "ghost"} isLoading={g.on && !g.fixed} onClick={actions.locate}
                  label={!g.on ? "Show my location" : s.headingUp ? "Turning with your phone: tap to stop" : touch ? "Centre on my location; tap again to turn the map with your phone" : "Centre on my location"}
                  icon={!g.on ? <Locate size={18} /> : s.headingUp ? <Compass size={18} /> : <LocateFixed size={18} />} />
              </HStack>
            </Card>
          </HStack>
        </VStack>
      </HStack>
    </VStack>
  );
}
