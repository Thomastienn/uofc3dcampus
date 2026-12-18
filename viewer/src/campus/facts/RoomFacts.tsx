// A place's opening status and room capacity, with the Classroom Search Tool details grouped by topic.
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { BookOpen, Briefcase, CalendarClock, ClipboardList, DoorClosed, DoorOpen, FlaskConical, Hammer, LayoutGrid, MessagesSquare, Monitor, Music, Palette, Presentation, Sofa, Users, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { LibraryToday, useLibraryHours } from "../../libraryhours/LibraryToday";
import { isLibrary } from "../../libraryhours/map";
import { DropInTimes } from "../../recreation/DropIns";
import { bookedAt, examRoom, SEATING } from "../../recreation/exams";
import { useRecreation } from "../../recreation/live";
import { dropInPlace, dropIns } from "../../recreation/sessions";
import { size } from "../../ui/Header";
import { addCredits, openAt, outletOf, routeClock, ui, type RoomRef, type Spot } from "../../ui/store";
import type { Credit } from "../../map/places/amenities";
import { newHours, scheduleWeek } from "./hours/changed";
import { openParts, scheduleOn, ymd } from "./hours/dining";
import { NewHours } from "./hours/NewHours";
import { capacity, classroomRows, typeLabel, type RoomFacts as Facts } from "./roomFacts";
import { isOld, LIMIT, readOn } from "./sources";

interface File { credits: Credit[]; rooms: Record<string, Facts> }

let loading: Promise<File | null> | undefined, loaded: File | null = null;
/** data/room_facts.json, fetched once; null without it. */
export const loadRoomFacts = () =>
  (loading ??= fetch("/room_facts.json").then((r) => r.json() as Promise<File>)
    .then((f) => (addCredits(f.credits), (loaded = f))).catch(() => null));
void loadRoomFacts(); // with the app, not the first panel: facts coming in late would push its buttons from under a finger

/** The room's facts, at once when the file is already here. */
export function useFacts(room: RoomRef | null): Facts | undefined {
  const [file, setFile] = useState(loaded);
  useEffect(() => void loadRoomFacts().then(setFile), []);
  return room ? file?.rooms[`${room.b} ${room.room.toUpperCase()}`] : undefined;
}

/** A room type's icon, first match; types are open-ended, so anything else gets the plain one. */
const ICONS: [RegExp, LucideIcon][] = [
  [/computer|multimedia/i, Monitor], [/lab/i, FlaskConical], [/class|lecture|theatre/i, Presentation], [/seminar|meeting|conference/i, MessagesSquare],
  [/music/i, Music], [/studio/i, Palette], [/lounge/i, Sofa], [/reading/i, BookOpen], [/workshop/i, Hammer], [/department/i, Briefcase],
];

/** One fact: its icon, what matters in bold, the rest grey. */
function Fact({ icon: Icon, color, bold, rest }: { icon: LucideIcon; color?: string; bold: string; rest?: string }) {
  return (
    <HStack gap={2} vAlign="start">
      <Icon size={18} style={color ? { color } : undefined} aria-hidden className="ui-fact-icon" />
      <Text hasTabularNumbers><Text weight="semibold">{bold}</Text>{rest && <Text color="secondary">{` ${rest}`}</Text>}</Text>
    </HStack>
  );
}

/** All there is to know before picking a button: open or closed, what the room is, how many it fits. */
export function PlaceFacts({ place }: { place: Spot }) {
  const library = "kind" in place && place.placeId && isLibrary({ placeId: place.placeId }) ? place.placeId : undefined;
  useLibraryHours(!!library); // the library's own hours come in while its card is up (openAt takes them)
  const now = routeClock(), at = openAt(place, now), open = openParts(at, now), f = useFacts("kind" in place ? null : place);
  const type = f && typeLabel(f), seats = f && capacity(f);
  /** The day an outlet's own hours were read, once that is long ago. */
  const read = ui.get().dining?.fetched, old = !at.building && !at.live && read && isOld(read, LIMIT.dining) ? readOn(read) : null;
  // not in a special period (Block Week): the open line beside it is then not the regular hours that changed
  const outlet = outletOf(place), week = outlet && scheduleOn(outlet.location.aemAttributes.hoursOfOperation.schedule, ymd(now));
  const change = outlet?.changed && week?.type === "standard" && newHours(outlet.changed.date, scheduleWeek(week), scheduleWeek(outlet.changed.was));
  const gym = examRoom(place), active = dropInPlace(place), rec = useRecreation(!!gym || !!active);
  const booked = gym && bookedAt(rec, gym, now), drop = active && dropIns(rec, active, now);
  if (!open && !type && !seats && !gym && !drop) return null;
  return (
    <VStack gap={2}>
      {open && (
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Fact icon={open.open ? DoorOpen : DoorClosed} color={`var(--color-icon-${open.open ? "success" : "error"})`} bold={open.state} rest={open.when && (open.open ? open.when : `· ${open.when}`)} />
          <NewHours changes={change ? [change] : []} />
        </HStack>
      )}
      {open && old && <Text type="supporting">{`Hours ${old}. They may have changed`}</Text>}
      {library && <LibraryToday to={{ placeId: library }} at={now} />}
      {(type || seats) && (
        <HStack gap={4} wrap="wrap">
          {type && <Fact icon={ICONS.find(([re]) => re.test(type))?.[1] ?? LayoutGrid} bold={type} />}
          {seats && <Fact icon={Users} bold={`Capacity ${seats}`} />}
        </HStack>
      )}
      {drop && <Fact icon={CalendarClock} bold={drop.bold} rest={drop.rest} />}
      {drop && <DropInTimes drop={drop} />}
      {booked && <Fact icon={ClipboardList} bold="Booked for exams" rest={booked} />}
      {gym && <Text type="supporting">{SEATING}</Text>}
    </VStack>
  );
}

const TOPICS: Record<string, string> = {
  Teaching: "Teaching equipment", Room: "Room features", Access: "Accessibility and entrances", Other: "Other details",
};

export function RoomDetails({ room }: { room: RoomRef }) {
  const c = useFacts(room)?.classroom;
  if (!c) return null;
  const groups = classroomRows(c);
  if (!groups.length && !c.url) return null;
  return (
    <VStack gap={3}>
      <Divider />
      {c.url && <Link href={c.url} isExternalLink>Classroom photos and details</Link>}
      {!!groups.length && (
        <CollapsibleGroup key={`${room.b} ${room.room}`} hasDividers density={size === "lg" ? "spacious" : "balanced"}>
          {groups.map(([group, rows]) => (
            <Collapsible key={group} value={group} trigger={<Text weight="semibold">{TOPICS[group] ?? group}</Text>}>
              <MetadataList label={{ position: "start", width: "44%" }}>
                {rows.map(([label, value]) => <MetadataListItem key={label} label={label}>{value}</MetadataListItem>)}
              </MetadataList>
            </Collapsible>
          ))}
        </CollapsibleGroup>
      )}
    </VStack>
  );
}
