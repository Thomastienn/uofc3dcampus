// How full each TFDL floor is now, on its building card: the library's own counts with their age and a link to its page,
// each floor's study areas folded under it, and the way to the least full one.
import { Button } from "@astryxdesign/core/Button";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Navigation } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { size } from "../ui/Header";
import type { Building, RoomRef } from "../ui/store";
import { AREAS, areaName, isLive, mostSpace, tone } from "./areas";
import type { History } from "./history";
import { occupancy } from "./live";
import { PAGE } from "./read";
import { usual, usualLine, type Usual } from "./usual";

/** Who may come in after hours, last updated July 2024; the library's hours page still lists overnight access (read December 2026). */
const OVERNIGHT = "https://libanswers.ucalgary.ca/faq/211795";

const age = (at: number) => {
  const m = Math.max(0, Math.floor((Date.now() - at) / 60e3));
  return m ? `${m} min ago` : "just now";
};

/** How full it usually is now, worked out again each minute from the history read once while the card is up (`on`: it is
 *  TFDL's); null while too few weeks are kept. */
export function useUsual(on: boolean): Usual | null {
  const [now, setNow] = useState<Usual | null>(null);
  useEffect(() => {
    if (!on) return;
    let live = true, timer = 0;
    void fetch("/api/occupancy/history").then((r) => (r.ok ? (r.json() as Promise<History>) : null)).catch(() => null).then((h) => {
      if (!h || !live) return;
      const show = () => setNow(usual(h, new Date()));
      show();
      timer = window.setInterval(show, 60e3);
    });
    return () => { live = false; clearInterval(timer); };
  }, [on]);
  return now;
}

/** closed: as the card's hours line says, so the two never disagree. */
export function OccupancySection({ b, closed, usually, onFind }: { b: Building; closed: boolean; usually: Usual | null; onFind: (to: RoomRef) => void }) {
  const { data, tried } = useSyncExternalStore(occupancy.subscribe, occupancy.get);
  const live = isLive(data), rows = live ? data.rows : [], best = mostSpace(rows);
  const area = best && AREAS[best.name], level = b.floors.find((f) => f.id === area?.f)?.level ?? "";
  /** "4th Floor, 440s"; a floor with no areas is its own name. */
  const bestName = best && (best.depth ? `${rows.slice(0, rows.indexOf(best)).reverse().find((r) => !r.depth)?.name}, ${areaName(best.name)}` : best.name);
  return (
    <VStack gap={2}>
      <Text type="supporting" hasTabularNumbers>{live ? `Updated ${age(data.at)}` : tried ? "No live data from the library right now" : "Reading the library’s counts…"}</Text>
      {usually && <Text type="supporting" hasTabularNumbers>{usualLine(usually)}</Text>}
      {area && (
        // stacked: side by side, a phone cut the button's label short
        <VStack gap={1} hAlign="start">
          <Button size={size} label="Find space" icon={<Navigation size={16} />} onClick={() => onFind({ b: b.id, bName: b.name, f: area.f, level, room: area.rooms[0] })} />
          <Text type="supporting" hasTabularNumbers>{`Least full: ${bestName}, ${best.percent}%`}</Text>
        </VStack>
      )}
      {live && closed && (
        <Text type="supporting">
          During term, students and staff can still get in with a Unicard, at the east and west doors. <Link type="inherit" href={OVERNIGHT} isExternalLink>Overnight access, 2024</Link>
        </Text>
      )}
      {rows.map((r, i) => {
        if (r.depth) return null;
        const next = rows.findIndex((x, j) => j > i && !x.depth), areas = rows.slice(i + 1, next < 0 ? undefined : next);
        const bar = <ProgressBar className="occupancy-bar" label={r.name} value={r.percent} hasValueLabel formatValueLabel={(v) => `${r.status} · ${v}%`} variant={tone(r.status)} />;
        // a floor with no areas leaves the arrow's width free, so every bar is as long as the next
        if (!areas.length) return <VStack key={r.name} paddingInlineEnd={6}>{bar}</VStack>;
        return (
          <Collapsible key={r.name} defaultIsOpen={false} trigger={<VStack paddingInlineEnd={2}>{bar}</VStack>}>
            <VStack gap={2} paddingInlineStart={3} paddingInlineEnd={6} paddingBlock={1}>
              {areas.map((a) => (
                <HStack key={a.name} gap={2}>
                  <StackItem size="fill"><Text type="supporting">{areaName(a.name)}</Text></StackItem>
                  <Text type="supporting" hasTabularNumbers>{`${a.percent}%`}</Text>
                </HStack>
              ))}
            </VStack>
          </Collapsible>
        );
      })}
      <Link href={PAGE} isExternalLink>University of Calgary Libraries</Link>
    </VStack>
  );
}
