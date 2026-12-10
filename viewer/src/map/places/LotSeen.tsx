// How full a lot was on one aerial photo (data/parking_seen.json, scripts/count_parked.py): a verdict in words, the count,
// and the lot drawn from above, north up, with every car the counter found where it stood. One day's look, said as such.
import { StackItem } from "@astryxdesign/core/Stack";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Gauge } from "lucide-react";
import { useEffect, useState } from "react";
import { fullness, lotName, type Lot } from "./parking";

/** fields names each car's numbers ("x", "z", "heading", "length", "width", ...); outline: world metres, x east, z south. */
interface Seen { fields: string[]; lots: Record<string, { cars: number[][]; outline: number[][] }> }

let loading: Promise<Seen | null> | undefined;
const loadSeen = () => (loading ??= fetch("/parking_seen.json").then((r) => r.json() as Promise<Seen>).catch(() => null));
/** Metres of ground shown around the outline. */
const PAD = 3;

/** The lot's outlines from above with each car at its place and heading, as SVG in world metres. */
function Drawing({ lot, seen }: { lot: Lot; seen: Seen }) {
  const parts = lot.osm.flatMap((o) => (o.id && seen.lots[o.id] ? [seen.lots[o.id]] : []));
  const pts = parts.flatMap((p) => p.outline);
  if (!pts.length) return null;
  const [x0, z0] = [Math.min(...pts.map((p) => p[0])) - PAD, Math.min(...pts.map((p) => p[1])) - PAD];
  const [w, h] = [Math.max(...pts.map((p) => p[0])) + PAD - x0, Math.max(...pts.map((p) => p[1])) + PAD - z0];
  const [x, z, deg, len, wid] = ["x", "z", "heading", "length", "width"].map((f) => seen.fields.indexOf(f));
  const cars = parts.reduce((n, p) => n + p.cars.length, 0);
  return (
    <svg className="lot-seen" viewBox={`${x0} ${z0} ${w} ${h}`} role="img" aria-label={`${lotName(lot)} from above, north up, with ${cars} parked cars`}>
      {parts.map((p, i) => <polygon key={i} className="lot-seen-ground" points={p.outline.join(" ")} />)}
      {parts.flatMap((p) => p.cars).map((c, i) => (
        <rect key={i} className="lot-seen-car" x={-c[len] / 2} y={-c[wid] / 2} width={c[len]} height={c[wid]} rx={0.5}
          transform={`translate(${c[x]} ${c[z]}) rotate(${c[deg]})`} />
      ))}
    </svg>
  );
}

/** The fullness fact of a picked lot; nothing for a lot the photo's count does not cover. */
export function LotSeen({ lot }: { lot: Lot }) {
  const [seen, setSeen] = useState<Seen | null>(null);
  useEffect(() => void loadSeen().then(setSeen), []);
  const f = fullness(lot);
  if (!f || !lot.seen || !lot.stalls) return null;
  return (
    <HStack gap={2} vAlign="start">
      <Gauge size={16} aria-hidden className="ui-fact-icon" />
      <StackItem size="fill">
        <VStack gap={2}>
          <VStack gap={0}>
            <Text weight="semibold">{`${f.say} around midday`}</Text>
            <Text color="secondary" hasTabularNumbers>
              {`${lot.seen.cars.toLocaleString("en-CA")} ${lot.seen.cars === 1 ? "car" : "cars"} parked, ${f.share >= 0.99 ? "nearly every space taken"
                : `${lot.stalls.basis === "estimate" ? "about " : ""}${Math.round(f.share * 100)}% of the spaces`}`}
            </Text>
          </VStack>
          {seen && <Drawing lot={lot} seen={seen} />}
          <Text type="supporting">Each mark is a car counted on a city aerial photo of a weekday in mid-September 2026. One day’s look, not a live count.</Text>
        </VStack>
      </StackItem>
    </HStack>
  );
}
