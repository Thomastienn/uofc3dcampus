// The card of a place or room picked in search or on the map: what can be done with it, then what is known about it.
import { Button } from "@astryxdesign/core/Button";
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowLeft, Box, Camera, ExternalLink, Mail, MapPinCheck, Navigation, Plus, Printer, SquareParking, Waypoints } from "lucide-react";
import { BookSection } from "../../../booking/BookSection";
import { placeQuery } from "../../../camera/link";
import { OsmLines, PlaceMore } from "../../../campus/facts/OsmDetails";
import { routeClock } from "../../../campus/facts/hours/spotHours";
import { PlaceHours } from "../../../campus/facts/PlaceHours";
import { Recreation, RoomDetails, RoomLine, useFacts } from "../../../campus/facts/RoomFacts";
import { readOn } from "../../../campus/facts/sources";
import { MAIN } from "../../../campus/sites";
import { NotesFold, useAsked } from "../../../notes/NotesFold";
import { PlaceNotices } from "../../../notices/NoticesPanel";
import { reach } from "../../../route/reach/live";
import { ActionRow } from "../../../ui/card/ActionRow";
import { Header, size } from "../../../ui/Header";
import { actions, spotKey, spotName, ui, type Spot, type UIState } from "../../../ui/store";
import { lotOf } from "../parking/parking";
import { LotLines, LotState } from "../parking/ParkingPanel";
import { heardLongAgo, whatWhere } from "../places";
import { exactSpot } from "../poi";
import { cutAway } from "./cutAway";
import { LockerLines, useRent } from "./LockerFacts";
import { PrinterLines, usePrinters } from "./PrinterFacts";
import { spotSub } from "./SpotItem";

/** Where the Students' Union rents its lockers. */
const RENT = "https://my.ucalgary.ca/";
/** As many actions as a phone's width shows in one row; the rest are in the menu. */
const ACTS = 5;

