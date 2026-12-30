// How full each TFDL floor is now, on its building card: the library's own counts with their age and a link to its page,
// a bar per floor with its study areas folded under it, and a button that shows the least full one on the map.
import { Button } from "@astryxdesign/core/Button";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { MapPin } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Guess } from "../ui/card/Guess";
import { size } from "../ui/Header";
import { actions, type Building } from "../ui/store";
import { AREAS, areaName, isLive, mostSpace, tone } from "./areas";
import type { History } from "./history";
import { occupancy } from "./live";
import { PAGE, type Row } from "./read";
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

/** A floor, or an area of one, on one line: its name, how full it is as a bar, and the number. The library's word for it colours the bar, and stands under the name of one that is not quiet. emptiest: bold, as the button over the floors names it. */
const Bar = ({ r, name = r.name, emptiest }: { r: Row; name?: string; emptiest: boolean }) => (
  <HStack gap={2} vAlign="center">
    <VStack gap={0} className="occupancy-name">
      <Text type={r.depth ? "supporting" : "body"} weight={emptiest ? "semibold" : undefined}>{name}</Text>
      {tone(r.status) !== "success" && <Text type="supporting">{r.status}</Text>}
    </VStack>
    <StackItem size="fill"><ProgressBar className="occupancy-bar" label={`${name}, ${r.status}`} isLabelHidden value={r.percent} variant={tone(r.status)} /></StackItem>
    <Text className="occupancy-percent" justify="end" weight={emptiest ? "semibold" : undefined} hasTabularNumbers>{`${r.percent}%`}</Text>
  </HStack>
);

/** closed: as the card's hours line says, so the two never disagree. */
export function OccupancySection({ b, closed, usually }: { b: Building; closed: boolean; usually: Usual | null }) {
  const { data, tried } = useSyncExternalStore(occupancy.subscribe, occupancy.get);
  const live = isLive(data), rows = live ? data.rows : [], best = mostSpace(rows);
  const area = best && AREAS[best.name], level = b.floors.find((f) => f.id === area?.f)?.level ?? "";
  /** "4th Floor, 440s"; a floor with no areas is its own name. */
  const bestName = best && (best.depth ? `${rows.slice(0, rows.indexOf(best)).reverse().find((r) => !r.depth)?.name}, ${areaName(best.name)}` : best.name);
  /** The floor the least full area is on. */
  const bestFloor = best && rows.slice(0, rows.indexOf(best) + 1).reverse().find((r) => !r.depth);
  return (
    <VStack gap={2}>
      {area && (
        <Button size={size} label={`Show the emptiest: ${bestName}, ${best.percent}%`} icon={<MapPin size={16} />} onClick={() => actions.pickRoom({ b: b.id, bName: b.name, f: area.f, level, room: area.rooms[0] })} />
      )}
      {usually && <Text type="supporting" hasTabularNumbers>{usualLine(usually).map((x, i) => (i === 1 ? <Guess key={i} what="How full it usually is, is a guess" why="It is the middle of the library’s own counts at this time in past weeks.">{x}</Guess> : x))}</Text>}
      {live && closed && (
        <Text type="supporting">
          During term, students and staff can still get in with a Unicard, at the east and west doors. <Link type="inherit" href={OVERNIGHT} isExternalLink>Overnight access, 2024</Link>
        </Text>
      )}
      <VStack gap={0} className="occupancy-floors">
        {rows.map((r, i) => {
          if (r.depth) return null;
          const next = rows.findIndex((x, j) => j > i && !x.depth), areas = rows.slice(i + 1, next < 0 ? undefined : next);
          const bar = <Bar r={r} emptiest={r === bestFloor} />;
          // a floor with no areas leaves the arrow's width free, so every bar is as long as the next
          if (!areas.length) return <VStack key={r.name} className="occupancy-floor" vAlign="center" paddingInlineEnd={6}>{bar}</VStack>;
          return (
            <Collapsible key={r.name} defaultIsOpen={false} trigger={<VStack paddingInlineEnd={2}>{bar}</VStack>}>
              <VStack gap={2} paddingInlineEnd={6} paddingBlock={1}>
                {areas.map((a) => <Bar key={a.name} r={a} name={areaName(a.name)} emptiest={a === best} />)}
              </VStack>
            </Collapsible>
          );
        })}
      </VStack>
      <Text type="supporting" hasTabularNumbers>
        {live ? `Updated ${age(data.at)} · ` : tried ? "No live data from the library right now · " : "Reading the library’s counts… "}<Link type="inherit" href={PAGE} isExternalLink>University of Calgary Libraries</Link>
      </Text>
    </VStack>
  );
}
