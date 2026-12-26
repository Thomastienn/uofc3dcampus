// Student clubs as rows of the search list (list.ts clubRows): a tap opens the clubs' panel at that club. "clubs" gives one row that opens it.
import { ListItem } from "@astryxdesign/core/List";
import { Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { noticeDay } from "../notices/NoticesPanel";
import { Disc } from "../ui/card/Disc";
import { clubRows, current, loadClubs, type Club } from "./list";

/** The clubs for q; none until the list is in, which the first typed search fetches. */
export function useClubHits(q: string): ReturnType<typeof clubRows> & { loaded: boolean } {
  const [clubs, setClubs] = useState<Club[]>([]), wanted = !clubs.length && q.trim().length > 2;
  useEffect(() => { if (wanted) void loadClubs().then((f) => f && setClubs(current(f, noticeDay()))); }, [wanted]);
  return useMemo(() => ({ ...clubRows(clubs, q), loaded: clubs.length > 0 }), [clubs, q]);
}

export function ClubHits({ hits, asked, onClubs }: ReturnType<typeof useClubHits> & { onClubs: (q: string) => void }) {
  const icon = <Disc icon={Users} hue="pink" />;
  if (asked) return <ListItem label="Student clubs" description="Rooms, and every club A to Z" startContent={icon} onClick={() => onClubs("")} />;
  return hits.map((c) => <ListItem key={c.name} label={c.name} description="Student club" startContent={icon} onClick={() => onClubs(c.name)} />);
}
