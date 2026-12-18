// The Sources line of a place's, room's or car park's card: gathers what the card was made from for placeSources.ts.
import { useBookable } from "../../booking/BookSection";
import { examRoom, examSources } from "../../gymexams/exams";
import { useGymExams } from "../../gymexams/live";
import { useLibraryHours } from "../../libraryhours/LibraryToday";
import { isLibrary } from "../../libraryhours/map";
import { lotOf, lotSources } from "../../map/places/parking";
import { openAt, routeClock, ui, type Spot } from "../../ui/store";
import { placeSources } from "./placeSources";
import { useFacts } from "./RoomFacts";
import { Sources } from "./Sources";

export function PlaceSources({ place }: { place: Spot }) {
  const { credits, facts, dining, parking, academic } = ui.get(), bookable = useBookable(), room = useFacts("kind" in place ? null : place);
  useLibraryHours("kind" in place && !!place.placeId && isLibrary({ placeId: place.placeId })); // its live hours are a source once in
  const gym = examRoom(place), exams = useGymExams(!!gym);
  const lot = "kind" in place && place.kind === "lot" && lotOf(parking, place);
  const list = lot ? lotSources(lot, parking!, academic) : placeSources(place, { credits, facts, dining, bookable, room, open: openAt(place, routeClock()) });
  return <Sources list={gym ? [...list, ...examSources(exams, gym, routeClock())] : list} />;
}
