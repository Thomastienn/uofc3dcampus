import { List } from "@astryxdesign/core/List";
import { VStack } from "@astryxdesign/core/VStack";
import { SpotItem } from "../../map/places/cards/SpotItem";
import { Header } from "../Header";
import { actions, spotKey, type UIState } from "../store";

/** A search pinned all at once (Show all on map): its pins take clicks like tags; every spot listed too, nearest first. */
export function ShownPanel({ shown: { q, spots } }: { shown: NonNullable<UIState["shown"]> }) {
  return (
    <VStack gap={2}>
      <Header title={`“${q}” on map`} sub={`${spots.length} found · tap a pin, or a number to zoom in`} onClose={actions.clearShown} />
      <VStack isScrollable className="ui-results">
        <List density="compact">
          {spots.map((x) => <SpotItem key={spotKey(x)} r={x} onPick={() => actions.pickRoom(x)} />)}
        </List>
      </VStack>
    </VStack>
  );
}
