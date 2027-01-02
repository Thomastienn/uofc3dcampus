// The Sources line of a place's, room's or car park's card: gathers what the card was made from for placeSources.ts.
import { useBookable } from "../../booking/BookSection";
import { useLibraryHours } from "../../libraryhours/LibraryToday";
import { isLibrary } from "../../libraryhours/map";
import { closedAt } from "../../map/places/closedAreas";
import { useLockers } from "../../map/places/cards/LockerFacts";
import { usePrinters } from "../../map/places/cards/PrinterFacts";
import { lotOf, lotSources } from "../../map/places/parking/parking";
import { examRoom, examSources } from "../../recreation/exams";
import { useRecreation } from "../../recreation/live";
import { dropInPlace, dropIns, dropInSources } from "../../recreation/sessions";
import { foundSources } from "../../findings/found";
import { foundAt, inHand, useFound } from "../../findings/useFound";
import { buildingOf, spotName, ui, type Spot } from "../../ui/store";
import { mappedHours, openAt, routeClock } from "./hours/spotHours";
import { factOf, osmRow, spotRow } from "./osmFacts";
import { placeSources, row } from "./placeSources";
import { useFacts } from "./RoomFacts";
import { Sources } from "./Sources";

export function PlaceSources({ place }: { place: Spot }) {
  const { credits, facts, dining, parking, academic, osm, year } = ui.get(), bookable = useBookable(), room = useFacts("kind" in place ? null : place);
  useLibraryHours(("kind" in place && !!place.placeId && isLibrary({ placeId: place.placeId })) || isLibrary({ building: buildingOf(place) ?? undefined })); // its live hours are a source once in
  const at = foundAt(place), found = inHand(useFound(at?.file ?? null));
  const lockers = useLockers(place), printers = usePrinters(place), using = [...(lockers?.credits ?? []), ...(printers?.credits ?? [])].filter((c) => !credits.some((x) => x.what === c.what)); // the place's own is a place's credit
  const guess = printers?.spots.find((s) => "kind" in place && s.id === place.placeId)?.guess;
  const gym = examRoom(place), active = dropInPlace(place), rec = useRecreation(!!gym || !!active), drop = active && dropIns(rec, active, routeClock());
  const lot = "kind" in place && place.kind === "lot" && lotOf(parking, place);
  const list = lot ? lotSources(lot, parking!, academic) : placeSources(place, { credits, facts, dining, bookable, room, open: openAt(place, routeClock()) });
  const f = factOf(osm, place), signs = lot ? osm?.lots[lot.name] : undefined;
  const mapped = signs?.length ? osmRow(signs, "Height limit", "fact", "The lowest sign mapped on the way in.") : f && spotRow(f, spotName(place), !("kind" in place), mappedHours(place) !== f.tags.opening_hours);
  const works = credits.find((c) => c.what === "Construction areas"), shut = lot && year === null && closedAt(lot.x, lot.z);
  const fence = "kind" in place && place.kind === "closed" && closedAt(place.x, place.z)?.seen;
  return <Sources list={[...list, ...using.map((c) => row(c)), ...(printers && guess ? [row(printers.credits[0], "Floor", "guess", guess)] : []), ...(works && shut ? [row(works, "Closed for construction")] : []), ...(works && fence ? [row(works, "Edge of the area", "fact", `Drawn along the fence, as an aerial photo of ${fence} shows it.`)] : []), ...(mapped ? [mapped] : []), ...(drop ? dropInSources(drop) : []), ...(gym ? examSources(rec, gym, routeClock()) : []), ...(at ? foundSources(found, [at.key]) : [])]} />;
}
