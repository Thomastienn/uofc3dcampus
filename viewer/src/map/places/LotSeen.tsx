// How full a lot was on one aerial photo (data/parking_seen.json, scripts/count_parked.py): a verdict in words, the count,
// and the lot drawn from above, north up, with every car the counter found where it stood. One day's look, said as such.
// Under it, how full the lot gets on a summer weekday and a bar for each year's photo (all but 2026 flown May to August).
import { StackItem } from "@astryxdesign/core/Stack";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { Gauge } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { fullness, lotName, type Lot, type Photo } from "./parking";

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

const pct = (share: number) => `${Math.round(share * 100)}%`;
const DAY: Record<Photo["when"], string> = { term: "fall term weekday", summer: "summer weekday", weekend: "weekend", holiday: "holiday", closed: "COVID-19 closure" };

/** One bar per year's photo, filled as full as the lot was on it; data-when colours it by the kind of day. */
function Years({ lot, photos }: { lot: Lot; photos: Photo[] }) {
  const shots = photos.filter((p) => lot.photos?.[p.year] != null);
  if (shots.length < 2) return null;
  return (
    <VStack gap={1}>
      <ol className="lot-years">
        {shots.map((p) => {
          const cars = lot.photos![p.year];
          const share = fullness(lot, cars)!.share;
          const say = `${p.year}, ${DAY[p.when]}${p.guess ? " (likely)" : ""}: ${cars.toLocaleString("en-CA")} ${cars === 1 ? "car" : "cars"}, ${pct(share)} full`;
          return (
            <li key={p.year} className="lot-years-year" data-when={p.when} title={`${say}. ${p.why}`}>
              <span className="lot-years-bar" style={{ "--share": share } as CSSProperties} aria-hidden />
              <span aria-hidden>{`’${p.year.slice(2)}`}</span>
              <VisuallyHidden>{say}</VisuallyHidden>
            </li>
          );
        })}
      </ol>
      <Text type="supporting">
        <span className="lot-years-key" data-when="term" /> Fall term <span className="lot-years-key" data-when="summer" /> Summer weekday{" "}
        <span className="lot-years-key" data-when="weekend" /> Weekend, holiday or COVID-19 closure
      </Text>
    </VStack>
  );
}

/** The fullness fact of a picked lot; nothing for a lot the photo's count does not cover. photos: Parking.photos. */
export function LotSeen({ lot, photos = [] }: { lot: Lot; photos?: Photo[] }) {
  const [seen, setSeen] = useState<Seen | null>(null);
  useEffect(() => void loadSeen().then(setSeen), []);
  const f = fullness(lot);
  if (!f || !lot.seen || !lot.stalls) return null;
  const summer = lot.summer && fullness(lot, lot.summer.cars);
  const yrs = lot.summer?.years ?? [];
  return (
    <HStack gap={2} vAlign="start">
      <Gauge size={16} aria-hidden className="ui-fact-icon" />
      <StackItem size="fill">
        <VStack gap={2}>
          <VStack gap={0}>
            <Text weight="semibold">{`${f.say} at midday in fall term`}</Text>
            <Text color="secondary" hasTabularNumbers>
              {`${lot.seen.cars.toLocaleString("en-CA")} ${lot.seen.cars === 1 ? "car" : "cars"} parked, ${f.share >= 0.99 ? "nearly every space taken"
                : `${lot.stalls.basis === "estimate" ? "about " : ""}${pct(f.share)} of the spaces`}`}
            </Text>
          </VStack>
          {seen && <Drawing lot={lot} seen={seen} />}
          {summer && (
            <VStack gap={0}>
              <Text weight="semibold">{`${summer.say} on summer weekdays`}</Text>
              <Text color="secondary" hasTabularNumbers>{`About ${pct(summer.share)} of the spaces on the ${yrs[0]}–${yrs.at(-1)} photos`}</Text>
            </VStack>
          )}
          <Years lot={lot} photos={photos} />
          <Text type="supporting">Cars counted on city aerial photos, one a year. The drawing is a weekday in mid-September 2026, the only photo taken during classes. Not a live count.</Text>
        </VStack>
      </StackItem>
    </HStack>
  );
}
