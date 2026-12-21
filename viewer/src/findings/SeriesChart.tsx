// A finding over time: a line per unbroken run, the scale's ends beside it and the same in words under it. A screen reader gets every figure.
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import type { Series } from "../../../schema/findings.ts";
import { amount } from "./found";
import { caption, runs, scale } from "./series";

const W = 100, H = 40;

export function SeriesChart({ label, unit, series }: { label: string; unit?: string; series: Series[] }) {
  if (series.reduce((n, s) => n + s.points.length, 0) < 2) return null; // one figure is its text above
  const { from, to, low, high } = scale(series), x = (y: number) => ((y - from) / (to - from || 1)) * W, y = (v: number) => H - ((v - low) / (high - low || 1)) * H;
  return (
    <VStack gap={1}>
      <HStack gap={2} vAlign="stretch">
        <VStack vAlign="between" hAlign="end" aria-hidden>
          <Text type="supporting" hasTabularNumbers>{amount(high)}</Text>
          <Text type="supporting" hasTabularNumbers>{amount(low)}</Text>
        </VStack>
        <StackItem size="fill">
          <VStack gap={0.5}>
            <svg className="ui-series" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
              {series.map((s, i) => runs(s).map((r) => (
                // a figure on its own is a line of no length, drawn as a dot by its round ends
                <polyline key={`${i} ${r[0][0]}`} data-other={i % 2 ? "" : undefined} points={(r.length > 1 ? r : [r[0], r[0]]).map(([yr, v]) => `${x(yr)},${y(v)}`).join(" ")} />
              )))}
            </svg>
            <HStack hAlign="between" aria-hidden>
              <Text type="supporting" hasTabularNumbers>{from}</Text>
              <Text type="supporting" hasTabularNumbers>{to}</Text>
            </HStack>
          </VStack>
        </StackItem>
      </HStack>
      <Text type="supporting" hasTabularNumbers>{caption({ unit, series })}</Text>
      <VisuallyHidden>{`${label}, every figure: ${series.flatMap((s) => s.points.map(([yr, v]) => `${yr}, ${amount(v, unit)}`)).join("; ")}.`}</VisuallyHidden>
    </VStack>
  );
}
