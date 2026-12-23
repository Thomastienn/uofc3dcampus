// On a course's card, one of its folded sections: its PASS study sessions, each with the way to its room. Outside the
// schedule's term it says so first, with no directions (pass.ts passDay). Its term is its own, not the one picked above it under Schedule.
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { Navigation, Users } from "lucide-react";
import { useMemo } from "react";
import type { AcademicDates } from "../../campus/facts/hours/academic";
import { readOn, type FactSource } from "../../campus/facts/sources";
import { findRoom } from "../../events/place";
import { Fold } from "../../ui/card/Fold";
import { actions, isSpot, type RoomRef } from "../../ui/store";
import { oddTime, passDay, sessionTime, type Pass, type Session } from "./pass";

/** onRoom: where a session's row leads. */
export function PassCard({ pass, sessions, dates, today, onRoom }: { pass: Pass; sessions: Session[]; dates: AcademicDates | null; today: string; onRoom: (r: RoomRef) => void }) {
  const { kind, say } = passDay(pass, dates, today), now = kind === "on" || kind === "off" || kind === "exams";
  return (
    <Fold value="pass" icon={Users} hue="purple" title={`PASS study sessions, ${pass.term}`} hint={say || `${sessions.length} a week, led by students, not classes`}>
      <VStack gap={2} paddingBlock={2}>
        {say && <Text hasTabularNumbers>{`${say} Schedule ${readOn(pass.fetched)}.`}</Text>}
        {kind === "exams" && pass.examReviews && <Link href={pass.examReviews} isExternalLink>Final exam review sessions</Link>}
        {kind === "ended" && <Link href={pass.page} isExternalLink>Look for a newer schedule</Link>}
        <Text type="supporting">{`Group study led by students, not classes${now ? ". Times can change at short notice: check the course's D2L page" : ""}.`}</Text>
        <Sessions sessions={sessions} onRoom={now ? onRoom : undefined} />
      </VStack>
    </Fold>
  );
}

function Sessions({ sessions, onRoom }: { sessions: Session[]; onRoom?: (r: RoomRef) => void }) {
  const rooms = useMemo(() => {
    const spots = (q: string) => actions.search(q, true).filter(isSpot);
    return new Map(onRoom ? sessions.map((s) => [s, findRoom(spots, s.building, s.room)]) : []);
  }, [sessions, !onRoom]);
  return (
    <List density="spacious" edge="flush">
      {sessions.map((s, i) => {
        const room = rooms.get(s), name = `${s.building} ${s.room}`;
        const notes = [s.only && `Only for ${s.only}.`, oddTime(s), onRoom && !room && "This room is not on our plans."].filter(Boolean).join(" ");
        return (
          // the whole row is the button: a Button in it would be under 44 px
          <ListItem key={i} onClick={room && (() => onRoom!(room))} label={<Text hasTabularNumbers>{sessionTime(s)}{room && <VisuallyHidden>{`, directions to ${name}`}</VisuallyHidden>}</Text>} description={notes && <Text type="supporting">{notes}</Text>}
            endContent={<HStack gap={2} vAlign="center"><Text>{name}</Text>{room && <Navigation size={18} aria-hidden />}</HStack>} />
        );
      })}
    </List>
  );
}

export const passSource = (p: Pass): FactSource =>
  ({ what: `PASS study sessions, ${p.term}`, kind: "fact", source: "University of Calgary Student Success Centre, PASS Schedule (PDF)", url: p.pdf,
    date: `${p.revised ? `${readOn(p.revised).replace("read", "revised")}, ` : ""}${readOn(p.fetched)}` });
