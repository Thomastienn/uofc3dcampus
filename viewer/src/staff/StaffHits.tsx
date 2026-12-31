// People of the public staff directory as rows of the search list (staff.ts findStaff) and of its own (DirectoryPanel.tsx): a tap opens their card.
import { ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { UserRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { loadCourses } from "../courses/courses";
import { Disc } from "../ui/card/Disc";
import { findStaff, jobLines, loadStaff, officeText, type Person, type StaffFile } from "./staff";

/** The directory and the subjects' names, once wanted; null: it did not load. */
export function useDirectory(wanted: boolean): { file?: StaffFile | null; subjects?: Record<string, string> } {
  const [file, setFile] = useState<StaffFile | null>(), [subjects, setSubjects] = useState<Record<string, string>>(), fetches = !file && wanted;
  useEffect(() => { if (fetches) void loadStaff().then(setFile), void loadCourses().then((ix) => setSubjects(ix?.names)); }, [fetches]);
  return { file, subjects };
}
/** The people for q; none until the directory is in, which the first typed search fetches. */
export function useStaffHits(q: string): ReturnType<typeof findStaff> & { loaded: boolean; count?: number } {
  const { file, subjects } = useDirectory(q.trim().length > 2);
  return useMemo(() => ({ ...findStaff(file?.people ?? [], q, subjects), loaded: !!file, count: file?.people.length }), [file, q, subjects]);
}

const icon = <Disc icon={UserRound} hue="teal" />;
/** line: staff.ts jobLines. peek: the row a phone's sheet opens down to. mixed: among other finds, whose icons tell a person from them. */
export const PersonRow = ({ p, line, peek, mixed, onPerson }: { p: Person; line: string; peek?: boolean; mixed?: boolean; onPerson: (p: Person) => void }) => (
  <ListItem label={p.name} description={line} data-peek={peek ? "open" : undefined} startContent={mixed && icon}
    endContent={p.offices && <Text color="secondary" hasTabularNumbers>{officeText(p.offices[0])}</Text>} onClick={() => onPerson(p)} />
);

/** onStaff: opens the whole directory, at these words. */
export function StaffHits({ q, hits, browse, all, count, onPerson, onStaff }: ReturnType<typeof useStaffHits> & { q: string; onPerson: (p: Person) => void; onStaff: (q: string) => void }) {
  if (browse) return <ListItem label="Staff directory" description={`${count ? `All ${count.toLocaleString("en-CA")}, by` : "By"} name or unit`} startContent={icon} onClick={() => onStaff("")} />;
  const lines = jobLines(hits);
  return (
    <>
      {hits.map((p, i) => <PersonRow key={`${p.url} ${p.name}`} p={p} line={lines[i]} mixed onPerson={onPerson} />)}
      {all && <ListItem label={`All ${all.toLocaleString("en-CA")} people for “${q.trim()}”`} startContent={icon} onClick={() => onStaff(q.trim())} />}
    </>
  );
}
