// Every program the university offers, to browse by kind and by word (degrees.ts listPrograms), opened from More under the search field or by
// a search that names no field ("programs", "minors"). A tap opens the program's card over it, and closing that returns to the same place.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { ScrollText } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cardQuery } from "../../camera/cardLink";
import { Sources } from "../../campus/facts/Sources";
import { readOn } from "../../campus/facts/sources";
import { Disc } from "../../ui/card/Disc";
import { Header, size } from "../../ui/Header";
import { scroller } from "../../ui/card/scroller";
import type { OpenDegree } from "./DegreeHits";
import { KINDS, listPrograms, loadPrograms, titleOf, type Kind, type ProgramsFile } from "./degrees";

const ROWS = 30;
/** What App holds of the list, so it is the same after a program's card. */
export interface Browse { kind: Kind | null; q?: string; rows?: number; top?: number }

export function ProgramsPanel({ at, onAt, onDegree, onBack, onClose }: { at: Browse; onAt: (b: Browse) => void; onDegree: (d: OpenDegree) => void; onBack?: () => void; onClose: () => void }) {
  const { kind, q = "", rows = ROWS } = at, [file, setFile] = useState<ProgramsFile | null>(), body = useRef<HTMLDivElement>(null);
  useEffect(() => void loadPrograms().then(setFile), []);
  useLayoutEffect(() => { if (file) scroller(body.current)?.scrollTo(0, at.top ?? 0); }, [file]);
  const found = useMemo(() => (file ? listPrograms(file.programs, kind, q) : []), [file, kind, q]);
  return (
    <VStack gap={4} ref={body}>
      <VStack gap={3} data-peek>
        <Header title="Programs and degrees" sub={file ? `${found.length} of ${file.programs.length}` : file === null ? "Could not load the programs. Check your connection." : "Loading…"} share={cardQuery({ card: "list", id: "programs", q: q.trim(), kind: kind ?? undefined })} back={onBack} onClose={onClose} />
        <TextInput size={size} width="100%" label="Search the programs" isLabelHidden type="search" startIcon="search" hasClear placeholder="Field, like biology" value={q} onChange={(v) => onAt({ kind, q: v })} />
        <HStack className="ui-kinds">
          <ToggleButtonGroup size={size} label="Kind of program" value={kind} onChange={(v) => onAt({ kind: v as Kind | null, q })}>
            {KINDS.map((k) => <ToggleButton key={k.id} value={k.id} label={k.label} />)}
          </ToggleButtonGroup>
        </HStack>
      </VStack>
      {file && (
        <>
          <List density="balanced" edge="flush">
            {found.slice(0, rows).map((p, i) => {
              const { field, credential } = titleOf(p.name);
              return <ListItem key={p.code} data-peek={i === Math.min(2, found.length - 1) ? "open" : undefined} label={<Text>{field}</Text>} description={credential} startContent={<Disc icon={ScrollText} hue="blue" />}
                endContent={p.plans.length > 0 && <Text type="supporting">Year by year</Text>}
                onClick={() => (onAt({ ...at, top: scroller(body.current)?.scrollTop }), onDegree({ file, program: p, plan: 0 }))} />;
            })}
          </List>
          {!found.length && <Text color="secondary" data-peek="open">{`No program here is called “${q.trim()}”.`}</Text>}
          {found.length > rows && <Button size={size} label={`Show more (${found.length - rows})`} onClick={() => onAt({ ...at, rows: rows + ROWS })} />}
          <Sources list={[{ what: "Every program", kind: "fact", source: file.credits[0].source, url: file.credits[0].url, date: readOn(file.fetched) }]} />
        </>
      )}
    </VStack>
  );
}
