// The OpenStreetMap switch of Settings, and the note under search while the layer is on: how to read it, and a button that
// does what a tap in the middle of the map does, for a keyboard or screen reader.
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { useSyncExternalStore } from "react";
import { size } from "../ui/Header";
import { actions } from "../ui/store";
import { osm } from "./live";

export const OsmSwitch = ({ on }: { on: boolean }) => (
  <Switch label="OpenStreetMap" description="All that volunteers mapped. Tap to read it."
    value={on} onChange={(v) => actions.setLayer("osm", v)} labelPosition="start" labelSpacing="spread" width="100%" />
);

export function OsmNote() {
  const { data, failed, pick } = useSyncExternalStore(osm.subscribe, osm.get);
  if (pick) return null;
  return (
    <Card elevation="low" padding={2} className="ui-status">
      <HStack gap={2} vAlign="center">
        <StackItem size="fill"><Text hasTabularNumbers>{failed ? "OpenStreetMap did not load." : data ? `Tap one of ${data.elements.length.toLocaleString("en-CA")} OpenStreetMap things` : "Loading OpenStreetMap…"}</Text></StackItem>
        {failed ? <Button size={size} label="Try again" onClick={() => void osm.load()} /> : data && <Button size={size} label="What is in the middle?" style={{ flexShrink: 0 }} onClick={() => osm.middle()} />}
      </HStack>
    </Card>
  );
}
