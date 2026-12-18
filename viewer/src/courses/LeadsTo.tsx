// On a course's card: the courses whose prerequisites name it (requisites.ts namedBy), the ones it can be taken for next
// term on top. It says "named in", not "needed for": the calendar often lists a course as one of several options.
import { Button } from "@astryxdesign/core/Button";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useState } from "react";
import type { CourseRef, Lead, Term } from "./courses";

/** Shown at first, so the schedule under the list stays near. */
const FEW = 3;

/** term: the newest term not over, the one a student plans for. */
export function LeadsTo({ leads, term, onOpen }: { leads: Lead[]; term: Term | undefined; onOpen: (c: CourseRef) => void }) {
  const [all, setAll] = useState(false);
  const runs = (l: Lead) => !!term && l.terms.includes(term.id);
  const what = leads.every((l) => l.co) ? "corequisites" : leads.some((l) => l.co) ? "prerequisites or corequisites" : "prerequisites";
  const sorted = [...leads.filter(runs), ...leads.filter((l) => !runs(l))];
  return (
    <VStack gap={1} hAlign="stretch">
      <List density="compact" edge="flush" header={<Text type="label" color="secondary">{`Named in the ${what} of ${leads.length === 1 ? "1 course" : `${leads.length} courses`}`}</Text>}>
        {(all ? sorted : sorted.slice(0, FEW)).map((l) => (
          <ListItem key={`${l.subject} ${l.number}`} label={`${l.subject} ${l.number}`} description={l.co ? `${l.title} · as a corequisite` : l.title}
            endContent={runs(l) && <Text type="supporting">{term!.name}</Text>} onClick={() => onOpen({ subject: l.subject, number: l.number, title: l.title })} />
        ))}
      </List>
      {leads.length > FEW && <Button size="sm" variant="ghost" label={all ? "Show fewer courses" : `Show all ${leads.length} courses`} onClick={() => setAll(!all)} />}
      <Text type="supporting">It may be one of several options. Open a course to see all it needs.</Text>
    </VStack>
  );
}
