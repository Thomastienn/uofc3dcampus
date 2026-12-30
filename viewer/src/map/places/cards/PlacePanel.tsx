// The card of a place or room picked in search or on the map: what can be done with it, then what is known about it.
import { Button } from "@astryxdesign/core/Button";
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowLeft, Camera, MapPinCheck, Navigation, PersonStanding, Plus, Printer, SquareParking, StickyNote, Waypoints } from "lucide-react";
import { BookSection } from "../../../booking/BookSection";
import { placeQuery } from "../../../camera/link";
import { OsmDetails, PlaceMore } from "../../../campus/facts/OsmDetails";
import { PlaceFacts, Recreation, RoomDetails, useFacts } from "../../../campus/facts/RoomFacts";
import { readOn } from "../../../campus/facts/sources";
import { MAIN } from "../../../campus/sites";
import { keyOf } from "../../../notes/find";
import { notes } from "../../../notes/live";
import { NotesFold } from "../../../notes/NotesFold";
import { PlaceNotices } from "../../../notices/NoticesPanel";
import { reach } from "../../../route/reach/live";
import { ActionRow } from "../../../ui/card/ActionRow";
import { Header, size } from "../../../ui/Header";
import { actions, spotKey, spotName, ui, type Spot, type UIState } from "../../../ui/store";
import { closedAt } from "../closedAreas";
import { lotOf } from "../parking/parking";
import { LotDetails, LotFacts } from "../parking/ParkingPanel";
import { heardLongAgo } from "../places";
import { exactSpot } from "../poi";
import { spotSub } from "./SpotItem";

/** onBack: picked while a route is on, so Directions keeps the route's start. onReturn: to the card it was opened from. */
export function PlacePanel({ place, parking, onDirections, onPark, onSheet, onAdd, onBack, onReturn }: { place: Spot; parking?: UIState["parking"]; onDirections: () => void; onPark?: () => void; onSheet?: () => void; onAdd?: () => void; onBack?: () => void; onReturn?: () => void }) {
  const { canExplore, campus, drone, credits } = ui.get(), kind = "kind" in place ? place.kind : "room";
  const read = "kind" in place && credits.find((c) => c.what === place.credit)?.read;
  const seen = "kind" in place && kind === "closed" && closedAt(place.x, place.z)?.seen;
  const tip = "kind" in place ? place.tip : undefined, heard = tip?.heard && credits.find((c) => c.what === tip.source)?.source;
  const lot = "kind" in place && kind === "lot" ? lotOf(parking ?? null, place) : undefined;
  const photos = useFacts("kind" in place ? null : place)?.classroom?.url;
  return (
    <VStack gap={4}>
      <Header title={spotName(place)} sub={lot?.kinds.length ? "Parking" : spotSub(place)} back={onReturn} onClose={actions.clearPlace} share={placeQuery(place)} more={kind === "closed" ? [] : [
        !!onPark && !!parking && kind !== "lot" && { label: "Parking nearby", icon: SquareParking, onClick: onPark },
        !onBack && !("kind" in place && place.within && !place.floorId) && { label: "How far you can walk", icon: Waypoints, onClick: () => reach.open(place) },
        onSheet && kind === "room" && { label: "Print directions", icon: Printer, onClick: onSheet },
        !!keyOf(place) && { label: "Leave a note", icon: StickyNote, onClick: () => notes.show(place) },
      ]} />
      <VStack gap={3} data-peek="open">
        {kind === "closed" ? <>
          <Text>Routes go around this area, unless there is no other way.</Text>
          <Text type="supporting" color="secondary">{`Listed on the university’s map${read ? `, ${readOn(read)}` : ""}. It gives no end date.${seen ? ` The edge drawn is the fence as an aerial photo of ${seen} shows it.` : ""} The building site drawn on the map is a typical one, not how this one looks.`}</Text>
          {onBack && <Button size={size} label="Back to route" variant="secondary" width="100%" icon={<ArrowLeft size={16} />} onClick={onBack} />}
        </> : <ActionRow actions={[
          { label: onBack ? "Go here" : "Directions", hint: onBack ? "Route here instead" : undefined, icon: Navigation, onClick: onDirections },
          onAdd && { label: "Add stop", icon: Plus, onClick: onAdd },
          !onBack && canExplore && !drone && campus === MAIN && { label: "3D view", hint: "Walk here in 3D", icon: PersonStanding, onClick: () => actions.setExplore(true) },
          !onBack && !!photos && { label: "Photos", hint: "Photos of this room on ucalgary.ca", icon: Camera, href: photos },
          exactSpot(place) && { label: "I'm here", hint: "Set your position to this place", icon: MapPinCheck, onClick: () => actions.imHere(place) },
          onBack && !onReturn && { label: "Back", hint: "Back to route", icon: ArrowLeft, onClick: onBack },
        ]} />}
        {tip && <VStack gap={0}>
          <Text>{tip.text}</Text>
          {heard && <Text type="supporting" color="secondary">{`${heard}. We have not checked it${heardLongAgo(tip.heard!) ? ", and it is over 2 years old, so it may have changed" : ""}.`}</Text>}
        </VStack>}
        <PlaceFacts place={place} />
        <PlaceNotices place={place} />
      </VStack>
      {lot && <LotFacts lot={lot} p={parking!} />}
      <OsmDetails place={place} />
      <BookSection place={place} />
      <CollapsibleGroup key={spotKey(place)} hasDividers density={size === "lg" ? "spacious" : "balanced"}>
        <Recreation place={place} />
        {lot && <LotDetails lot={lot} p={parking!} />}
        {!("kind" in place) && <RoomDetails room={place} />}
        <NotesFold of={place} />
        <PlaceMore place={place} />
      </CollapsibleGroup>
    </VStack>
  );
}
