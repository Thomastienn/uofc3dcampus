// A place's facts on its panel, icon first: whether it is open, and for a room (data/room_facts.json, bake.ts) its type and how
// many it fits. Under the buttons, a general-assignment classroom's Classroom Search Tool fields as Details. Nothing when there are none.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { BookOpen, Briefcase, DoorClosed, DoorOpen, FlaskConical, Hammer, LayoutGrid, MessagesSquare, Monitor, Music, Palette, Presentation, Sofa, Users, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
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
      <Icon size={16} color={color} aria-hidden className="ui-fact-icon" />
      <Text hasTabularNumbers><Text weight="semibold">{bold}</Text>{rest && <Text color="secondary">{` ${rest}`}</Text>}</Text>
    </HStack>
  );
}

/** All there is to know before picking a button: open or closed, what the room is, how many it fits. */
export function PlaceFacts({ place }: { place: Spot }) {
  const now = routeClock(), at = openAt(place, now), open = openParts(at, now), f = useFacts("kind" in place ? null : place);
  const type = f && typeLabel(f), seats = f && capacity(f);
  /** The day an outlet's own hours were read, once that is long ago. */
  const read = ui.get().dining?.fetched, old = !at.building && read && isOld(read, LIMIT.dining) ? readOn(read) : null;
  // not in a special period (Block Week): the open line beside it is then not the regular hours that changed
  const outlet = outletOf(place), week = outlet && scheduleOn(outlet.location.aemAttributes.hoursOfOperation.schedule, ymd(now));
  const change = outlet?.changed && week?.type === "standard" && newHours(outlet.changed.date, scheduleWeek(week), scheduleWeek(outlet.changed.was));
  if (!open && !type && !seats) return null;
  return (
    <VStack gap={2}>
      {open && (
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Fact icon={open.open ? DoorOpen : DoorClosed} color={`var(--color-icon-${open.open ? "success" : "error"})`} bold={open.state} rest={open.when && (open.open ? open.when : `· ${open.when}`)} />
          <NewHours changes={change ? [change] : []} />
        </HStack>
      )}
      {open && old && <Text type="supporting">{`Hours ${old}. They may have changed`}</Text>}
      {(type || seats) && (
        <HStack gap={4} wrap="wrap">
          {type && <Fact icon={ICONS.find(([re]) => re.test(type))?.[1] ?? LayoutGrid} bold={type} />}
          {seats && <Fact icon={Users} bold={`Fits ${seats}`} />}
        </HStack>
      )}
    </VStack>
  );
}

export function RoomDetails({ room }: { room: RoomRef }) {
  const c = useFacts(room)?.classroom;
  if (!c) return null;
  return (
    <VStack gap={3}>
      <Divider />
      <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">Details</Text>}>
        <VStack gap={3} paddingBlock={2}>
          {classroomRows(c).map(([group, rows]) => (
            <VStack key={group} gap={1}>
              <Text weight="semibold">{group}</Text>
              {rows.map(([label, value]) => <Text key={label}><Text color="secondary">{`${label}: `}</Text>{value}</Text>)}
            </VStack>
          ))}
          {c.url && <Link href={c.url} isExternalLink>Photos on the Classroom Search Tool</Link>}
        </VStack>
      </Collapsible>
    </VStack>
  );
}
