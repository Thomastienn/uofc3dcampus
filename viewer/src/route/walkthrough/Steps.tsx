// The route in words: the list of its steps, folded under the first of them. The one a walker comes to next leads WalkCard.tsx.
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowUpDown, DoorOpen, ListOrdered, LogOut, MapPin, StairsArrowDownLeft, StairsArrowUpRight, Trees, Waypoints, type LucideIcon } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Disc, type Hue } from "../../ui/card/Disc";
import { Fold } from "../../ui/card/Fold";
import { planFold } from "../../ui/card/kept";
import { actions, openWalk, ui, type UIState } from "../../ui/store";
import { stepAt, type Step } from "../steps";
import { WayFacts } from "./Notes";

export type Walk = NonNullable<UIState["walk"]>;

export const FLOOR_ICON = (kind: "stair" | "elevator", down: boolean) => (kind === "elevator" ? ArrowUpDown : down ? StairsArrowDownLeft : StairsArrowUpRight);
/** Inside, outside and between floors in the strip's hues (WayStrip.tsx). */
const LOOK: Record<Exclude<Step["kind"], "stair" | "elevator">, [LucideIcon, Hue]> = { leave: [LogOut, "purple"], enter: [DoorOpen, "purple"], walk: [Trees, "green"], through: [Waypoints, "purple"], arrive: [MapPin, "orange"] };
export const lookOf = (s: Step): [LucideIcon, Hue] => (s.kind === "stair" || s.kind === "elevator" ? [FLOOR_ICON(s.kind, !!s.down), "cyan"] : LOOK[s.kind]);
/** Metres of the route from s to s + d on the walk's track: the track counts storey heights too, the route's metres do not. */
export const metres = (w: Walk, d: number) => Math.round((d / (w.max || 1)) * w.meters);

/** The walk as it goes on. App and RoutePanel draw with w, from before its latest steps (store.ts still), so that only what shows them draws again. */
export const useWalk = (w: Walk): Walk => useSyncExternalStore(ui.subscribe, () => ui.get().walk) ?? w;

/** Closed, the first step is read without a tap. `walking`: the step the walker is on is marked, and WalkCard says the next. A tap on a step opens the walk there.
 *  What else the way is like comes under the list; with a single step that is all there is to show, and no fold. */
export function Steps({ r, w, walking }: { r: NonNullable<UIState["route"]>; w: Walk; walking: boolean }) {
  w = useWalk(w);
  const steps = r.steps ?? [], { now } = stepAt(steps, w.cum, w.s), keep = planFold("steps"), [open, setOpen] = useState(!walking && keep.defaultIsOpen);
  if (steps.length < 2) return <WayFacts r={r} />;
  const [icon, hue]: [LucideIcon, Hue] = open || walking ? [ListOrdered, "gray"] : lookOf(steps[0]), more = steps.length - 1;
  return (
    <VStack data-peek={walking ? undefined : "open"}>
      <Fold isOpen={open} onOpenChange={(on) => (setOpen(on), walking || keep.onOpenChange(on))} icon={icon} hue={hue} title={open || walking ? `All ${steps.length} steps` : steps[0].text}
        hint={open || walking ? undefined : `Then ${more} more ${more === 1 ? "step" : "steps"}`}>
        <VStack gap={2} paddingBlock={2}>
          <List className="ui-steps" density="compact">
            {steps.map((x, k) => {
              const [icon, hue] = lookOf(x), after = metres(w, w.cum[x.i] - (k ? w.cum[steps[k - 1].end] : 0));
              return <ListItem key={k} label={<Text type="large">{x.text}</Text>} description={after >= 10 && x.kind !== "walk" ? `After ${after} m` : undefined} isSelected={walking && k === now}
                startContent={<Disc icon={icon} hue={hue} />} onClick={() => (openWalk(), actions.scrub(w.cum[x.i]))} />;
            })}
          </List>
          <WayFacts r={r} />
        </VStack>
      </Fold>
    </VStack>
  );
}
