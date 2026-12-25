// What the campus figures over time say of the year on the slider, on its card (campus/years/YearSlider.tsx); nothing for a year without any.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { useState } from "react";
import { Sources } from "../campus/facts/Sources";
import { Guess } from "../ui/card/Guess";
import { size } from "../ui/Header";
import { GUESSED } from "./figures/Figures";
import { foundSources, markOf, yearSays } from "./found";
import { inHand, useFound } from "./useFound";

/** Lines shown before "Show all": the card lies over the map. */
const FIRST = 3;

export function YearFigures({ year }: { year: number }) {
  const found = inHand(useFound("campus")), [all, setAll] = useState(false), says = yearSays(found, year);
  if (!says.length) return null;
  const used = new Set(says.map(({ f }) => f));
  const only = { ...found!, topics: found!.topics.map((t) => ({ ...t, by: { campus: (t.by.campus ?? []).filter((f) => used.has(f)) } })) };
  return (
    <VStack gap={1}>
      {(all ? says : says.slice(0, FIRST)).map(({ f, name, value }, i) => (
        <HStack key={i} gap={2} vAlign="center" wrap="wrap">
          <Text hasTabularNumbers>{`${name}: `}{markOf(f) === "Guess" ? <Guess {...GUESSED}>{value}</Guess> : value}</Text>
          {markOf(f) === "Signal" && <Token size="sm" label="Signal" />}
        </HStack>
      ))}
      {says.length > FIRST && <HStack><Button size={size} variant="ghost" label={all ? "Show fewer" : `Show all ${says.length}`} onClick={() => setAll(!all)} /></HStack>}
      {(all || says.length <= FIRST) && <Sources list={foundSources(only, ["campus"])} />}
    </VStack>
  );
}
