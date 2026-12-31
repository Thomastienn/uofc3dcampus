// Every program the university offers, opened from More under the search field or by a search that names no field ("programs", "minors"): the
// faculties as a grid of icons, like search's topics, each opening its programs by field of study and by kind (degrees.ts byField); the
// search on the first page looks through all of them. A tap on a program opens its card over the list, and closing that returns to the same place.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cardQuery } from "../../camera/cardLink";
import { Sources } from "../../campus/facts/Sources";
import { readOn } from "../../campus/facts/sources";
import "../../dates/dates.css"; // .ui-kinds, .dates-kinds
import { scroller, toPicked } from "../../ui/card/scroller";
import { Header, size } from "../../ui/Header";
import type { OpenDegree } from "./DegreeHits";
import { byFaculty, byField, KINDS, listPrograms, loadPrograms, planSay, type Kind, type Program, type ProgramsFile } from "./degrees";
import { FACULTIES } from "./faculties";
import { FacultyTiles } from "./FacultyTiles";
import "./programs.css";

/** Fields listed at first, and with each "Show more". */
const ROWS = 30;
/** What App holds of the list, so it is the same after a program's card. faculty: whose page is open, by its code, or "all" for every program's. */
export interface Browse { faculty?: string; kind: Kind | null; q?: string; rows?: number; top?: number }

/** A field, with a button for each way to take it; where there is one, a tap anywhere on the row is its. isBare: all rows have the same one, said above them. */
function Row({ field, ways, isBare, isPeek, onOpen }: ReturnType<typeof byField>[number] & { isBare: boolean; isPeek: boolean; onOpen: (p: Program) => void }) {
  const only = useRef<HTMLButtonElement>(null), peek = isPeek ? "open" : undefined, say = planSay(ways), plan = say ? <Text type="supporting">{say}</Text> : undefined;
  if (isBare) return <ListItem data-peek={peek} label={<Text>{field}</Text>} endContent={plan} onClick={() => onOpen(ways[0].program)} />;
  return (
    <ListItem data-peek={peek} label={<HStack gap={3} style={{ alignItems: "baseline" }}><StackItem size="fill"><Text weight="semibold">{field}</Text></StackItem>{plan}</HStack>} interactiveRef={ways.length === 1 ? only : undefined}
      description={<HStack gap={2} wrap="wrap" paddingBlock={1}>{ways.map(({ as, program }) => <Button key={program.code} ref={only} size={size} className="program-way" label={`${as}, ${field}`} onClick={() => onOpen(program)}>{as}</Button>)}</HStack>} />
  );
}

export function ProgramsPanel({ at, onAt, onDegree, onBack, onClose }: { at: Browse; onAt: (b: Browse) => void; onDegree: (d: OpenDegree) => void; onBack?: () => void; onClose: () => void }) {
  const { kind, q = "", rows = ROWS } = at, [file, setFile] = useState<ProgramsFile | null>(), body = useRef<HTMLDivElement>(null);
  useEffect(() => void loadPrograms().then(setFile), []);
  const programs = file?.programs ?? [], faculties = useMemo(() => byFaculty(programs, FACULTIES.map((f) => f.code)), [file]);
  // words are looked for in every program; one kind asked for alone, as by a search for "minors", opens on every program's page
  const searched = !!q.trim(), faculty = searched ? undefined : FACULTIES.find((f) => f.code === at.faculty), page = faculty?.code ?? (!searched && (at.faculty === "all" || kind) ? "all" : undefined);
  const within = faculty ? faculties.get(faculty.code)! : programs, said = useMemo(() => listPrograms(within, null, q), [within, q]);
  const found = useMemo(() => listPrograms(said, kind, ""), [said, kind]), fields = useMemo(() => byField(found), [found]), shown = fields.slice(0, rows);
  // a kind can be one credential throughout, as Engineering's degrees are all BSc: said once above the rows, unless the kind's own name says it
  const same = kind && fields.length === found.length && fields.every((f) => f.ways[0].as === fields[0].ways[0].as) ? fields[0]?.ways[0].as : undefined;
  const above = same && kind !== "minor" && kind !== "specialization" ? ` · ${same}` : "";
  const kinds = KINDS.filter((k) => k.id === kind || said.some((p) => p.kind === k.id)), left = found.length - shown.flatMap((f) => f.ways).length;
  useLayoutEffect(() => { if (file) scroller(body.current)?.scrollTo(0, at.top ?? 0); }, [file, page]);
  const open = (program: Program) => (onAt({ ...at, top: scroller(body.current)?.scrollTop }), onDegree({ file: file!, program, plan: 0 }));
  return (
    <VStack gap={4} ref={body}>
      <VStack gap={3} data-peek>
        <Header title={faculty?.label ?? (page ? "All programs" : "Programs and degrees")} share={cardQuery({ card: "list", id: "programs", q: q.trim(), kind: [page, kind].filter(Boolean).join(",") })} back={page ? () => onAt({ kind: null }) : onBack} onClose={onClose}
          sub={file ? `${found.length < within.length ? `${found.length} of ` : ""}${within.length} programs${above}` : file === null ? "Could not load the programs. Check your connection." : "Loading…"} />
        {!page && <TextInput size={size} width="100%" label="Search the programs" isLabelHidden type="search" startIcon="search" hasClear placeholder="Field, like biology" value={q} onChange={(q) => onAt({ kind: q.trim() ? kind : null, q })} />}
        {(page || searched) && kinds.length > 1 && (
          <HStack ref={toPicked} className="ui-kinds dates-kinds">
            <ToggleButtonGroup size={size} label="Kind of program" value={kind} onChange={(v) => onAt({ faculty: page, kind: v as Kind | null, q })}>
              {kinds.map((k) => <ToggleButton key={k.id} value={k.id} label={k.label} className="ui-filter" />)}
            </ToggleButtonGroup>
          </HStack>
        )}
      </VStack>
      {file && !page && !searched && (
        <>
          {/* the ninth is in the third row, at three columns and at four */}
          <FacultyTiles codes={[...faculties.keys()]} peek={8} onPick={(faculty) => onAt({ faculty, kind: null })} />
          <Button size={size} label="All programs, A to Z" onClick={() => onAt({ faculty: "all", kind: null })} />
        </>
      )}
      {file && (page || searched) && (
        <>
          <List density="balanced" edge="flush">
            {shown.map((f, i) => <Row key={f.field} {...f} isBare={!!same} isPeek={i === Math.min(2, shown.length - 1)} onOpen={open} />)}
          </List>
          {!found.length && <Text color="secondary" data-peek="open">{searched ? `No program here is called “${q.trim()}”.` : "No program of this kind here."}</Text>}
          {left > 0 && <Button size={size} label={`Show more (${left})`} onClick={() => onAt({ ...at, rows: rows + ROWS })} />}
        </>
      )}
      {file && <Sources list={[{ what: "Every program", kind: "fact", source: file.credits[0].source, url: file.credits[0].url, date: readOn(file.fetched) }]} />}
    </VStack>
  );
}
