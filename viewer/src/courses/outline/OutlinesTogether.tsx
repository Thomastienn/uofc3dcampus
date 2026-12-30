// What a course's outlines say together: how its grade changed over the terms, and its final beside the usual one of its subject. All of
// it is counted (history.ts), so it gives the numbers it rests on and no dashes.
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Bars } from "../../findings/figures/Figures";
import type { Graded, Usual } from "./grading";
import { changes, compare } from "./history";
import { Block } from "./OutlineSaid";

/** final: the one of the outline shown, of `term`; undefined when that leaves open whether there is one. */
export function OutlinesTogether({ graded, usual, subject, number, term, final }: { graded: Graded; usual: Usual | undefined; subject: string; number: string; term: string; final: number | undefined }) {
  const over = changes(graded.terms), beside = final === undefined ? null : compare(final, usual), all = `${graded.level} ${subject} courses`;
  return (
    <>
      {over && (
        <Block title="Over the terms">
          <VStack gap={2}>
            <Text weight="semibold" hasTabularNumbers>{over.title}</Text>
            <Bars guess={false} rows={over.runs.map((r) => ({ name: r.name, say: r.say, share: r.final, notes: r.rest ? [r.rest] : [] }))} />
            <Text type="supporting">Added up from the outlines we could read. Each part is sorted by its name, so one with an unusual name can be under other.</Text>
          </VStack>
        </Block>
      )}
      {beside && (
        <Block title={`Beside other ${subject} courses`}>
          <VStack gap={2}>
            <Text weight="semibold">{beside.title}</Text>
            <Bars guess={false} rows={[{ name: `${subject} ${number}, ${term}`, say: beside.say(final!), share: final! / 100 }, ...(beside.half ? [] : [{ name: `Middle of ${usual!.of} ${all}`, say: beside.say(usual!.final), share: usual!.final / 100 }])]} />
            <Text type="supporting">{`${beside.none} Counted from the newest outline of each that we could read.${beside.half ? "" : " The middle one is the median."}`}</Text>
          </VStack>
        </Block>
      )}
    </>
  );
}
