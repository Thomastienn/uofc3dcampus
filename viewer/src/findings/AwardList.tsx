// The single research awards of a building's departments, or of the whole university, as one more closed section of its card.
import { Button } from "@astryxdesign/core/Button";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Award } from "lucide-react";
import { useMemo, useState } from "react";
import { Fold } from "../ui/card/Fold";
import { size } from "../ui/Header";
import { amount, findAwards, type Found } from "./found";

/** Rows shown before Show all; a list no longer than this has no search field. */
const FEW = 10;

/** building: on a building's card, whose awards are those of the departments based there. */
export function AwardList({ found, building }: { found: Found | null; building?: boolean }) {
  const [q, setQ] = useState(""), [all, setAll] = useState(false);
  const awards = found?.awards, hits = useMemo(() => findAwards(awards ?? [], q), [awards, q]);
  if (!awards?.length) return null;
  const say = (list: typeof awards) => `${list.length.toLocaleString("en-CA")} ${list.length === 1 ? "award" : "awards"}, ${amount(list.reduce((n, a) => n + a.dollars, 0), "$")}`;
  const shown = all ? hits : hits.slice(0, FEW);
  return (
    <Fold defaultIsOpen={false} icon={Award} hue="cyan" title="Research awards" hint={say(awards)}>
      <VStack gap={3} paddingBlock={2}>
        <Text type="supporting">
          {`Federal grants and chairs, paid in the last fiscal year${building ? " to departments based here. The work may be elsewhere." : ", all campuses."} Without student awards and SSHRC.`}
        </Text>
        {awards.length > FEW && <TextInput size={size} label="Search these awards" isLabelHidden type="search" startIcon="search" hasClear placeholder="Topic, person or department" value={q} onChange={setQ} />}
        <Text color="secondary" hasTabularNumbers>{hits.length ? say(hits) : `No award here matches “${q}”.`}</Text>
        <List density="compact" edge="flush">
          {shown.map((a) => (
            <ListItem key={`${a.funder} ${a.id}`} align="first-line" label={<Text>{a.title ?? "No title given"}</Text>}
              description={<Text type="supporting">{[a.holder, a.department, a.program, a.funder].filter(Boolean).join(" · ")}</Text>}
              endContent={<Text hasTabularNumbers>{amount(a.dollars, "$")}</Text>} />
          ))}
        </List>
        {hits.length > shown.length && <Button size={size} label={`Show all ${hits.length.toLocaleString("en-CA")}`} onClick={() => setAll(true)} />}
      </VStack>
    </Fold>
  );
}
