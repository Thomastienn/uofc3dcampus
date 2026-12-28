// Degrees as rows of the search list (degrees.ts findDegrees): a tap opens the degree's card, with its plan year by year.
import { ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { ScrollText } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Disc } from "../../ui/card/Disc";
import { asksDegrees, findDegrees, KINDS, loadPrograms, titleOf, type Kind, type Program, type ProgramsFile } from "./degrees";

/** What App holds of an open degree: its file is in by then, so the card has nothing to wait for. top, list: how far it was scrolled and which of its lists was open, for the way back from a course. */
export interface OpenDegree { file: ProgramsFile; program: Program; plan: number; year?: number; top?: number; list?: string }

/** The degrees for q. note: why there is none to list yet; their file is fetched when a search first asks for them. */
export function useDegreeHits(q: string): ReturnType<typeof findDegrees> & { file?: ProgramsFile; note?: string } {
  const [file, setFile] = useState<ProgramsFile | null>(), wanted = !file && asksDegrees(q);
  useEffect(() => { if (wanted) void loadPrograms().then(setFile); }, [wanted, q]);
  const found = useMemo(() => findDegrees(file?.programs ?? [], q), [file, q]);
  return { ...found, file: file ?? undefined, note: wanted ? (file === null ? "Could not load the degrees. Check your connection." : "Loading the degrees…") : undefined };
}

export const DegreeHits = ({ hits, browse, file, note, onDegree, onPrograms }: ReturnType<typeof useDegreeHits> & { onDegree: (d: OpenDegree) => void; onPrograms: (k: Kind | null) => void }) => browse !== undefined
  ? <ListItem label="Programs and degrees" description={KINDS.find((k) => k.id === browse)?.label ?? "Undergraduate, minors, certificates, master's and doctoral"} startContent={<Disc icon={ScrollText} hue="blue" />} onClick={() => onPrograms(browse)} />
  : note
  ? <ListItem label={note} startContent={<Disc icon={ScrollText} hue="blue" />} />
  : hits.map((p) => {
    const { field, credential } = titleOf(p.name); // the field in a Text wraps: eight Education degrees differ only at their end
    return <ListItem key={p.code} label={<Text>{field}</Text>} description={credential} startContent={<Disc icon={ScrollText} hue="blue" />}
      endContent={!p.plans.length && <Text type="supporting">No plan</Text>} onClick={() => onDegree({ file: file!, program: p, plan: 0 })} />;
  });
