// Who won the Students' Union's Teaching Excellence Awards, a year at a time, as one more closed section of Campus in numbers. Names only: no
// link to a staff card and no search by name (../../../PRODUCT.md, Staff directory).
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Trophy } from "lucide-react";
import { useState } from "react";
import { Fold } from "../ui/card/Fold";
import { size } from "../ui/Header";
import type { Found } from "./found";

const KINDS = [["winner", "Winners"], ["honourable", "Honourable mentions"], ["hall of fame", "Hall of Fame"]] as const;

export function TeachingAwards({ found, isOpen = false }: { found: Found | null; isOpen?: boolean }) {
  const years = found?.teaching, [picked, setPicked] = useState<string>();
  if (!years?.length) return null;
  const y = years.find((x) => x.year === picked) ?? years[0];
  return (
    <Fold defaultIsOpen={isOpen} icon={Trophy} hue="orange" title="Teaching award winners" hint={`Chosen by students, ${years[0].year}`}>
      <VStack gap={3} paddingBlock={2}>
        <Text type="supporting">The Students' Union's Teaching Excellence Awards. Students nominate and choose the winners. Teaching assistants are left out, and so are years its pages do not list.</Text>
        <Selector size={size} label="Year" value={y.year} options={years.map(({ year }) => ({ value: year, label: year }))} onChange={(v) => v && setPicked(v)} />
        {!y.winners.some((w) => w.award === "winner") && <Text color="secondary">For this year its pages list only the Hall of Fame.</Text>}
        {KINDS.map(([award, title]) => {
          const those = y.winners.filter((w) => w.award === award);
          return those.length > 0 && (
            <List key={award} density="compact" edge="flush" header={<Heading level={4}>{title}</Heading>}>
              {those.map((w) => <ListItem key={w.name} label={<Text>{w.name}</Text>} description={w.faculty ?? undefined} />)}
            </List>
          );
        })}
        <Link href={y.url} isExternalLink>The Students' Union's page</Link>
      </VStack>
    </Fold>
  );
}
