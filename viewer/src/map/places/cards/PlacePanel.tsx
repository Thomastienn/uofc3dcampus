// The card of a place or room picked in search or on the map: what can be done with it, then what is known about it.
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowLeft, MapPinCheck, Navigation, PersonStanding, Plus, SquareParking, Waypoints } from "lucide-react";
import { BookSection } from "../../../booking/BookSection";
import { placeQuery } from "../../../camera/link";
import { OsmDetails } from "../../../campus/facts/OsmDetails";
import { PlaceSources } from "../../../campus/facts/PlaceSources";
import { PlaceFacts, RoomDetails } from "../../../campus/facts/RoomFacts";
import { MAIN } from "../../../campus/sites";
import { PlaceFindings } from "../../../findings/FindingGroups";
import { reach } from "../../../route/reach/live";
import { ActionRow } from "../../../ui/card/ActionRow";
import { Header } from "../../../ui/Header";
import { actions, spotName, ui, type Spot, type UIState } from "../../../ui/store";
import { lotOf } from "../parking/parking";
import { LotFacts } from "../parking/ParkingPanel";
import { exactSpot } from "../poi";
import { spotSub } from "./SpotItem";

/** onBack: picked while a route is on, so Directions keeps the route's start. */
export function PlacePanel({ place, parking, onDirections, onPark, onAdd, onBack }: { place: Spot; parking?: UIState["parking"]; onDirections: () => void; onPark?: () => void; onAdd?: () => void; onBack?: () => void }) {
  const { canExplore, campus, drone } = ui.get();
  const lot = "kind" in place && place.kind === "lot" ? lotOf(parking ?? null, place) : undefined;
  return (
    <VStack gap={4}>
      <Header title={spotName(place)} sub={lot?.kinds.length ? "Parking" : spotSub(place)} onClose={actions.clearPlace} share={placeQuery(place)} />
      <VStack gap={4} data-peek="open">
        <ActionRow actions={[
          { label: onBack ? "Go here" : "Directions", hint: onBack ? "Route here instead" : undefined, icon: Navigation, onClick: onDirections },
          onAdd && { label: "Add stop", icon: Plus, onClick: onAdd },
          !onBack && canExplore && !drone && campus === MAIN && { label: "3D view", hint: "Walk here in 3D", icon: PersonStanding, onClick: () => actions.setExplore(true) },
          !!onPark && !!parking && !("kind" in place && place.kind === "lot") && { label: "Parking", hint: "Find parking", icon: SquareParking, onClick: onPark },
          exactSpot(place) && { label: "I'm here", hint: "Set your position to this place", icon: MapPinCheck, onClick: () => actions.imHere(place) },
          !onBack && !("kind" in place && place.within && !place.floorId) && { label: "Reach", hint: "See how far you can walk from here", icon: Waypoints, onClick: () => reach.open(place) },
          onBack && { label: "Back", hint: "Back to route", icon: ArrowLeft, onClick: onBack },
        ]} />
        <PlaceFacts place={place} />
      </VStack>
      <OsmDetails place={place} />
      {!("kind" in place) && <RoomDetails room={place} />}
      <BookSection place={place} />
      {lot && <LotFacts lot={lot} p={parking!} />}
      <PlaceFindings place={place} />
      <PlaceSources place={place} />
    </VStack>
  );
}
