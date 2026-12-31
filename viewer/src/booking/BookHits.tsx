// Bookable items as rows of the search list (bookable.ts findItems): one in a room on our plans picks that room, one
// with none opens its booking page. "bookable" finds them all, as
// one row that opens their own list (BookPanel.tsx).
import { ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { ExternalLink, KeyRound } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { actions, ui } from "../ui/store";
import { Disc } from "../ui/card/Disc";
import { Guess } from "../ui/card/Guess";
import { findItems, itemUrl, people, type Item } from "./bookable";
import { useBookable } from "./BookSection";

/** The items q names; none until the data is in. */
export function useBookHits(q: string) {
  const d = useBookable();
  return useMemo(() => (d ? findItems(d, q) : []), [d, q]);
}

/** One item: its name, for how many people at the row's end, and one line under it. sub: what it is and where, in search; in the list of its own kind (BookPanel.tsx)
 *  the group says that. isPlain: no icon there either. count: whether to say for how many. guess: how to say that its place is a guess: in words, by dashes on
 *  its name, or not at all, as the group does. hours: under it all, its free hours on `day`, which its card opens on.
 *  site: where it is booked, when not at the library. */
export function BookRow({ i, site, sub, isPlain, count = true, guess = "words", hours, day, onPick }: { i: Item; site?: string; sub?: string; isPlain?: boolean; count?: boolean; guess?: "words" | "dashes" | "none"; hours?: ReactNode; day?: string; onPick?: () => void }) {
  // the library writes a note after some names: "211B(Screen Casting NOT Available)"
  const [, name, note] = /^(.*\S)\s*\((.+)\)$/.exec(i.name) ?? [, i.name];
  const seats = count && !!i.capacity && people(i.capacity);
  const lines = [[sub, note, hours && seats].filter(Boolean).join(" · "), !i.label && "Not on the map: opens its booking page", i.guess && guess === "words" && <Guess>Location approximate</Guess>].filter(Boolean);
  const row = {
    label: i.guess && guess === "dashes" ? <Guess>{name}</Guess> : name, startContent: !isPlain && <Disc icon={i.label ? KeyRound : ExternalLink} hue="green" />,
    description: <>{lines.map((line, n) => <Text key={n} type="supporting" color="secondary" display="block">{line}</Text>)}{hours}</>,
    endContent: seats && !hours ? <Text type="supporting" color="secondary" hasTabularNumbers>{seats}</Text> : undefined, // the bars of a kind are all as wide
  };
  if (!i.label) return <ListItem {...row} href={itemUrl(i.eid, site)} target="_blank" rel="noopener noreferrer" />;
  const bName = ui.get().buildings.find((b) => b.id === i.b)?.name ?? i.b!;
  // level is not in the data: picking looks the room up by building, floor and label, and its panel has the level
  const pick = () => {
    actions.pickRoom({ b: i.b!, bName, f: i.f!, level: "", room: i.label! });
    const place = ui.get().place;
    if (place && !("kind" in place)) ui.set({ place: { ...place, eid: i.eid, day } });
    onPick?.();
  };
  return <ListItem {...row} onClick={pick} />;
}

/** hits: from useBookHits. onPick: after a room is picked, e.g. to empty the search field. onAll: opens their own list, a row in place of all of them. */
export function BookHits({ hits, onPick, onAll }: { hits: Item[]; onPick?: () => void; onAll?: () => void }) {
  const d = useBookable();
  if (!d) return null;
  if (onAll && hits.length === d.items.length) return <ListItem label="Book a room" description={`All ${hits.length} rooms and spaces to book`} startContent={<Disc icon={KeyRound} hue="green" />} onClick={onAll} />;
  return hits.map((i) => <BookRow key={i.eid} i={i} site={d.groups[i.gid]?.site} sub={[d.groups[i.gid]?.name, i.b].filter(Boolean).join(", ")} onPick={onPick} />);
}
