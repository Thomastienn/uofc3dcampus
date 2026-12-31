// The last line of a card: closed, how many sources and how many of them are guesses; open, each source behind the card with its date and whether it
// states a fact, only hints at it, we guessed from it, or it does not say (sources.ts).
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Guess } from "../../ui/card/Guess";
import { methodSay, type FactSource } from "./sources";

const KIND = { fact: "Fact", signal: "Signal", guess: "Guess", unknown: "Unknown", heard: "A student’s word, not checked" };

export function Sources({ list }: { list: FactSource[] }) {
  if (!list.length) return null;
  const guesses = list.filter((s) => s.kind === "guess").length, dashed = <span className="ui-guess">{guesses === 1 ? "a guess" : "guesses"}</span>; // the key to every dashed word above it
  return (
    <Collapsible defaultIsOpen={false} trigger={<Text type="supporting" hasTabularNumbers>{`${list.length} ${list.length === 1 ? "source" : "sources"}`}{guesses > 0 && <>{`, ${guesses} ${guesses === 1 ? "is" : "are"} `}{dashed}</>}</Text>}>
      <VStack gap={3} paddingBlock={2}>
        {list.map((s, i) => (
          <VStack key={i} gap={0}>
            <Text>{s.kind === "guess" ? <Guess>{s.what}</Guess> : s.what}</Text>
            <Link href={s.url} isExternalLink>{s.source}</Link>
            <Text type="supporting" hasTabularNumbers>{`${KIND[s.kind]} · ${s.date}`}</Text>
            {s.note && <Text type="supporting">{s.note}</Text>}
            {s.method && <Text type="supporting">{methodSay(s.method)}</Text>}
          </VStack>
        ))}
      </VStack>
    </Collapsible>
  );
}
