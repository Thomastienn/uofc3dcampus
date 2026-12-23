// The way at a glance: one bar, outside and inside in their colours and in proportion, stairs and elevators marked where they come,
// and under it the same in words.
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Building2, Snowflake, Trees, Waypoints, type LucideIcon } from "lucide-react";
import type { Hue } from "../../ui/card/Disc";
import type { UIState } from "../../ui/store";
import { FLOOR_ICON } from "./Steps";
import { stretches } from "./stretches";
import "../route.css";

const LOOK: Record<"outside" | "inside", [LucideIcon, Hue]> = { outside: [Trees, "green"], inside: [Building2, "purple"] };

export function WayStrip({ r, w, icy }: { r: NonNullable<UIState["route"]>; w: NonNullable<UIState["walk"]>; icy: boolean }) {
  const meters = r.meters!, outside = r.outside ?? 0, parts = stretches(r.steps ?? [], w.cum, meters, outside);
  const lift = parts.some((x) => x.kind === "elevator");
  const word = (Icon: LucideIcon, hue: Hue, text: string) => (
    <HStack gap={1} vAlign="center">
      <Icon size={16} color={`var(--color-icon-${hue})`} aria-hidden />
      <Text type="supporting" color="secondary" hasTabularNumbers>{text}</Text>
    </HStack>
  );
  return (
    <VStack gap={2}>
      <HStack gap={0.5} vAlign="center" className="ui-way" aria-hidden>
        {parts.map((x, k) => {
          const [Icon, hue] = "meters" in x ? LOOK[x.kind] : [FLOOR_ICON(x.kind, x.down), "cyan" as const];
          return (
            <span key={k} className={"meters" in x ? "ui-way-part" : "ui-way-floor"}
              style={{ flexGrow: "meters" in x ? x.meters : 0, background: `var(--color-background-${hue})`, color: `var(--color-icon-${hue})` }}>
              <Icon size={16} />
            </span>
          );
        })}
      </HStack>
      <HStack gap={3} wrap="wrap">
        {outside >= 5 && word(icy ? Snowflake : Trees, "green", `${Math.round(outside)} m outside${icy ? ", icy" : ""}`)}
        {meters - outside >= 5 && word(Building2, "purple", `${Math.round(meters - outside)} m inside`)}
        {!!r.stairs && word(FLOOR_ICON("stair", false), "cyan", `${r.stairs} ${r.stairs === 1 ? "floor" : "floors"} by stairs`)}
        {lift && word(FLOOR_ICON("elevator", false), "cyan", "Elevator")}
        {r.via && word(Waypoints, "gray", r.via)}
      </HStack>
    </VStack>
  );
}
