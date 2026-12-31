// How full a lot likely is today at midday (Lot.expect, from every aerial photo, for today's kind of day): a verdict in
// words and a bar. LotDrawing: the lot drawn from above as on the 2026 photo (data/parking_seen.json, scripts/count_parked.py),
// north up, with every car the counter found where it stood. Years: a bar for each year's photo (all but 2026 flown May to August), shown in Details.
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { StackItem } from "@astryxdesign/core/Stack";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { Gauge } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { Guess } from "../../../ui/card/Guess";
import { fullness, loadSeen, loadYear, lotName, type DayKind, type Lot, type Photo, type Seen } from "./parking";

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
export function Years({ lot, photos }: { lot: Lot; photos: Photo[] }) {
  const shots = photos.filter((p) => lot.photos?.[p.year] != null);
  if (shots.length < 2) return null;
  return (
    <VStack gap={1}>
      <Text color="secondary">How full on each year’s photo</Text>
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

/** How full, as a bar with its share: the bar says it at a glance, striped for a guess. */
export const Full = ({ label, share, tone = "neutral", guess, isLabelHidden }: { label: string; share: number; tone?: "neutral" | "success" | "warning" | "error"; guess?: boolean; isLabelHidden?: boolean }) => (
  <ProgressBar className={guess ? "occupancy-bar ui-guess-bar" : "occupancy-bar"} label={label} isLabelHidden={isLabelHidden} value={Math.round(share * 100)} hasValueLabel={!isLabelHidden} variant={tone} />
);

/** What was counted on a past year's photo; undefined while it loads (or for no year), null when it did not. */
export function useYearSeen(year: number | null): Seen | null | undefined {
  const [got, setGot] = useState<{ year: number; seen: Seen | null }>();
  useEffect(() => {
    if (year !== null) void loadYear(year).then((seen) => setGot({ year, seen }));
  }, [year]);
  return got?.year === year ? got?.seen : undefined;
}

/** A picked lot while the map shows a past year (campus/years/): its cars on that year's photo, or that there is none. */
export function PastLot({ lot, photo, year }: { lot: Lot; photo?: Photo; year: number }) {
  const cars = lot.photos?.[year], seen = useYearSeen(photo ? year : null), f = fullness(lot, cars);
  return (
    <HStack gap={2} vAlign="start">
      <Gauge size={16} aria-hidden className="ui-fact-icon" />
      <StackItem size="fill">
        {!photo ? <Text>{`No aerial photo for ${year}.`}</Text> : cars == null ? <Text>{`This lot’s cars were not counted for ${year}.`}</Text> : (
          <VStack gap={2}>
            <Text weight="semibold" hasTabularNumbers>{`${cars.toLocaleString("en-CA")} ${cars === 1 ? "car" : "cars"} counted in ${year}`}</Text>
            {f && <Full label="Of today’s spaces" share={f.share} />}
            {seen && <Drawing lot={lot} seen={seen} />}
            <Text type="supporting">{`Aerial photo: ${photo.why}. Hours, prices and spaces are today’s.`}</Text>
          </VStack>
        )}
      </StackItem>
    </HStack>
  );
}

const toneOf = (share: number) => (share >= 0.9 ? "error" : share >= 0.7 ? "warning" : "success") as "error" | "warning" | "success";
/** How full a lot likely is at midday on that kind of day, in words and its bar's colour; null where the photos do not say. */
export function likelyFull(lot: Lot, kind: DayKind | null) {
  const likely = kind ? lot.expect?.[kind] : undefined, f = likely != null && lot.stalls ? fullness(lot, likely * lot.stalls.n) : null;
  return f && { ...f, tone: toneOf(f.share) };
}

const TODAY: Record<DayKind, string> = { term: "a class day", exams: "a weekday outside regular classes", summer: "a summer term day", off: "a weekend or holiday" };

/** The fullness fact of a picked lot: likely today where its expect has today's `kind`, else as on the 2026 photo; nothing for a
 *  lot the photo's count does not cover. */
export function LotSeen({ lot, kind }: { lot: Lot; kind: DayKind | null }) {
  const likely = likelyFull(lot, kind), f = likely ?? fullness(lot);
  if (!f || !lot.seen || !lot.stalls) return null;
  return (
    <VStack gap={1}>
      <HStack gap={2} vAlign="center">
        <Gauge size={18} aria-hidden className="ui-fact-icon" />
        <StackItem size="fill"><Text weight="semibold">
          {likely != null ? <Guess what="How full it is today is a guess" why={`Today is ${TODAY[kind!]}. It goes by the cars on past aerial photos of days like it. Nobody counts them live.`}>{f.say}</Guess> : f.say}{" at midday"}
        </Text></StackItem>
        <Text color="secondary" hasTabularNumbers>{likely != null ? <Guess>{`${pct(f.share)} full`}</Guess> : `${pct(f.share)} full`}</Text>
      </HStack>
      <Full isLabelHidden guess={likely != null} label={likely != null ? `Likely today, ${TODAY[kind!]}` : "How full"} share={f.share} tone={toneOf(f.share)} />
      {likely == null && <Text type="supporting">On an aerial photo of a September 2026 weekday, not live.</Text>}
    </VStack>
  );
}

/** The lot as the September 2026 photo has it. */
export function LotDrawing({ lot }: { lot: Lot }) {
  const [seen, setSeen] = useState<Seen | null>(null);
  useEffect(() => void loadSeen().then(setSeen), []);
  return seen && <VStack gap={1}><Drawing lot={lot} seen={seen} /><Text type="supporting">Drawn from the September 2026 aerial photo, north up.</Text></VStack>;
}
