// Student clubs as rows of the search list (list.ts clubRows): a tap opens the clubs' panel at that club. "clubs" gives one row that opens it, and so does a last row where more clubs match.
import { ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Vectors } from "../map/places/query/meaning";
import { noticeDay } from "../notices/NoticesPanel";
import { Disc } from "../ui/card/Disc";
import { clubMeanings, clubRows, current, loadClubs, type Club } from "./list";

/** The clubs for q; none until the list is in, which the first typed search fetches. alone: no place matches q and it asks for nothing else, so what a club's
 *  name means counts too. */
export function useClubHits(q: string, alone: boolean, vectors: Vectors | null | undefined): ReturnType<typeof clubRows> & { loaded: boolean } {
  const [clubs, setClubs] = useState<Club[]>([]), wanted = !clubs.length && q.trim().length > 2;
  useEffect(() => { if (wanted) void loadClubs().then((f) => f && setClubs(current(f, noticeDay()))); }, [wanted]);
  const meanings = useMemo(() => (vectors && clubs.length ? clubMeanings(clubs, vectors) : undefined), [clubs, vectors]);
  return useMemo(() => ({ ...clubRows(clubs, q, alone ? meanings : undefined), loaded: clubs.length > 0 }), [clubs, q, alone, meanings]);
}

export function ClubHits({ q, hits, asked, all, onClubs }: ReturnType<typeof useClubHits> & { q: string; onClubs: (q: string) => void }) {
  const icon = <Disc icon={Users} hue="pink" />;
  if (asked) return <ListItem label="Student clubs" description="What each does, and every club A to Z" startContent={icon} onClick={() => onClubs("")} />;
  return (
    <>
      {hits.map((c) => <ListItem key={c.name} label={c.name} description={<Text type="supporting" color="secondary" maxLines={1}>{c.about ? `Student club · “${c.about}”` : "Student club"}</Text>} startContent={icon} onClick={() => onClubs(c.name)} />)}
      {all && <ListItem label={`All ${all} clubs for “${q.trim()}”`} startContent={icon} onClick={() => onClubs(q.trim())} />}
    </>
  );
}
