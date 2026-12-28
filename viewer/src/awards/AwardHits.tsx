// The search row that opens the awards (list.ts asksAwards), at what else was typed: "engineering" of "engineering scholarships".
import { ListItem } from "@astryxdesign/core/List";
import { Award as Medal } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Disc } from "../ui/card/Disc";
import { about, asksAwards, loadAwards, type AwardsFile } from "./list";

/** asked: q asks for awards, so their row goes on top. The list is fetched by then, so it opens at once. */
export function useAwardHits(q: string) {
  const asked = asksAwards(q), [file, setFile] = useState<AwardsFile | null>(null);
  useEffect(() => { if (asked && !file) void loadAwards().then(setFile); }, [asked, file]);
  return useMemo(() => ({ asked, find: about(q).join(" "), count: file?.awards.length }), [asked, q, file]);
}

export const AwardHits = ({ find, count, onAwards }: ReturnType<typeof useAwardHits> & { onAwards: (find: string) => void }) => (
  <ListItem label="Scholarships and awards" description={find ? `Those for “${find}”` : `${count ? `All ${count.toLocaleString("en-CA")}, by` : "By"} faculty, year and type`} startContent={<Disc icon={Medal} hue="pink" />} onClick={() => onAwards(find)} />
);
