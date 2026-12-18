// The Road conditions switch of Settings, and the notice under search while a list of the City's did not answer, so a map
// with no pins is not read as clear roads.
import { Card } from "@astryxdesign/core/Card";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { useSyncExternalStore } from "react";
import { actions } from "../ui/store";
import { roads } from "./live";
import { RADIUS_M } from "./read";
import { summary, trouble } from "./say";

const useRoads = () => useSyncExternalStore(roads.subscribe, roads.get);

export function RoadsSwitch({ on }: { on: boolean }) {
  const state = useRoads();
  return <Switch label="Road conditions" description={on ? summary(state) : `The City of Calgary's current incidents, detours and traffic cameras within ${RADIUS_M / 1000} km of campus.`}
    value={on} onChange={(v) => actions.setLayer("roads", v)} labelPosition="start" labelSpacing="spread" width="100%" />;
}

export function RoadsNotice() {
  const say = trouble(useRoads());
  return say ? <Card elevation="low" padding={2} className="ui-status"><Text hasTabularNumbers>{say}</Text></Card> : null;
}
