// The walk to a class from the one before it that day, where there is little time between the two (mine.ts between).
import { useEffect, useState } from "react";
import { minutes } from "../../route/prefs";
import { actions, ui } from "../../ui/store";
import { between, type weekWith } from "./mine";
import { idOf } from "./Week";

const building = (id: string) => ui.get().buildings.find((b) => b.id === id);

/** By the class it leads to (Week.tsx idOf). late: the walk takes longer than there is. A walk not found yet, or not at all, is left out. */
export function useWalks(days: ReturnType<typeof weekWith>): Map<string, { late: boolean; say: string }> {
  const pairs = days.flatMap(({ date, blocks }) => blocks.flatMap(({ x }, i) => {
    const from = blocks[i - 1]?.x, wait = from ? between(from, x) : null;
    return wait === null ? [] : [{ id: idOf(date, x), from: from.m.at!, way: `${from.m.at} ${x.m.at}`, wait }];
  }));
  const [took, setTook] = useState<Record<string, number>>({}), ways = [...new Set(pairs.map((p) => p.way))].sort().join();
  useEffect(() => {
    let live = true;
    for (const way of ways ? ways.split(",") : []) {
      const [a, b] = way.split(" ").map(building);
      if (a && b) void actions.walkBetween(a, b).then((w) => live && w && setTook((t) => ({ ...t, [way]: minutes(w.meters, ui.get().pace, w.seconds) })), () => {});
    }
    return () => void (live = false);
  }, [ways]);
  return new Map(pairs.flatMap(({ id, from, way, wait }) => {
    const m = took[way], late = m > wait;
    return m === undefined ? [] : [[id, { late, say: !late ? `About ${m} min walk from ${from}` : wait <= 0 ? `No time to walk from ${from}, about ${m} min away` : `Tight: about ${m} min to walk from ${from}, ${wait} min between classes` }]];
  }));
}
