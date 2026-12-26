// Student clubs as rows of the search list (list.ts clubRows): a tap opens the clubs' panel at that club. "clubs" gives all of them in one row.
import { ListItem } from "@astryxdesign/core/List";
import { Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { noticeDay } from "../notices/NoticesPanel";
import { Disc } from "../ui/card/Disc";
import { clubRows, current, loadClubs, type Club } from "./list";

/** The clubs for q; none until the list is in, which the first typed search fetches. */
export function useClubHits(q: string): ReturnType<typeof clubRows> & { count: number } {
  const [clubs, setClubs] = useState<Club[]>([]), wanted = !clubs.length && q.trim().length > 2;
  useEffect(() => { if (wanted) void loadClubs().then((f) => f && setClubs(current(f, noticeDay()))); }, [wanted]);
  return useMemo(() => ({ ...clubRows(clubs, q), count: clubs.length }), [clubs, q]);
}

export function ClubHits({ hits, asked, count, onClubs }: ReturnType<typeof useClubHits> & { onClubs: (q: string) => void }) {
  const icon = <Disc icon={Users} hue="pink" />;
  if (asked) return <ListItem label="Student clubs" description={count ? `All ${count}, by name` : "All, by name"} startContent={icon} onClick={() => onClubs("")} />;
  return hits.map((c) => <ListItem key={c.name} label={c.name} description="Student club" startContent={icon} onClick={() => onClubs(c.name)} />);
}
