// People of the public staff directory as rows of the search list (staff.ts findStaff): a tap opens their card.
import { ListItem } from "@astryxdesign/core/List";
import { UserRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { loadCourses } from "../courses/courses";
import { Disc } from "../ui/card/Disc";
import { findStaff, jobLine, loadStaff, officeText, type Person, type StaffFile } from "./staff";

/** The people for q; none until the directory is in, which the first typed search fetches. */
export function useStaffHits(q: string): ReturnType<typeof findStaff> & { loaded: boolean } {
  const [file, setFile] = useState<StaffFile | null>(null), [subjects, setSubjects] = useState<Record<string, string>>(), wanted = !file && q.trim().length > 2;
  useEffect(() => { if (wanted) void loadStaff().then(setFile), void loadCourses().then((ix) => setSubjects(ix?.names)); }, [wanted]);
  return useMemo(() => ({ ...findStaff(file?.people ?? [], q, subjects), loaded: !!file }), [file, q, subjects]);
}

export const StaffHits = ({ hits, hint, onPerson }: { hits: Person[]; hint?: boolean; onPerson: (p: Person) => void }) => hint
  ? <ListItem label="Find university staff" description="Add a name, or a unit like “chemistry staff”" startContent={<Disc icon={UserRound} hue="teal" />} />
  : hits.map((p) => (
    <ListItem key={`${p.url} ${p.name}`} label={p.name} description={[p.offices && officeText(p.offices[0]), jobLine(p)].filter(Boolean).join(" · ")}
      startContent={<Disc icon={UserRound} hue="teal" />} onClick={() => onPerson(p)} />
  ));
