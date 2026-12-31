// Campus in numbers: what the findings say of the campus as a whole and of each faculty, in the cards' own headings.
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { CSSProperties } from "react";
import { Sources } from "../campus/facts/Sources";
import { Header, size } from "../ui/Header";
import { AwardList } from "./AwardList";
import { FindingGroups, Parts } from "./FindingGroups";
import "./figures/figures.css";
import { amount, foundSources, groupsOf, NUMBERS } from "./found";
import { TeachingAwards } from "./TeachingAwards";
import { inHand, useFound } from "./useFound";

/** The number each closed heading shows: the finding's key, and what it counts. */
const SAY: Record<string, [key: string, of: string]> = {
  "Rooms and classes": ["classroom-seats", "seats"], "People and research": ["students", "students, all sites"], "Access and safety": ["study-places", "study places"],
  "Past and planned": ["permits", "permits since 1999"], "Energy and nature": ["species", "species seen"],
};

/** What the faculties' bars count, largest first; one with no such finding, as Medicine, says so. */
const SIZE = "full-load-students";

/** teaching: opened for the teaching award winners, so those come first and open. */
export function NumbersPanel({ teaching, onClose }: { teaching?: boolean; onClose: () => void }) {
  const got = useFound("campus"), found = inHand(got), density = size === "lg" ? "spacious" : "balanced";
  const faculties = [...new Set((found?.topics ?? []).flatMap((t) => Object.keys(t.by)))].filter((p) => p.startsWith("faculty:")).map((p) => {
    const size = found!.topics.flatMap((t) => t.by[p] ?? []).find((f) => f.key === SIZE);
    return { p, size, n: Number(size?.value ?? 0) };
  }).sort((a, b) => b.n - a.n), largest = faculties[0];
  const campus = groupsOf(found, "campus");
  return (
    <VStack gap={4}>
      <VStack gap={2}>
        <Header title="Campus in numbers" share={`?${NUMBERS}${teaching ? "=teaching" : ""}`} onClose={onClose} />
        {got === undefined && <Spinner size="sm" />}
        {got === null && <Text color="secondary">No figures for the campus yet.</Text>}
      </VStack>
      {(got === "failed" || campus.length > 0) && <CollapsibleGroup hasDividers density={density}>
        {teaching && <TeachingAwards found={found ?? null} isOpen />}
        <FindingGroups found={got} place="campus" say={SAY} /><AwardList found={found ?? null} />
        {!teaching && <TeachingAwards found={found ?? null} />}
      </CollapsibleGroup>}
      {faculties.length > 0 && (
        <VStack gap={2}>
          <VStack gap={0}>
            <Heading level={3}>By faculty</Heading>
            {largest.size && <Text type="supporting">{`${largest.size.label}, ${largest.size.asOf}`}</Text>}
          </VStack>
          <CollapsibleGroup density={size === "lg" ? "balanced" : "compact"}>
            {faculties.map(({ p, n }) => (
              <Collapsible key={p} defaultIsOpen={false} trigger={
                <HStack justify="between" className="figure-bar" style={{ "--share": n / largest.n } as CSSProperties}>
                  <Text weight="medium">{p.slice("faculty:".length)}</Text>
                  {n ? <Text hasTabularNumbers>{amount(n)}</Text> : <Text color="secondary">Not listed</Text>}
                </HStack>
              }>
                <Parts parts={groupsOf(found, p).flatMap((g) => g.parts)} />
              </Collapsible>
            ))}
          </CollapsibleGroup>
        </VStack>
      )}
      {found && <><Divider /><Sources list={foundSources(found, ["campus", ...faculties.map((f) => f.p)])} /></>}
    </VStack>
  );
}
