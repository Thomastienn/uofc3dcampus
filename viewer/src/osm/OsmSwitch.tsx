// The OpenStreetMap switch of Settings, and the note under search while the layer is on: how to read it, and a button that
// does what a tap in the middle of the map does, for a keyboard or screen reader.
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useSyncExternalStore } from "react";
import { size } from "../ui/Header";
import { actions } from "../ui/store";
import { osm } from "./live";

export const OsmSwitch = ({ on }: { on: boolean }) => (
  <Switch label="OpenStreetMap" description="Everything volunteers have mapped on campus and its edge roads. Tap a spot to read it."
    value={on} onChange={(v) => actions.setLayer("osm", v)} labelPosition="start" labelSpacing="spread" width="100%" />
);

export function OsmNote() {
  const { data, failed, pick } = useSyncExternalStore(osm.subscribe, osm.get);
  if (pick) return null;
  return (
    <Card elevation="low" padding={2} className="ui-status">
      <VStack gap={2} hAlign="start">
        <Text hasTabularNumbers>{failed ? "OpenStreetMap data did not load." : data ? `OpenStreetMap: ${data.elements.length.toLocaleString("en-CA")} things mapped. Tap one.` : "Loading OpenStreetMap…"}</Text>
        {failed ? <Button size={size} label="Try again" onClick={() => void osm.load()} /> : data && <Button size={size} label="What is in the middle?" onClick={() => osm.middle()} />}
      </VStack>
    </Card>
  );
}
