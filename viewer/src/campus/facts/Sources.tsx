// The last line of a card: closed, one quiet word; open, each source behind the card with its date and whether it
// states a fact or we guessed from it (sources.ts).
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { FactSource } from "./sources";

export function Sources({ list }: { list: FactSource[] }) {
  if (!list.length) return null;
  return (
    <Collapsible defaultIsOpen={false} trigger={<Text type="supporting">Sources</Text>}>
      <VStack gap={3} paddingBlock={2}>
        {list.map((s) => (
          <VStack key={s.what} gap={0}>
            <Text>{s.what}</Text>
            <Link href={s.url} isExternalLink>{s.source}</Link>
            <Text type="supporting" hasTabularNumbers>{`${s.kind === "guess" ? "Guess" : "Fact"} · ${s.date}`}</Text>
            {s.note && <Text type="supporting">{s.note}</Text>}
          </VStack>
        ))}
      </VStack>
    </Collapsible>
  );
}
