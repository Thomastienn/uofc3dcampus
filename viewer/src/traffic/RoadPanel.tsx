// The card of a road pin: what the City says of an incident or detour and how old that is, or a camera's live picture,
// loaded from the City's own address and kept nowhere.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Clock, ExternalLink } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Sources } from "../campus/facts/Sources";
import type { FactSource } from "../campus/facts/sources";
import { Header, size } from "../ui/Header";
import { isListed, roads, type Picked } from "./live";
import { dataset, SOURCES, type Camera, type Kind } from "./read";
import { ago, KIND, nameOf, reported, span, when } from "./say";

/** Now, moved on each minute while the tab is in view, so the ages on an open card stay right and its picture is current. */
function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => document.hidden || setNow(Date.now()), 60e3);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** The City takes a new picture each minute at the same address; ?t= makes the browser ask for it, or it shows its first one again. */
function Picture({ camera: c, now }: { camera: Camera; now: number }) {
  const [down, setDown] = useState(0); // the `now` whose picture failed: the next minute tries again
  return (
    <VStack gap={2}>
      {down === now ? <Text>The City's picture did not load. The camera may be down.</Text> : <>
        <img className="road-picture" src={`${c.url}?t=${now}`} alt={`Live picture of ${c.name}`} referrerPolicy="no-referrer" onError={() => setDown(now)} />
        <Text color="secondary">The time it was taken is printed on the picture.</Text>
      </>}
      <HStack><Button size={size} label="Open picture" icon={<ExternalLink size={16} />} href={c.url} target="_blank" rel="noopener noreferrer" /></HStack>
    </VStack>
  );
}

export function RoadPanel({ road, onClose }: { road: Picked; onClose: () => void }) {
  const { data } = useSyncExternalStore(roads.subscribe, roads.get), now = useNow();
  const list: Kind = `${road.kind}s`, { what, pace } = SOURCES[list];
  const sources: FactSource[] = [{ what, kind: "fact", source: "City of Calgary Open Data", url: dataset(list), date: `read ${when(road.at, now)}`, note: pace }];
  if (road.kind === "camera") sources.push({ what: "Picture", kind: "fact", source: "City of Calgary traffic camera", url: road.item.url, date: "its time is printed on it", note: "The City does not record the footage." });
  return (
    <VStack gap={4}>
      <Header title={nameOf(road)} sub={road.kind === "camera" && road.item.label ? `${KIND.camera} · ${road.item.label}` : KIND[road.kind]} onClose={onClose} />
      {data && !data.failed.includes(list) && !isListed(data, road) && <Text weight="semibold">{`The City no longer lists this ${road.kind} as current.`}</Text>}
      {road.kind === "camera" ? <Picture key={road.item.id} camera={road.item} now={now} /> : (
        <VStack gap={2}>
          {road.item.detail && <Text>{road.item.detail}</Text>}
          <HStack gap={2} vAlign="start">
            <Clock size={16} aria-hidden className="ui-fact-icon" />
            <VStack gap={0}>
              <Text hasTabularNumbers>{road.kind === "incident" ? reported(road.item, now) : span(road.item, now)}</Text>
              <Text color="secondary" hasTabularNumbers>{`From the City's list, read ${ago(road.at, now)}`}</Text>
            </VStack>
          </HStack>
        </VStack>
      )}
      <Sources list={sources} />
    </VStack>
  );
}
