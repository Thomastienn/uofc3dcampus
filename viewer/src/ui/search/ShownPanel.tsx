import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Check, Clock } from "lucide-react";
import { useMemo, useState } from "react";
import { routeClock } from "../../campus/facts/hours/spotHours";
import { OpenNow, SpotItem } from "../../map/places/cards/SpotItem";
import { spotOpen } from "../../map/places/cards/spotOpen";
import { notePlaces } from "../../route/start/recent";
import { Header, size } from "../Header";
import { actions, spotKey, ui, type UIState } from "../store";
import { rowWords } from "./results";
import { titleOf } from "./topics";

/** Rows shown at first and added by each tap on Show more: there are some 800 washrooms. */
const ROWS = 20;
/** The sheet opens down to this row, so the pins show above it. */
const PEEK = 1;

/** A topic's places (Shortcuts.tsx), or a search's (Show all on map), pinned all at once: its pins take clicks like tags; the spots
 *  listed too, nearest first, with whether each is open. */
export function ShownPanel({ shown: { q, spots, open } }: { shown: NonNullable<UIState["shown"]> }) {
  const { facts, dining, osm, leaveAt, gps } = ui.get(); // App draws this again on every change
  const [more, setMore] = useState(ROWS);
  const at = routeClock(), listed = open ?? spots, words = useMemo(() => rowWords(spots), [spots]);
  // the hours come in on their own time (facts, dining, osm)
  const [isOpen, known] = useMemo(() => {
    const states = spots.map((x) => spotOpen(x, at).state);
    return [spots.filter((_, i) => states[i] === "open"), states.some((x) => x !== "unknown")];
  }, [spots, facts, dining, osm, leaveAt]);
  return (
    <VStack gap={2}>
      <VStack gap={2} data-peek>
        <Header title={titleOf(q)} sub={`${spots.length} ${gps.fixed ? "found · nearest first" : "found · distances from the map's centre"}`} onClose={actions.clearShown} />
        {known && <HStack>
          <ToggleButton size={size} label="Open now" className="ui-filter" icon={<Clock size={16} />} pressedIcon={<Check size={16} />} isPressed={!!open} onPressedChange={(on) => (setMore(ROWS), actions.showOpen(on ? isOpen : null))}>{`Open now · ${isOpen.length}`}</ToggleButton>
        </HStack>}
      </VStack>
      <List density="compact">
        {listed.slice(0, more).map((x, i) => {
          const own = spotOpen(x, at), hours = "kind" in x ? own : { ...own, building: false }; // a washroom has no hours but its building's
          return <SpotItem key={spotKey(x)} r={x} {...words(x)} data-peek={i === Math.min(PEEK, listed.length - 1) ? "open" : undefined}
            status={hours.state !== "unknown" && <OpenNow open={hours} at={at} />} onPick={() => (notePlaces([x]), actions.pickRoom(x))} />;
        })}
      </List>
      {!listed.length && <Text color="secondary" data-peek="open">None is open now.</Text>}
      {listed.length > more && <Button size={size} label={`Show more (${listed.length - more})`} onClick={() => setMore(more + ROWS)} />}
    </VStack>
  );
}
