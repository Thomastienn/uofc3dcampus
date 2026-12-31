// Clubs as rows of a list, a name and its room, each opening to what the club does in its own words, its tables at Clubs Week, its coming events and its page.
import { Button } from "@astryxdesign/core/Button";
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { Briefcase, Dices, Flame, Globe, GraduationCap, HeartHandshake, Landmark, Leaf, MapPin, Sigma, Users, Volleyball, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { clock } from "../events/around";
import { groupDates, joinFeeds, loadEvents, placeText, timeText, type Listed } from "../events/events";
import { same } from "../events/locate";
import { noticeDay } from "../notices/NoticesPanel";
import { Disc, type Hue } from "../ui/card/Disc";
import { size } from "../ui/Header";
import { actions, ui, type PoiRef } from "../ui/store";
import { atWeek, roomText, type Club } from "./list";

interface Look { label: string; icon: LucideIcon; hue?: Hue }
/** What each category of the list is called under its icon; a new one keeps its own words. */
const LOOK: Record<string, Look> = {
  "Academic": { label: "Academic", icon: GraduationCap, hue: "blue" }, "Activism / Service": { label: "Service", icon: HeartHandshake, hue: "cyan" },
  "Cultural / Ethnic": { label: "Culture", icon: Globe, hue: "orange" }, "Greek Letter Association": { label: "Greek letter", icon: Sigma, hue: "pink" },
  "Haskayne": { label: "Haskayne", icon: Briefcase, hue: "blue" }, "Interest / Hobby": { label: "Hobbies", icon: Dices, hue: "red" },
  "Political / Ideological": { label: "Politics", icon: Landmark }, "Religious / Spiritual": { label: "Religion", icon: Flame, hue: "purple" },
  "Sports / Outdoors": { label: "Sports", icon: Volleyball, hue: "teal" }, "Sustainability": { label: "Sustainability", icon: Leaf, hue: "green" },
};
export const lookOf = (kind = "Student club"): Look => LOOK[kind] ?? { label: kind, icon: Users };

/** A club, or a room of a group that is on no list of clubs. label: what tells it from the others (list.ts shortName). */
export interface Row extends Partial<Club> { name: string; label: string; room?: PoiRef }
/** Events shown of one club; What's on has the rest. */
const EVENTS = 3;

function Detail({ club, onEvent }: { club: Row; onEvent: (e: Listed) => void }) {
  const [events, setEvents] = useState<Listed[]>([]), { name, about, kinds, page, tables, room } = club, now = clock();
  useEffect(() => {
    let on = true;
    void loadEvents().then((store) => on && setEvents(groupDates(joinFeeds(store, ui.get().buildings, now).filter((e) => same(e.host, name))).slice(0, EVENTS)));
    return () => void (on = false);
  }, [name]);
  return (
    <VStack gap={2}>
      {about && <Text>“{about}”</Text>}
      <Text type="supporting">{page ? [about && "The club’s own words", kinds?.join(", ")].filter(Boolean).join(" · ") || "The Students’ Union’s list does not say what it does." : "Not on the Students’ Union’s list of clubs."}</Text>
      {atWeek(tables, noticeDay()).map((line) => <Text key={line}>{line}</Text>)}
      {!!events.length && (
        <List density="balanced" edge="flush" header={<Heading level={4}>Coming events</Heading>}>
          {events.map((e) => <ListItem key={`${e.feed}/${e.start}/${e.title}`} label={e.title} description={`${timeText(e, now)} · ${placeText(e)}`} onClick={() => onEvent(e)} />)}
        </List>
      )}
      {room && <Button size={size} label={`Show ${roomText(room) || "its place"} on the map`} icon={<MapPin size={18} />} onClick={() => actions.pickRoom(room)} />}
      {page && <Link href={page} isExternalLink>Its page on ClubHub</Link>}
    </VStack>
  );
}

/** mixed: of several categories, so each has the icon of its first. first: the club open at first; peek: the row the sheet opens down to, so the map shows above it. */
export function ClubRows({ rows, title, mixed, first, peek = -1, onEvent }: { rows: Row[]; title?: string; mixed?: boolean; first?: string; peek?: number; onEvent: (e: Listed) => void }) {
  const [open, setOpen] = useState(first ?? ""), today = noticeDay();
  useEffect(() => { if (first) setOpen(first); }, [first]);
  return (
    <VStack gap={1}>
      {title && <Heading level={3}>{title}</Heading>}
      <CollapsibleGroup density="balanced" value={open} onChange={(v) => setOpen(String(v))}>
        {rows.map((c, i) => {
          const { icon, hue } = lookOf(c.kinds?.[0]), table = atWeek(c.tables, today)[0];
          return (
            <Collapsible key={c.name} value={c.name} trigger={
              <HStack gap={3} vAlign="center" className="ui-fold" data-peek={i === Math.min(peek, rows.length - 1) ? "open" : undefined}>
                {mixed && <Disc icon={icon} hue={hue} />}
                <StackItem size="fill"><VStack gap={0}><Text maxLines={2}>{c.label}</Text>{table && <Text type="supporting" color="secondary" maxLines={1}>{table}</Text>}</VStack></StackItem>
                {c.room && <Token size="sm" label={roomText(c.room)} style={{ flexShrink: 0 }} />}
              </HStack>
            }>
              {/* only the open one: each reads the events */}
              {open === c.name && <Detail club={c} onEvent={onEvent} />}
            </Collapsible>
          );
        })}
      </CollapsibleGroup>
    </VStack>
  );
}
