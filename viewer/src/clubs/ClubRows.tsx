// Clubs as rows of a list, each opening to what the club does in its own words, its tables at Clubs Week, its coming events, its room and its page.
import { Button } from "@astryxdesign/core/Button";
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarDays, MapPin, Users, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { clock } from "../events/around";
import { groupDates, joinFeeds, loadEvents, placeText, timeText, type Listed } from "../events/events";
import { same } from "../events/locate";
import { noticeDay } from "../notices/NoticesPanel";
import { Disc, type Hue } from "../ui/card/Disc";
import { Fold } from "../ui/card/Fold";
import { size } from "../ui/Header";
import { actions, ui, type PoiRef } from "../ui/store";
import { atWeek, roomText, type Club } from "./list";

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
          {events.map((e) => <ListItem key={`${e.feed}/${e.start}/${e.title}`} label={e.title} description={`${timeText(e, now)} · ${placeText(e)}`} startContent={<Disc icon={CalendarDays} hue="pink" />} onClick={() => onEvent(e)} />)}
        </List>
      )}
      {room && <Button size={size} label={`Show ${roomText(room) || "its place"} on the map`} icon={<MapPin size={18} />} onClick={() => actions.pickRoom(room)} />}
      {page && <Link href={page} isExternalLink>Its page on ClubHub</Link>}
    </VStack>
  );
}

/** first: the club open at first; peek: the row the sheet opens down to, so the map shows above it. */
export function ClubRows({ rows, title, icon = Users, hue = "pink", first, peek = -1, onEvent }: { rows: Row[]; title?: string; icon?: LucideIcon; hue?: Hue; first?: string; peek?: number; onEvent: (e: Listed) => void }) {
  const [open, setOpen] = useState(first ?? ""), today = noticeDay();
  useEffect(() => { if (first) setOpen(first); }, [first]);
  return (
    <VStack gap={1}>
      {title && <Heading level={3}>{title}</Heading>}
      <CollapsibleGroup hasDividers density="balanced" value={open} onChange={(v) => setOpen(String(v))}>
        {rows.map((c, i) => (
          <Fold key={c.name} value={c.name} icon={icon} hue={hue} title={c.label} hint={atWeek(c.tables, today)[0] ?? (c.about && `“${c.about}”`)}
            end={c.room && <Token size="sm" label={roomText(c.room)} />} data-peek={i === Math.min(peek, rows.length - 1) ? "open" : undefined}>
            {/* only the open one: each reads the events */}
            {open === c.name && <Detail club={c} onEvent={onEvent} />}
          </Fold>
        ))}
      </CollapsibleGroup>
    </VStack>
  );
}
