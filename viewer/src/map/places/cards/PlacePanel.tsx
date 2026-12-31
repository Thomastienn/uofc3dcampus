// The card of a place or room picked in search or on the map: what can be done with it, then what is known about it.
import { Button } from "@astryxdesign/core/Button";
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowLeft, MapPinCheck, Navigation, PersonStanding, Plus, SquareParking, Waypoints } from "lucide-react";
import { BookSection } from "../../../booking/BookSection";
import { placeQuery } from "../../../camera/link";
import { OsmDetails, OsmMore } from "../../../campus/facts/OsmDetails";
import { PlaceSources } from "../../../campus/facts/PlaceSources";
import { PlaceFacts, Recreation, RoomDetails, RoomPhotos } from "../../../campus/facts/RoomFacts";
import { readOn } from "../../../campus/facts/sources";
import { MAIN } from "../../../campus/sites";
import { NotesFold } from "../../../notes/NotesFold";
import { PlaceNotices } from "../../../notices/NoticesPanel";
import { PlaceFindings } from "../../../findings/FindingGroups";
import { reach } from "../../../route/reach/live";
import { SheetButton } from "../../../route/sheet/SheetButton";
import { ActionRow } from "../../../ui/card/ActionRow";
import { Header, size } from "../../../ui/Header";
import { actions, spotKey, spotName, ui, type Spot, type UIState } from "../../../ui/store";
import { closedAt } from "../closedAreas";
import { lotOf } from "../parking/parking";
import { LotDetails, LotFacts } from "../parking/ParkingPanel";
import { heardLongAgo } from "../places";
import { exactSpot } from "../poi";
import { LockerFacts, LockerRules } from "./LockerFacts";
import { spotSub } from "./SpotItem";

/** onBack: picked while a route is on, so Directions keeps the route's start. onReturn: to the card it was opened from. */
export function PlacePanel({ place, parking, onDirections, onPark, onSheet, onAdd, onBack, onReturn }: { place: Spot; parking?: UIState["parking"]; onDirections: () => void; onPark?: () => void; onSheet?: () => void; onAdd?: () => void; onBack?: () => void; onReturn?: () => void }) {
  const { canExplore, campus, drone, credits } = ui.get();
  const read = "kind" in place && credits.find((c) => c.what === place.credit)?.read;
  const seen = "kind" in place && place.kind === "closed" && closedAt(place.x, place.z)?.seen;
  const service = "kind" in place ? place.service : undefined, tip = "kind" in place ? place.tip : undefined, heard = tip?.heard && credits.find((c) => c.what === tip.source)?.source;
  const lot = "kind" in place && place.kind === "lot" ? lotOf(parking ?? null, place) : undefined;
  return (
    <VStack gap={4}>
      <Header title={spotName(place)} sub={lot?.kinds.length ? "Parking" : spotSub(place)} back={onReturn} onClose={actions.clearPlace} share={placeQuery(place)} />
      <VStack gap={3} data-peek="open">
        {"kind" in place && place.kind === "closed" ? <>
          <Text>Routes go around this area, unless there is no other way.</Text>
          <Text type="supporting" color="secondary">{`Listed on the university’s map${read ? `, ${readOn(read)}` : ""}. It gives no end date.${seen ? ` The edge drawn is the fence as an aerial photo of ${seen} shows it.` : ""} The building site drawn on the map is a typical one, not how this one looks.`}</Text>
          {onBack && <Button size={size} label="Back to route" variant="secondary" width="100%" icon={<ArrowLeft size={16} />} onClick={onBack} />}
        </> : <ActionRow actions={[
          { label: onBack ? "Go here" : "Directions", hint: onBack ? "Route here instead" : undefined, icon: Navigation, onClick: onDirections },
          onAdd && { label: "Add stop", icon: Plus, onClick: onAdd },
          !onBack && canExplore && !drone && campus === MAIN && { label: "3D view", hint: "Walk here in 3D", icon: PersonStanding, onClick: () => actions.setExplore(true) },
          !!onPark && !!parking && !("kind" in place && place.kind === "lot") && { label: "Parking", hint: "Find parking", icon: SquareParking, onClick: onPark },
          exactSpot(place) && { label: "I'm here", hint: "Set your position to this place", icon: MapPinCheck, onClick: () => actions.imHere(place) },
          !onBack && !("kind" in place && place.within && !place.floorId) && { label: "Reach", hint: "See how far you can walk from here", icon: Waypoints, onClick: () => reach.open(place) },
          onBack && !onReturn && { label: "Back", hint: "Back to route", icon: ArrowLeft, onClick: onBack },
        ]} />}
        {tip && <VStack gap={0}>
          <Text>{tip.text}</Text>
          {heard && <Text type="supporting" color="secondary">{`${heard}. We have not checked it${heardLongAgo(tip.heard!) ? ", and it is over 2 years old, so it may have changed" : ""}.`}</Text>}
        </VStack>}
        <PlaceFacts place={place} />
        <LockerFacts place={place} />
        {service && <VStack gap={2}>
          {service.lines.map((x) => <Text key={x}>{x}</Text>)}
          <HStack gap={2} wrap="wrap">{service.links.map((l) => <Button key={l.url} size={size} variant="secondary" label={l.label} href={l.url} {...(l.url.startsWith("http") && { target: "_blank", rel: "noreferrer" })} />)}</HStack>
        </VStack>}
        <PlaceNotices place={place} />
        {onSheet && !("kind" in place) && <SheetButton onClick={onSheet} />}
      </VStack>
      {lot && <LotFacts lot={lot} p={parking!} />}
      <OsmDetails place={place} />
      <BookSection place={place} />
      {!("kind" in place) && <RoomPhotos room={place} />}
      <CollapsibleGroup key={spotKey(place)} hasDividers density={size === "lg" ? "spacious" : "balanced"}>
        <NotesFold of={place} />
        <Recreation place={place} />
        <LockerRules place={place} />
        {lot && <LotDetails lot={lot} p={parking!} />}
        {!("kind" in place) && <RoomDetails room={place} />}
        <OsmMore place={place} />
        <PlaceFindings place={place} />
        <PlaceSources place={place} />
      </CollapsibleGroup>
    </VStack>
  );
}
