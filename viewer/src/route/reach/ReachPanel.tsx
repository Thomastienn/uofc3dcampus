// The reach map's panel: how many buildings are in reach, the minutes slider, what the lines' colours mean, how the walks were worked out
// behind a tap, and the route options they go by. Folded on a phone it keeps the slider, so the map shows what the slider does.
import { HStack } from "@astryxdesign/core/HStack";
import { Slider } from "@astryxdesign/core/Slider";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Square } from "lucide-react";
import { reachQuery } from "../../camera/link";
import { Guess } from "../../ui/card/Guess";
import { Header } from "../../ui/Header";
import { RouteOptions } from "../tune/RouteOptions";
import { spotName, type Spot, type UIState } from "../../ui/store";
import { BANDS, reach, REACH_MAX, type ReachState } from "./live";
import { upTo } from "./search";

/** The lines' colours by minutes of walking; also in the Map key (ui/settings/tabs/MapTab.tsx). */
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
  const n = r.buildings.filter((m) => m <= upTo(r.max)).length, found = !r.msg && !r.busy;
  return (
    <VStack gap={3}>
      <VStack gap={3} data-peek>
        <Header title={found ? `${n} ${n === 1 ? "building" : "buildings"} within ${r.max} min` : "Reach map"} sub={`Walking from ${spotName(from)}`} onClose={reach.close} share={reachQuery(from, r.max)} />
        {r.msg ? <Text>{r.msg}</Text> : (
          <Slider label="Minutes of walking" isLabelHidden min={1} max={REACH_MAX} value={r.max} valueDisplay="none" width="100%"
            formatValue={(v) => `${v} min`} onChange={(v: number) => reach.setMax(v)} />
        )}
      </VStack>
      {!r.msg && <>
        <ReachKey />
        {r.busy ? <HStack gap={2} vAlign="center"><Spinner size="sm" /><Text color="secondary">Finding every walk…</Text></HStack>
          : <Text color="secondary"><Guess what="Worked out from mapped ways" why="By mapped corridors and walkways, without doors known to need a card, buildings known to be closed by then or areas closed for construction.">Estimated walks</Guess></Text>}
      </>}
      <RouteOptions s={s} />
    </VStack>
  );
}
