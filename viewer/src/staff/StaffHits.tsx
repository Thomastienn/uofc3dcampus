// People of the public staff directory as rows of the search list (staff.ts findStaff): a tap opens their card.
import { ListItem } from "@astryxdesign/core/List";
import { UserRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { findStaff, jobLine, loadStaff, officeText, type Person, type StaffFile } from "./staff";

/** The people for q; none until the directory is in, which the first typed search fetches. */
export function useStaffHits(q: string): ReturnType<typeof findStaff> {
  const [file, setFile] = useState<StaffFile | null>(null), wanted = !file && q.trim().length > 2;
  useEffect(() => { if (wanted) void loadStaff().then(setFile); }, [wanted]);
  return useMemo(() => findStaff(file?.people ?? [], q), [file, q]);
}

export const StaffHits = ({ hits, onPerson }: { hits: Person[]; onPerson: (p: Person) => void }) => hits.map((p) => (
  <ListItem key={`${p.url} ${p.name}`} label={p.name} description={[p.offices && officeText(p.offices[0]), jobLine(p)].filter(Boolean).join(" · ")}
    startContent={<UserRound size={18} />} onClick={() => onPerson(p)} />
));
