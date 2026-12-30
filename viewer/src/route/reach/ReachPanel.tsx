// The reach map's panel: the minutes slider, what the lines' colours mean, how many buildings are in reach, and the route options
// its walks go by. Folded on a phone it keeps the slider, so the map shows what the slider does.
import { HStack } from "@astryxdesign/core/HStack";
import { Slider } from "@astryxdesign/core/Slider";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Building2, Square } from "lucide-react";
import { reachQuery } from "../../camera/link";
import { Disc } from "../../ui/card/Disc";
import { Header } from "../../ui/Header";
import { RouteOptions } from "../tune/RouteOptions";
import { spotName, type Spot, type UIState } from "../../ui/store";
import { BANDS, reach, REACH_MAX, type ReachState } from "./live";
import { upTo } from "./search";

/** The lines' colours by minutes of walking; also in the Map key (ui/settings/Settings.tsx). */
export const ReachKey = () => (
  <HStack gap={3} wrap="wrap">
    {BANDS.map(({ to, color }, i) => (
      <HStack key={to} gap={1} vAlign="center">
        {/* an outline, as the first colour is lost on a dark panel and the last on a light one */}
        <Square size={14} fill={color} color="var(--color-icon-secondary)" strokeWidth={1.5} aria-hidden />
        <Text type="supporting" hasTabularNumbers>{`${i ? BANDS[i - 1].to + 1 : 0}–${to}${to === REACH_MAX ? " min" : ""}`}</Text>
      </HStack>
    ))}
  </HStack>
);

export function ReachPanel({ s, r, from }: { s: UIState; r: ReachState; from: Spot }) {
  const n = r.buildings.filter((m) => m <= upTo(r.max)).length;
  return (
    <VStack gap={3}>
      <VStack gap={3} data-peek>
        <Header title="Reach map" sub={`From ${spotName(from)}`} onClose={reach.close} share={reachQuery(from, r.max)} />
        {r.msg ? <Text>{r.msg}</Text> : (
          <Slider label={`Within ${r.max} min walk`} min={1} max={REACH_MAX} value={r.max} valueDisplay="none" width="100%"
            formatValue={(v) => `${v} min`} onChange={(v: number) => reach.setMax(v)} />
        )}
      </VStack>
      {!r.msg && <>
        <ReachKey />
        {r.busy ? <HStack gap={2} vAlign="center"><Spinner size="sm" /><Text color="secondary">Finding every walk…</Text></HStack>
          : <HStack gap={2} vAlign="center"><Disc icon={Building2} hue="purple" /><Text weight="semibold">{`${n} ${n === 1 ? "building" : "buildings"} in reach`}</Text></HStack>}
        <Text type="supporting" color="secondary">By mapped corridors and walkways, without doors known to need a card, buildings known to be closed by then or areas closed for construction.</Text>
      </>}
      <RouteOptions s={s} />
    </VStack>
  );
}
