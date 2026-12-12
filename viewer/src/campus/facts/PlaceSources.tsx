// The Sources line of a place's, room's or car park's card: gathers what the card was made from for placeSources.ts.
import { useBookable } from "../../booking/BookSection";
import { lotOf, lotSources } from "../../map/places/parking";
import { openAt, routeClock, ui, type Spot } from "../../ui/store";
import { placeSources } from "./placeSources";
import { useFacts } from "./RoomFacts";
import { Sources } from "./Sources";

export function PlaceSources({ place }: { place: Spot }) {
  const { credits, facts, dining, parking } = ui.get(), bookable = useBookable(), room = useFacts("kind" in place ? null : place);
  const lot = "kind" in place && place.kind === "lot" && lotOf(parking, place);
  return <Sources list={lot ? lotSources(lot, parking!) : placeSources(place, { credits, facts, dining, bookable, room, open: openAt(place, routeClock()) })} />;
}
