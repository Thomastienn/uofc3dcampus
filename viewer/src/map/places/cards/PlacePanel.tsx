// The card of a place or room picked in search or on the map: what can be done with it, then what is known about it.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Footprints, MapPinCheck, Navigation, Plus, SquareParking, Waypoints } from "lucide-react";
import { BookSection } from "../../../booking/BookSection";
import { placeQuery } from "../../../camera/link";
import { OsmDetails } from "../../../campus/facts/OsmDetails";
import { PlaceSources } from "../../../campus/facts/PlaceSources";
import { PlaceFacts, RoomDetails } from "../../../campus/facts/RoomFacts";
import { MAIN } from "../../../campus/sites";
import { PlaceFindings } from "../../../findings/FindingGroups";
import { reach } from "../../../route/reach/live";
import { Header, size } from "../../../ui/Header";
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
        <HStack gap={1} wrap="wrap" data-peek>
          <Button size={size} label={onBack ? "Route here instead" : "Directions"} variant="primary" icon={<Navigation size={16} />} onClick={onDirections} />
          {!onBack && canExplore && !drone && campus === MAIN && <Button size={size} label="Explore here"
            icon={<Footprints size={16} />} onClick={() => actions.setExplore(true)} />}
          {onPark && parking && !("kind" in place && place.kind === "lot") && <IconButton size={size} label="Parking" tooltip="Find parking" icon={<SquareParking size={18} />} onClick={onPark} />}
          {exactSpot(place) && <Button size={size} label="I'm here" tooltip="Set your position to this place" icon={<MapPinCheck size={16} />} onClick={() => actions.imHere(place)} />}
          {!onBack && !("kind" in place && place.within && !place.floorId) && <Button size={size} label="Reach map" tooltip="See how far you can walk from here" icon={<Waypoints size={16} />} onClick={() => reach.open(place)} />}
          {onAdd && <Button size={size} label="Add stop" icon={<Plus size={16} />} onClick={onAdd} />}
          {onBack && <Button size={size} label="Back to route" onClick={onBack} />}
        </HStack>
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
