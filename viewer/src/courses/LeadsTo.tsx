// On a course's card, one of its folded sections: the courses whose prerequisites name it (requisites.ts namedBy), the
// ones it can be taken for next term on top. It says "named in", not "needed for": the calendar often lists a course as
// one of several options.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { CourseRef, Lead, Term } from "./courses";

/** term: the newest term not over, the one a student plans for. */
export function LeadsTo({ leads, term, onOpen }: { leads: Lead[]; term: Term | undefined; onOpen: (c: CourseRef) => void }) {
  const runs = (l: Lead) => !!term && l.terms.includes(term.id);
  const what = leads.every((l) => l.co) ? "corequisites" : leads.some((l) => l.co) ? "prerequisites or corequisites" : "prerequisites";
  const sorted = [...leads.filter(runs), ...leads.filter((l) => !runs(l))];
  return (
    <Collapsible value="leads" trigger={<Text weight="semibold">{`Named in the ${what} of ${leads.length === 1 ? "1 course" : `${leads.length} courses`}`}</Text>}>
      <VStack gap={1} paddingBlock={2} hAlign="stretch">
        <Text type="supporting">It may be one of several options. Open a course to see all it needs.</Text>
        <List density="compact" edge="flush">
          {sorted.map((l) => (
            <ListItem key={`${l.subject} ${l.number}`} label={`${l.subject} ${l.number}`} description={l.co ? `${l.title} · as a corequisite` : l.title}
              endContent={runs(l) && <Text type="supporting">{term!.name}</Text>} onClick={() => onOpen({ subject: l.subject, number: l.number, title: l.title })} />
          ))}
        </List>
      </VStack>
    </Collapsible>
  );
}
