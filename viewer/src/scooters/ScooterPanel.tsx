// The card of a scooter marker: what stands there, its range, when it and its feed last reported, and the operator's site.
// And the note over the map for when the markers alone would mislead (view.ts note).
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Bike, ExternalLink, Scooter } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Sources } from "../campus/facts/Sources";
import { Header, size } from "../ui/Header";
import { FEEDS, RADIUS_M } from "./feeds";
import { scooters } from "./live";
import type { Vehicle } from "./read";
import { ageOf, ago, feedLine, kindName, km, note, spotNow, type Answer } from "./view";

const nameOf = (v: Vehicle) => `${FEEDS.find((f) => f.op === v.op)!.name} ${kindName(v.kind)}`;

export function ScooterPanel({ picked, data }: { picked: Vehicle[]; data: Answer | null }) {
  const now = spotNow(picked, data), list = typeof now === "string" ? [] : now, shown = list.length ? list : picked;
  const feeds = FEEDS.filter((f) => shown.some((v) => v.op === f.op));
  const of = (op: string) => data?.feeds.find((f) => f.op === op);
  return (
    <VStack gap={4}>
      <Header title={shown.length > 1 ? `${shown.length} shared scooters and e-bikes` : nameOf(shown[0])} onClose={() => scooters.pick(null)}
        sub={now === "gone" ? "No longer listed here" : now === "unknown" ? "Not known if it is still here" : "Listed as free to unlock"} />
      {now === "gone" && <Text>The latest data lists nothing free at this spot. It may be rented, moved or out of service.</Text>}
      {list.length > 0 && (
        <List density="compact" edge="flush">
          {list.map((v, i) => {
            const range = v.range === null ? "Range not given" : `${km(v.range)} of range left`;
            return <ListItem key={i} startContent={v.kind === "e-bike" ? <Bike size={18} aria-hidden /> : <Scooter size={18} aria-hidden />}
              label={list.length > 1 ? `${nameOf(v)} · ${range}` : range}
              description={v.reported ? `It last reported ${ago(ageOf(data!, v.reported))}` : "Its last report time is not given"} />;
          })}
        </List>
      )}
      <VStack gap={0}>
        {feeds.map((f) => {
          const feed = of(f.op);
          return <Text key={f.op} type="supporting" hasTabularNumbers>{`${f.name}: ${feed ? feedLine(feed, data!) : "its feed did not answer"}`}</Text>;
        })}
      </VStack>
      <HStack gap={2} wrap="wrap">
        {feeds.map((f) => <Button key={f.op} size={size} label={`${f.name} website`} icon={<ExternalLink size={16} />} href={f.site} target="_blank" rel="noopener noreferrer" />)}
      </HStack>
      <Sources list={feeds.map((f) => {
        const updated = of(f.op)?.updated;
        return {
          what: `${f.name}: place, kind and range`, kind: "fact", source: `${f.name} public GBFS feed for Calgary`, url: f.bikes,
          date: updated ? `updated ${ago(ageOf(data!, updated))}` : "update time not known",
          note: `Left out: reserved or out of service ones, and those over ${RADIUS_M / 1e3} km from campus. No vehicle ids are kept.`,
        };
      })} />
    </VStack>
  );
}

/** Under search while the layer shows (view.ts showing). */
export function ScooterNote() {
  const { data, tried } = useSyncExternalStore(scooters.subscribe, scooters.get), say = note(data, tried);
  return say && <Card elevation="low" padding={2} className="ui-status"><Text hasTabularNumbers>{say}</Text></Card>;
}
