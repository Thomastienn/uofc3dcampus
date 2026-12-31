// What the campus figures over time say of the year on the slider, on its card (campus/years/YearSlider.tsx), and the card's sources.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { useState, type ReactNode } from "react";
import type { FactSource } from "../campus/facts/sources";
import { Sources } from "../campus/facts/Sources";
import { Guess } from "../ui/card/Guess";
import { size } from "../ui/Header";
import { GUESSED } from "./figures/Figures";
import { foundSources, markOf, yearSays } from "./found";
import { inHand, useFound } from "./useFound";

/** Lines shown before "Show all": the card lies over the map. */
const FIRST = 3;

/** dates: the source of the buildings' years, the first of the card's. children: what stands between the figures and the sources. */
export function YearFigures({ year, dates, children }: { year: number; dates: FactSource | null; children: ReactNode }) {
  const found = inHand(useFound("campus")), [all, setAll] = useState(false), says = yearSays(found, year);
  const used = new Set(says.map(({ f }) => f));
  const only = found && { ...found, topics: found.topics.map((t) => ({ ...t, by: { campus: (t.by.campus ?? []).filter((f) => used.has(f)) } })) };
  return (
    <VStack gap={2} paddingBlockStart={1}>
      {!!says.length && <VStack gap={1}>
        {(all ? says : says.slice(0, FIRST)).map(({ f, name, value }, i) => (
          <HStack key={i} gap={2} vAlign="center" wrap="wrap">
            <Text hasTabularNumbers>{`${name}: `}{markOf(f) === "Guess" ? <Guess {...GUESSED}>{value}</Guess> : value}</Text>
            {markOf(f) === "Signal" && <Token size="sm" label="Signal" />}
          </HStack>
        ))}
        {says.length > FIRST && <HStack><Button size={size} variant="ghost" label={all ? "Show fewer" : `Show all ${says.length}`} onClick={() => setAll(!all)} /></HStack>}
      </VStack>}
      {children}
      <Sources list={[...(dates ? [dates] : []), ...foundSources(only, ["campus"])]} />
    </VStack>
  );
}
