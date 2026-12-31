// The whole public staff directory (staff.ts listStaff), opened by the Staff topic or from search: everyone, by the letter of a last name or by
// words. A tap opens the person's card over it, and closing that returns to the same place.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { useDeferredValue, useLayoutEffect, useMemo, useRef } from "react";
import { cardQuery } from "../camera/cardLink";
import { Sources } from "../campus/facts/Sources";
import { readOn } from "../campus/facts/sources";
import "../dates/dates.css"; // .ui-kinds
import { scroller, toPicked } from "../ui/card/scroller";
import { Header, size } from "../ui/Header";
import { jobLines, listStaff, type Person } from "./staff";
import { PersonRow, useDirectory } from "./StaffHits";

const ROWS = 100;
/** What App holds of the list, so it is the same after a person's card. */
export interface StaffAt { q: string; letter?: string | null; rows?: number; top?: number }

export function DirectoryPanel({ at, onAt, onPerson, onClose }: { at: StaffAt; onAt: (a: StaffAt) => void; onPerson: (p: Person) => void; onClose: () => void }) {
  const { q, letter = null, rows = ROWS } = at, { file, subjects } = useDirectory(true), dq = useDeferredValue(q), body = useRef<HTMLDivElement>(null);
  const found = useMemo(() => (file ? listStaff(file.people, dq, letter, subjects) : []), [file, dq, letter, subjects]), n = (k: number) => k.toLocaleString("en-CA");
  const shown = found.slice(0, rows), lines = jobLines(shown);
  useLayoutEffect(() => { if (file) scroller(body.current)?.scrollTo(0, at.top ?? 0); }, [file, dq, letter]);
  return (
    <VStack gap={4} ref={body}>
      <VStack gap={3} data-peek>
        <Header title="Staff" sub={file ? (found.length < file.people.length ? `${n(found.length)} of ${n(file.people.length)}` : `${n(found.length)} people`) : file === null ? "Could not load the directory. Check your connection." : "Loading…"} share={cardQuery({ card: "list", id: "staff", q: q.trim(), kind: letter ?? undefined })} onClose={onClose} />
        <TextInput size={size} width="100%" label="Search the staff" isLabelHidden type="search" startIcon="search" hasClear placeholder="Name or unit, like chemistry" value={q} onChange={(v) => onAt({ q: v })} />
        {!q.trim() && <HStack ref={toPicked} className="ui-kinds">
          <ToggleButtonGroup size={size} label="Last name starts with" value={letter} onChange={(v) => onAt({ q, letter: v as string | null })}>
            {[..."abcdefghijklmnopqrstuvwxyz"].map((l) => <ToggleButton key={l} value={l} label={l.toUpperCase()} />)}
          </ToggleButtonGroup>
        </HStack>}
      </VStack>
      {file && (
        <>
          <List density="balanced" edge="flush">
            {shown.map((p, i) => <PersonRow key={`${p.url} ${p.name}`} p={p} line={lines[i]} peek={i === Math.min(2, found.length - 1)} onPerson={(x) => (onAt({ ...at, top: scroller(body.current)?.scrollTop }), onPerson(x))} />)}
          </List>
          {!found.length && <Text color="secondary" data-peek="open">{`Nobody in the directory matches “${dq.trim()}”.`}</Text>}
          {found.length > rows && <Button size={size} label={`Show more (${n(found.length - rows)})`} onClick={() => onAt({ ...at, rows: rows + ROWS })} />}
          <Sources list={Object.values(file.sources).map((s) => ({ what: "Staff", kind: "fact", source: s.name, url: s.url, date: readOn(s.read) }))} />
        </>
      )}
    </VStack>
  );
}
