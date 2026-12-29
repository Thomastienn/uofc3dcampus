// The way at a glance: how long and when it gets there (Answer), then one bar, outside and inside in their colours and in proportion with
// their metres on them, stairs and elevators marked where they come, and under it only what the bar cannot say.
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { Building2, Snowflake, Trees, type LucideIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { campusIso } from "../../campus/facts/hours/hours";
import { sceneDate } from "../../life/clock";
import type { Hue } from "../../ui/card/Disc";
import { ui, type UIState } from "../../ui/store";
import { minutes } from "../prefs";
import { FLOOR_ICON } from "./Steps";
import { saysOutside, stretches } from "./stretches";
import "../route.css";

/** The minutes, large, then the metres and the arrival (campus time, by the minutes shown): of the whole route from its leave time, or of what is `left` of it from now. */
export function Answer({ s, left }: { s: UIState; left?: { meters: number; seconds: number } }) {
  const r = s.route!, { meters, seconds } = left ?? { meters: r.meters!, seconds: r.seconds }, min = minutes(meters, s.pace, seconds);
  const arrive = useSyncExternalStore(ui.subscribe, () => { // the clock goes on while the walk does
    const at = left || s.leaveAt === null ? sceneDate(location.search).getTime() : s.leaveAt;
    return campusIso(new Date(at + min * 60_000)).slice(11, 16);
  });
  return (
    <HStack gap={2} wrap="wrap" style={{ alignItems: "baseline" }}>
      <Text size="3xl" weight="bold" hasTabularNumbers>{`${min} min`}</Text>
      <Text color="secondary" hasTabularNumbers>{`${Math.round(meters)} m ${left ? "left " : ""}· arrive ${arrive}`}</Text>
    </HStack>
  );
}

const LOOK: Record<"outside" | "inside", [LucideIcon, Hue]> = { outside: [Trees, "green"], inside: [Building2, "purple"] };

export function WayStrip({ r, w, icy }: { r: NonNullable<UIState["route"]>; w: NonNullable<UIState["walk"]>; icy: boolean }) {
  const meters = r.meters!, outside = r.outside ?? 0, parts = stretches(r.steps ?? [], w.cum, meters, outside), ice = icy ? ", icy" : "";
  const out = outside >= 5 && `${Math.round(outside)} m outside${ice}`, said = saysOutside(parts);
  const under = [!said && out, r.via, !!r.stairs && `${r.stairs} ${r.stairs === 1 ? "floor" : "floors"} by stairs`, parts.some((x) => x.kind === "elevator") && "Elevator"].filter(Boolean).join(" · ");
  return (
    <VStack gap={1}>
      <VisuallyHidden>{[said && out, meters - outside >= 5 && `${Math.round(meters - outside)} m inside`].filter(Boolean).join(", ")}</VisuallyHidden>
      <HStack gap={0.5} vAlign="center" className="ui-way" aria-hidden>
        {parts.map((x, k) => {
          const long = "meters" in x, [look, hue] = long ? LOOK[x.kind] : [FLOOR_ICON(x.kind, x.down), "cyan" as const];
          const Icon = icy && x.kind === "outside" ? Snowflake : look;
          return (
            <span key={k} className={long ? "ui-way-part" : "ui-way-floor"}
              style={{ flexGrow: long ? x.meters : 0, background: `var(--color-background-${hue})`, color: `var(--color-icon-${hue})` }}>
              <span className="ui-way-say">
                <Icon size={16} />
                {/* as much of it as the stretch has room for (route.css) */}
                {long && <span>{`${Math.round(x.meters)} m`}<span>{` ${x.kind}`}</span>{x.kind === "outside" && ice && <span>{ice}</span>}</span>}
              </span>
            </span>
          );
        })}
      </HStack>
      {under && <Text type="supporting" color="secondary">{under}</Text>}
    </VStack>
  );
}
