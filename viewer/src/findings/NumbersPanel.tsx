// Campus in numbers: what the findings say of the campus as a whole and of each faculty, in the cards' own headings.
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Sources } from "../campus/facts/Sources";
import { Header, size } from "../ui/Header";
import { AwardList } from "./AwardList";
import { FindingGroups, Parts } from "./FindingGroups";
import { foundSources, groupsOf, NUMBERS } from "./found";
import { TeachingAwards } from "./TeachingAwards";
import { inHand, useFound } from "./useFound";

/** teaching: opened for the teaching award winners, so those come first and open. */
export function NumbersPanel({ teaching, onClose }: { teaching?: boolean; onClose: () => void }) {
  const got = useFound("campus"), found = inHand(got), density = size === "lg" ? "spacious" : "balanced";
  const faculties = [...new Set((found?.topics ?? []).flatMap((t) => Object.keys(t.by)))].filter((p) => p.startsWith("faculty:")).sort();
  const campus = groupsOf(found, "campus");
  return (
    <VStack gap={4}>
      <VStack gap={2}>
        <Header title="Campus in numbers" sub="What public records add up to" share={`?${NUMBERS}${teaching ? "=teaching" : ""}`} onClose={onClose} />
        {got === undefined && <Spinner size="sm" />}
        {got === null && <Text color="secondary">No figures for the campus yet.</Text>}
      </VStack>
      {(got === "failed" || campus.length > 0) && <CollapsibleGroup hasDividers density={density}>
        {teaching && <TeachingAwards found={found ?? null} isOpen />}
        <FindingGroups found={got} place="campus" /><AwardList found={found ?? null} />
        {!teaching && <TeachingAwards found={found ?? null} />}
      </CollapsibleGroup>}
      {faculties.length > 0 && (
        <VStack gap={2}>
          <Heading level={3}>By faculty</Heading>
          <CollapsibleGroup hasDividers density={density}>
            {faculties.map((p) => (
              <Collapsible key={p} defaultIsOpen={false} trigger={<Text weight="semibold">{p.slice("faculty:".length)}</Text>}>
                <Parts parts={groupsOf(found, p).flatMap((g) => g.parts)} />
              </Collapsible>
            ))}
          </CollapsibleGroup>
        </VStack>
      )}
      {found && <><Divider /><Sources list={foundSources(found, ["campus", ...faculties])} /></>}
    </VStack>
  );
}
