// How full each TFDL floor is now, on its building card: the library's own counts with their age and a link to its page,
// each floor's study areas under it, and the way to the least full one. all: false on the phone sheet until it is opened up: floors only.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Navigation } from "lucide-react";
import { useSyncExternalStore } from "react";
import { size } from "../ui/Header";
import type { Building, RoomRef } from "../ui/store";
import { AREAS, areaName, isLive, mostSpace } from "./areas";
import { occupancy } from "./live";
import { PAGE } from "./read";

const age = (at: number) => {
  const m = Math.max(0, Math.floor((Date.now() - at) / 60e3));
  return m ? `${m} min ago` : "just now";
};

/** closed: as the card's hours line says, so the two never disagree. */
export function OccupancySection({ b, all, closed, onFind }: { b: Building; all: boolean; closed: boolean; onFind: (to: RoomRef) => void }) {
  const { data, tried } = useSyncExternalStore(occupancy.subscribe, occupancy.get);
  const live = isLive(data), rows = live ? data.rows : [], best = mostSpace(rows);
  const area = best && AREAS[best.name], level = b.floors.find((f) => f.id === area?.f)?.level ?? "";
  /** "4th Floor, 440s"; a floor with no areas is its own name. */
  const bestName = best && (best.depth ? `${rows.slice(0, rows.indexOf(best)).reverse().find((r) => !r.depth)?.name}, ${areaName(best.name)}` : best.name);
  return (
    <VStack gap={2}>
      <VStack gap={0}>
        <Text weight="semibold">How full it is</Text>
        <Text type="supporting" hasTabularNumbers>{live ? `Updated ${age(data.at)}` : tried ? "No live data from the library right now" : "Reading the library’s counts…"}</Text>
      </VStack>
      {area && !closed && (
        <HStack gap={2} vAlign="center">
          <Button size={size} label="Find space" icon={<Navigation size={16} />} onClick={() => onFind({ b: b.id, bName: b.name, f: area.f, level, room: area.rooms[0] })} />
          <StackItem size="fill"><Text type="supporting" hasTabularNumbers>{`Least full: ${bestName}, ${best.percent}%`}</Text></StackItem>
        </HStack>
      )}
      {live && closed && <Text type="supporting">The library is closed now.</Text>}
      {rows.map((r) => r.depth === 0
        ? <ProgressBar key={r.name} label={r.name} value={r.percent} hasValueLabel formatValueLabel={(v) => `${r.status} · ${v}%`} variant="neutral" />
        : all && (
          <HStack key={r.name} gap={2} paddingInline={3}>
            <StackItem size="fill"><Text type="supporting">{areaName(r.name)}</Text></StackItem>
            <Text type="supporting" hasTabularNumbers>{`${r.percent}%`}</Text>
          </HStack>
        ))}
      <Link href={PAGE} isExternalLink>University of Calgary Libraries</Link>
    </VStack>
  );
}
