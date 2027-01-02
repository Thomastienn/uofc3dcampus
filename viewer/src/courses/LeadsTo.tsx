// On a course's card, one of its folded sections: the courses whose prerequisites name it (requisites.ts namedBy), the
// ones it can be taken for next term on top. It says "leads to", not "needed for": the calendar often lists a course as
// one of several options.
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Workflow } from "lucide-react";
import { firstOf } from "../campus/facts/hints";
import { Fold } from "../ui/card/Fold";
import type { CourseRef, Lead, Term } from "./courses";

/** term: the one after the term shown on the card, as this course comes first; the newest there is when none follows. */
export function LeadsTo({ leads, term, onOpen }: { leads: Lead[]; term: Term | undefined; onOpen: (c: CourseRef) => void }) {
  const runs = (l: Lead) => !!term && l.terms.includes(term.id);
  const beside = leads.every((l) => l.co), what = beside ? "corequisites" : leads.some((l) => l.co) ? "pre- or corequisites" : "prerequisites";
  const sorted = [...leads.filter(runs), ...leads.filter((l) => !runs(l))], title = `${beside ? "Taken with" : "Leads to"} ${leads.length === 1 ? "1 course" : `${leads.length} courses`}`;
  return (
    <Fold value="leads" icon={Workflow} title={title} hint={/* of many, the count says more than one of them does */ leads.length < 10 && firstOf(title, sorted.map((l) => `${l.subject} ${l.number}`))}>
      <VStack gap={1} paddingBlock={2} hAlign="stretch">
        <Text type="supporting">{`Named in their ${what}. It may be one of several options. Open a course to see all it needs.`}</Text>
        <List density="compact" edge="flush">
          {sorted.map((l) => (
            <ListItem key={`${l.subject} ${l.number}`} label={`${l.subject} ${l.number}`} description={l.co ? `${l.title} · as a corequisite` : l.title}
              endContent={runs(l) && <Text type="supporting">{term!.name}</Text>} onClick={() => onOpen({ subject: l.subject, number: l.number, title: l.title, term: runs(l) ? term!.id : undefined })} />
          ))}
        </List>
      </VStack>
    </Fold>
  );
}
