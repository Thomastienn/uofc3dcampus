// The reach map's panel: the minutes slider, what the lines' colours mean, how many buildings are in reach, and the route options
// its walks go by. Folded on a phone it keeps the slider, so the map shows what the slider does.
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { Slider } from "@astryxdesign/core/Slider";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Square } from "lucide-react";
import { Header } from "../../ui/Header";
import { RouteOptions } from "../RouteOptions";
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
        <Header title="Reach map" sub={`From ${spotName(from)}`} onClose={reach.close} />
        {r.msg ? <Text>{r.msg}</Text> : (
          <Slider label={`Within ${r.max} min walk`} min={1} max={REACH_MAX} value={r.max} valueDisplay="none" width="100%"
            formatValue={(v) => `${v} min`} onChange={(v: number) => reach.setMax(v)} />
        )}
      </VStack>
      {!r.msg && <>
        <ReachKey />
        {r.busy ? <HStack gap={2} vAlign="center"><Spinner size="sm" /><Text color="secondary">Finding every walk…</Text></HStack>
          : <Text>{`${n} ${n === 1 ? "building" : "buildings"} in reach`}</Text>}
        <Text type="supporting" color="secondary">Lines follow mapped corridors and walkways. Ways through doors known to need a card, or into buildings known to be closed when you get there, are left out.</Text>
      </>}
      <Divider />
      <RouteOptions s={s} />
    </VStack>
  );
}
