// A place's opening status and room capacity, a gym's times, and the Classroom Search Tool details grouped by topic.
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Accessibility, Armchair, BookOpen, Briefcase, Camera, Check, CircleHelp, ClipboardList, ExternalLink, FlaskConical, Hammer, Info, Lamp, LayoutGrid, MessagesSquare, Monitor, Music, Palette, Presentation, Projector, Sofa, Users, X, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { DropInTimes } from "../../recreation/DropIns";
import { holdsSay } from "../../map/places/places";
import { bookedAt, examRoom, SEATING } from "../../recreation/exams";
import { useRecreation } from "../../recreation/live";
import { dropInPlace, dropIns } from "../../recreation/sessions";
import { Disc, type Hue } from "../../ui/card/Disc";
import { Fold } from "../../ui/card/Fold";
import type { RoomRef, Spot } from "../../ui/store";
import { loadRoomFacts, roomFile } from "./facts";
import { roomHint } from "./hints";
import { routeClock } from "./hours/spotHours";
import { PlaceHours } from "./PlaceHours";
import { capacity, classroomRows, point, typeLabel, type RoomFacts as Facts } from "./roomFacts";

void loadRoomFacts(); // with the app, not the first panel: facts coming in late would push its buttons from under a finger

/** The room's facts, at once when the file is already here. */
export function useFacts(room: RoomRef | null): Facts | undefined {
  const [file, setFile] = useState(roomFile);
  useEffect(() => void loadRoomFacts().then(setFile), []);
  return room ? file?.rooms[`${room.b} ${room.room.toUpperCase()}`] : undefined;
}

/** A room type's icon, first match; types are open-ended, so anything else gets the plain one. */
const ICONS: [RegExp, LucideIcon][] = [
  [/computer|multimedia/i, Monitor], [/lab/i, FlaskConical], [/class|lecture|theatre/i, Presentation], [/seminar|meeting|conference/i, MessagesSquare],
  [/music/i, Music], [/studio/i, Palette], [/lounge/i, Sofa], [/reading/i, BookOpen], [/workshop/i, Hammer], [/department/i, Briefcase],
];

/** One fact: its icon and what matters. */
const Fact = ({ icon: Icon, bold }: { icon: LucideIcon; bold: string }) => (
  <HStack gap={2} vAlign="start">
    <Icon size={18} aria-hidden className="ui-fact-icon" />
    <Text weight="semibold" hasTabularNumbers>{bold}</Text>
  </HStack>
);

/** All there is to know before picking a button: open or closed, what the room is, how many it fits. */
export function PlaceFacts({ place }: { place: Spot }) {
  const now = routeClock(), f = useFacts("kind" in place ? null : place), type = f && typeLabel(f), seats = f && capacity(f);
  const holds = "kind" in place && place.holds && holdsSay(place.holds);
  return <>
    <PlaceHours place={place} at={now} />
    {holds && (
      <VStack gap={0}>
        <Fact icon={Users} bold={holds.most} />
        <Text hasTabularNumbers>{holds.each}</Text>
        <Text type="supporting" color="secondary">{holds.from}</Text>
      </VStack>
    )}
    {(type || seats) && (
      <HStack gap={4} wrap="wrap">
        {type && <Fact icon={ICONS.find(([re]) => re.test(type))?.[1] ?? LayoutGrid} bold={type} />}
        {seats && <Fact icon={Users} bold={/class|lecture|theatre|seminar/i.test(type ?? "") ? `${seats} seats` : `Fits ${seats}`} />}
      </HStack>
    )}
  </>;
}

/** A gym's, pool's or rink's drop-in times and exam bookings, as closed sections of its card. */
export function Recreation({ place }: { place: Spot }) {
  const now = routeClock(), gym = examRoom(place), active = dropInPlace(place), rec = useRecreation(!!gym || !!active);
  const booked = gym && bookedAt(rec, gym, now), drop = active && dropIns(rec, active, now);
  return <>
    {drop && <DropInTimes drop={drop} />}
    {gym && (
      <Fold defaultIsOpen={false} icon={ClipboardList} hue="red" title={booked ? "Booked for exams" : "Exams here"} hint={booked ? booked.replace("· ", "") : SEATING.split(". ")[0]}>
        <Text>{SEATING}</Text>
      </Fold>
    )}
  </>;
}

/** How each group of a classroom's rows (roomFacts.ts) looks as a section. */
const TOPICS: Record<string, { title: string; icon: LucideIcon; hue: Hue }> = {
  Seating: { title: "Seating", icon: Armchair, hue: "purple" }, Teaching: { title: "Teaching equipment", icon: Projector, hue: "blue" },
  Room: { title: "Room features", icon: Lamp, hue: "orange" }, Access: { title: "Accessibility and entrances", icon: Accessibility, hue: "teal" },
};

/** What the list says of a thing: it is there, not certain, or not there, in that order. */
const MARKS: { has: boolean | null; icon: LucideIcon; name: string }[] = [
  { has: true, icon: Check, name: "Yes" }, { has: null, icon: CircleHelp, name: "Not certain" }, { has: false, icon: X, name: "No" },
];

/** One group of a classroom's rows: what it is described as, then what is there, apart from what is not. */
function Points({ rows }: { rows: [string, string][] }) {
  const points = rows.map(point), words = points.filter((p) => p.has === undefined);
  return (
    <VStack gap={4}>
      {!!words.length && (
        <MetadataList label={{ position: "start", width: "44%" }}>
          {words.map((p) => <MetadataListItem key={p.say} label={p.say}>{p.more}</MetadataListItem>)}
        </MetadataList>
      )}
      {MARKS.map(({ has, icon: Icon, name }) => {
        const some = points.filter((p) => p.has === has);
        return !!some.length && (
          <Grid key={name} columns={2} columnGap={4} rowGap={2} role="list">
            {some.map(({ say, more }) => (
              <HStack key={say} gap={2} vAlign="start" role="listitem">
                <Icon size={18} role="img" aria-label={name} className="ui-fact-icon" />
                <StackItem size="fill"><Text color={has ? undefined : "secondary"} hasTabularNumbers>{say}{more && <Text type="inherit" color="secondary">{` · ${more}`}</Text>}</Text></StackItem>
              </HStack>
            ))}
          </Grid>
        );
      })}
    </VStack>
  );
}

/** The Classroom Search Tool's details of a room and its photo page, as sections of its card. */
export function RoomDetails({ room }: { room: RoomRef }) {
  const c = useFacts(room)?.classroom;
  if (!c) return null;
  return <>
    {classroomRows(c).map(([group, rows]) => {
      const { title, icon, hue } = TOPICS[group] ?? { title: "Other details", icon: Info };
      return (
        <Fold key={group} value={group} icon={icon} hue={hue} title={title} hint={roomHint(rows)}>
          <Points rows={rows} />
        </Fold>
      );
    })}
  </>;
}

/** The room's page with its photos, on the university's site. */
export function RoomPhotos({ room }: { room: RoomRef }) {
  const url = useFacts(room)?.classroom?.url;
  return url ? (
    <List edge="flush">
      <ListItem style={{ gap: "var(--spacing-3)" }} label={<Text weight="semibold">Classroom photos</Text>} description="On ucalgary.ca" startContent={<Disc icon={Camera} hue="pink" />}
        endContent={<ExternalLink size={16} aria-hidden />} href={url} target="_blank" rel="noopener noreferrer" />
    </List>
  ) : null;
}