/** onBack: picked while a route is on, so Directions keeps the route's start. onReturn: to the card it was opened from. */
export function PlacePanel({ place, parking, onDirections, onPark, onSheet, onAdd, onBack, onReturn }: { place: Spot; parking?: UIState["parking"]; onDirections: () => void; onPark?: () => void; onSheet?: () => void; onAdd?: () => void; onBack?: () => void; onReturn?: () => void }) {
  const { canExplore, campus, drone, credits, graphics, gps } = ui.get(), kind = "kind" in place ? place.kind : "room";
  const read = "kind" in place && credits.find((c) => c.what === place.credit)?.read;
  const tip = "kind" in place ? place.tip : undefined, heard = tip?.heard && credits.find((c) => c.what === tip.source)?.source;
  const lot = "kind" in place && kind === "lot" ? lotOf(parking ?? null, place) : undefined;
  const photos = useFacts("kind" in place ? null : place)?.classroom?.url;
  // how far it is only from the user's own position: search often measures from the map's middle. A loop's is its own length
  const { sub: said, away, from } = cutAway(spotSub(place)), line = kind === "loop" ? spotSub(place) : [said, gps.fixed && !from && away].filter(Boolean).join(" · ");
  // a locker bank and a printer are named by where they are: "Lockers (Mathematical Sciences, main floor)"
  const [title, sub = lot?.kinds.length ? "Parking" : line] = ("kind" in place && whatWhere(place)) || [spotName(place)];
  const service = "kind" in place ? place.service : undefined, rent = useRent(place), printers = usePrinters(place), asked = useAsked(place), density = size === "lg" ? "spacious" : "balanced";
  const acts = [
    { label: onBack ? "Go here" : "Directions", hint: onBack ? "Route here instead" : undefined, icon: Navigation, onClick: onDirections },
    onAdd && { label: "Add stop", icon: Plus, onClick: onAdd },
    !onBack && canExplore && !drone && campus === MAIN && { label: "3D view", hint: "Walk here in 3D", icon: Box, onClick: () => actions.setExplore(true) },
    !onBack && !!photos && { label: "Photos", hint: "Photos of this room on ucalgary.ca", icon: Camera, href: photos },
    !onBack && rent && { label: "Rent", hint: "Rent one on my.ucalgary.ca", icon: ExternalLink, href: RENT },
    !onBack && !!printers && { label: "Email file", hint: "Email a file to print", icon: Mail, href: `mailto:${printers.email}` },
    !!onPark && !!parking && kind !== "lot" && { label: "Parking", hint: "Find parking", icon: SquareParking, onClick: onPark },
    exactSpot(place) && { label: "I'm here", hint: "Set your position to this place", icon: MapPinCheck, onClick: () => actions.imHere(place) },
    onBack && !onReturn && { label: "Back", hint: "Back to route", icon: ArrowLeft, onClick: onBack },
    !onBack && !("kind" in place && place.within && !place.floorId) && { label: "Reach", hint: "See how far you can walk from here", icon: Waypoints, onClick: () => reach.open(place) },
  ].filter((a) => !!a);
  return (
    <VStack gap={4}>
      <Header title={title} sub={sub} back={onReturn} onClose={actions.clearPlace} share={placeQuery(place)} more={kind === "closed" ? [] : [
        ...acts.slice(ACTS).map(({ label, hint = label, icon, onClick }) => onClick && { label: hint, icon, onClick }),
        !!onBack && !!photos && { label: "Photos", icon: Camera, onClick: () => void window.open(photos, "_blank", "noopener") },
        !!onBack && rent && { label: "Rent a locker", icon: ExternalLink, onClick: () => void window.open(RENT, "_blank", "noopener") },
        onSheet && kind === "room" && { label: "Print directions", icon: Printer, onClick: onSheet },
      ]} />
      <VStack gap={3} data-peek="open">
        {kind === "closed" ? <>
          <Text>Routes go around this area, unless there is no other way.</Text>
          <Text type="supporting" color="secondary">{`The university’s map gives no end date${read ? ` (${readOn(read)})` : ""}.${graphics.scenery ? " The building site drawn here is a typical one, not how this one looks." : ""}`}</Text>
          {onBack && <Button size={size} label="Back to route" variant="secondary" width="100%" icon={<ArrowLeft size={16} />} onClick={onBack} />}
        </> : <ActionRow actions={acts.slice(0, ACTS)} />}
        {tip && <VStack gap={0}>
          <Text>{tip.text}</Text>
          {heard && <Text type="supporting" color="secondary">{`${heard}. We have not checked it${heardLongAgo(tip.heard!) ? ", and it is over 2 years old, so it may have changed" : ""}.`}</Text>}
        </VStack>}
        <PlaceHours place={place} at={routeClock()} />
        {lot && <LotState lot={lot} p={parking!} />}
        {service && <VStack gap={2}>
          {service.lines.map((x) => <Text key={x}>{x}</Text>)}
          <HStack gap={2} wrap="wrap">{service.links.map((l) => <Button key={l.url} size={size} variant="secondary" label={l.label} href={l.url} {...(l.url.startsWith("http") && { target: "_blank", rel: "noreferrer" })} />)}</HStack>
        </VStack>}
        <PlaceNotices place={place} />
      </VStack>
      {asked && <CollapsibleGroup density={density}><NotesFold of={place} /></CollapsibleGroup>}
      <BookSection place={place} />
      <CollapsibleGroup key={spotKey(place)} hasDividers density={density}>
        <RoomLine place={place} />
        <OsmLines place={place} />
        <Recreation place={place} />
        <LockerLines place={place} />
        <PrinterLines place={place} />
        {lot && <LotLines lot={lot} p={parking!} />}
        {!("kind" in place) && <RoomDetails room={place} />}
        {!asked && <NotesFold of={place} />}
        <PlaceMore place={place} />
      </CollapsibleGroup>
    </VStack>
  );
}
