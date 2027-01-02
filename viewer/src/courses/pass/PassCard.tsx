// On a course's card, one of its folded sections: its PASS study sessions, each showing its room on the map. Outside the
// schedule's term it says so first, with no links (pass.ts passDay). It is of the term picked above it under
// Schedule; while that one has no schedule, of the term now (passOn).
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { MapPin, Users } from "lucide-react";
import { useMemo } from "react";
import type { AcademicDates } from "../../campus/facts/hours/academic";
import { dayIn, readOn, type FactSource } from "../../campus/facts/sources";
import { findRoom } from "../../events/place";
import { Fold } from "../../ui/card/Fold";
import { actions, isSpot } from "../../ui/store";
import { oddTime, passDay, sessionTime, type Pass, type Session } from "./pass";

export function PassCard({ pass, sessions, dates, today }: { pass: Pass; sessions: Session[]; dates: AcademicDates | null; today: string }) {
  const { kind, say } = passDay(pass, dates, today), now = kind === "on" || kind === "off" || kind === "exams";
  return (
    <Fold value="pass" icon={Users} title="PASS study sessions" hint={kind === "on" ? `${sessions.length} a week` : `${pass.term}${kind === "ended" ? ", ended" : ""}`}>
      <VStack gap={2} paddingBlock={2}>
        {say && <Text hasTabularNumbers>{`${say} Schedule ${readOn(pass.fetched)}.`}</Text>}
        {kind === "exams" && pass.examReviews && <Link href={pass.examReviews} isExternalLink>Final exam review sessions</Link>}
        {kind === "ended" && <Link href={pass.page} isExternalLink>Look for a newer schedule</Link>}
        <Text type="supporting">{`${kind === "on" ? `${pass.term}. ` : ""}Group study led by students, not classes${now ? ". Times can change at short notice: check the course's D2L page" : ""}.`}</Text>
        <Sessions sessions={sessions} linked={now} />
      </VStack>
    </Fold>
  );
}

/** linked: each row shows its room on the map. */
function Sessions({ sessions, linked }: { sessions: Session[]; linked: boolean }) {
  const rooms = useMemo(() => {
    const spots = (q: string) => actions.search(q, true).filter(isSpot);
    return new Map(linked ? sessions.map((s) => [s, findRoom(spots, s.building, s.room)]) : []);
  }, [sessions, linked]);
  return (
    <List density="spacious" edge="flush">
      {sessions.map((s, i) => {
        const room = rooms.get(s), name = `${s.building} ${s.room}`;
        const notes = [s.only && `Only for ${s.only}.`, oddTime(s), linked && !room && "This room is not on our plans."].filter(Boolean).join(" ");
        return (
          // the whole row is the button: a Button in it would be under 44 px
          <ListItem key={i} onClick={room && (() => actions.pickRoom(room))} label={<Text hasTabularNumbers>{sessionTime(s)}{room && <VisuallyHidden>{`, show ${name} on the map`}</VisuallyHidden>}</Text>} description={notes && <Text type="supporting">{notes}</Text>}
            endContent={<HStack gap={2} vAlign="center"><Text>{name}</Text>{room && <MapPin size={18} aria-hidden />}</HStack>} />
        );
      })}
    </List>
  );
}

export const passSource = (p: Pass): FactSource =>
  ({ what: `PASS study sessions, ${p.term}`, kind: "fact", source: "University of Calgary Student Success Centre, PASS Schedule (PDF)", url: p.pdf,
    date: `${p.revised ? `revised ${dayIn(p.revised)}, ` : ""}${readOn(p.fetched)}` });
