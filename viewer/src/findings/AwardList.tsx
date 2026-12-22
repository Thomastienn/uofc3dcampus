// The single research awards of a building's departments, or of the whole university, as one more closed section of its card.
import { Button } from "@astryxdesign/core/Button";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useMemo, useState } from "react";
import { size } from "../ui/Header";
import { amount, findAwards, type Found } from "./found";

/** Rows shown before Show all; a list no longer than this has no search field. */
const FEW = 10;

/** building: on a building's card, whose awards are those of the departments based there. */
export function AwardList({ found, building }: { found: Found | null; building?: boolean }) {
  const [q, setQ] = useState(""), [all, setAll] = useState(false);
  const awards = found?.awards, hits = useMemo(() => findAwards(awards ?? [], q), [awards, q]);
  if (!awards?.length) return null;
  const shown = all ? hits : hits.slice(0, FEW), total = hits.reduce((n, a) => n + a.dollars, 0);
  return (
    <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">Research awards</Text>}>
      <VStack gap={3} paddingBlock={2}>
        <Text type="supporting">
          {`Federal grants and research chairs, with what each was paid in the last fiscal year. ${building ? "They went to departments based here; the work may happen in other buildings." : "All campuses."} Awards to students are left out, and SSHRC's are not in it.`}
        </Text>
        {awards.length > FEW && <TextInput size={size} label="Search these awards" isLabelHidden type="search" startIcon="search" hasClear placeholder="Topic, person or department" value={q} onChange={setQ} />}
        <Text color="secondary" hasTabularNumbers>{hits.length ? `${hits.length.toLocaleString("en-CA")} ${hits.length === 1 ? "award" : "awards"}, ${amount(total, "$")}` : `No award here matches “${q}”.`}</Text>
        <List density="compact" edge="flush">
          {shown.map((a) => (
            <ListItem key={`${a.funder} ${a.id}`} align="first-line" label={<Text>{a.title ?? "No title given"}</Text>}
              description={<Text type="supporting">{[a.holder, a.department, a.program, a.funder].filter(Boolean).join(" · ")}</Text>}
              endContent={<Text hasTabularNumbers>{amount(a.dollars, "$")}</Text>} />
          ))}
        </List>
        {hits.length > shown.length && <Button size={size} label={`Show all ${hits.length.toLocaleString("en-CA")}`} onClick={() => setAll(true)} />}
      </VStack>
    </Collapsible>
  );
}
