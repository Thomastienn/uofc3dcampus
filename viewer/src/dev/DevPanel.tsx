// ?dev: the tools a developer tunes while looking at the map, in a card that stays over it. Read-only readouts stay in Settings' Dev tab.

import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { DateTimeInput, type ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { HStack } from "@astryxdesign/core/HStack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useState, useSyncExternalStore } from "react";
import { isoLocal, sceneDate, withClock } from "../life/clock";
import { clearAll } from "../offline/offline";
import { meet } from "../route/meet/live";
import { actions, ui, type UIState } from "../ui/store";

/** Open by default on desktop; folded on phones, where it would cover the map. */
export function DevPanel({ s, narrow }: { s: UIState; narrow: boolean }) {
  return (
    <Card elevation="med" padding={3} className="ui-card">
      <Collapsible trigger={<Text weight="semibold">Dev tools</Text>} defaultIsOpen={!narrow}>
        <VStack gap={3}>
          <Switch label="Navigation graph" value={s.layers.graph} onChange={(on) => actions.setLayer("graph", on)} labelPosition="start" labelSpacing="spread" width="100%" />
          <DevClock />
          <HStack gap={2} wrap="wrap">
            <Button size="sm" label="Next bus (B)" onClick={() => actions.nextBus()} />
            <Button size="sm" label="Next animal (N)" onClick={() => actions.nextAnimal()} />
            <Button size="sm" label="Sidewalk plow (P)" onClick={() => actions.goToPlow()} />
            <Button size="sm" label="Clear offline data" onClick={clearAll} />
            <MeetFriends />
          </HStack>
        </VStack>
      </Collapsible>
    </Card>
  );
}

/** Meet in the middle with made-up friends who walk there (friends.ts), three times as fast as people do. */
function MeetFriends() {
  const id = useSyncExternalStore(meet.subscribe, () => meet.get().id), [of, setOf] = useState(""), [busy, setBusy] = useState(false), walking = !!id && id === of;
  async function run() {
    setBusy(true);
    const { friends } = await import("./friends");
    if (walking) friends.stop(), setOf("");
    else await friends.start(), setOf(meet.get().id);
    setBusy(false);
  }
  return <Button size="sm" isLoading={busy} label={walking ? "Stop the friends" : "Meet made-up friends"} onClick={() => void run()} />;
}

/** Pin the scene's date and time (the ?date= and ?time= URL params), then reload so snow and trees pick it up. */
function DevClock() {
  const [at, setAt] = useState<ISODateTimeString | undefined>(() => isoLocal(sceneDate(location.search)) as ISODateTimeString);
  const go = (iso?: ISODateTimeString) => {
    if (iso) actions.setClock({ ...ui.get().clock, time: "auto", season: "auto" }); // a pinned moment shows nothing while either pick holds it
    location.search = withClock(location.search, iso);
  };
  return <VStack gap={2}>
    <DateTimeInput label="Scene date and time" description="Apply reloads the map at this moment and sets Time of day and Season to Auto. Needs Sky and seasons on (Settings, Graphics)." value={at} onChange={setAt} hourFormat="24h" size="sm" width="100%" />
    <HStack gap={2}>
      <Button size="sm" label="Apply" onClick={() => go(at)} isDisabled={!at} />
      <Button size="sm" label="Back to now" onClick={() => go()} />
    </HStack>
  </VStack>;
}
