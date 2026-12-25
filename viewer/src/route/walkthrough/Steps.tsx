// The route in words: the list of its steps, folded under the first of them, and where a walker is on it with the step that comes next.
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowUpDown, Building2, DoorOpen, ListOrdered, LocateFixed, LogOut, MapPin, StairsArrowDownLeft, StairsArrowUpRight, Trees, Waypoints, type LucideIcon } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Disc, type Hue } from "../../ui/card/Disc";
import { Fold } from "../../ui/card/Fold";
import { actions, ui, type UIState } from "../../ui/store";
import { minutes } from "../prefs";
import { stepAt, type Step } from "../steps";
import { VoiceButton, VoiceNote } from "../voice/VoiceButton";

type Walk = NonNullable<UIState["walk"]>;

export const FLOOR_ICON = (kind: "stair" | "elevator", down: boolean) => (kind === "elevator" ? ArrowUpDown : down ? StairsArrowDownLeft : StairsArrowUpRight);
/** Inside, outside and between floors in the strip's hues (WayStrip.tsx). */
const LOOK: Record<Exclude<Step["kind"], "stair" | "elevator">, [LucideIcon, Hue]> = { leave: [LogOut, "purple"], enter: [DoorOpen, "purple"], walk: [Trees, "green"], through: [Waypoints, "purple"], arrive: [MapPin, "orange"] };
const lookOf = (s: Step): [LucideIcon, Hue] => (s.kind === "stair" || s.kind === "elevator" ? [FLOOR_ICON(s.kind, !!s.down), "cyan"] : LOOK[s.kind]);
/** Metres of the route from s to s + d on the walk's track: the track counts storey heights too, the route's metres do not. */
const metres = (w: Walk, d: number) => Math.round((d / (w.max || 1)) * w.meters);

/** The walk as it goes on. App and RoutePanel draw with w, from before its latest steps (store.ts still), so that only what shows them draws again. */
export const useWalk = (w: Walk): Walk => useSyncExternalStore(ui.subscribe, () => ui.get().walk) ?? w;

/** Closed, the first step is read without a tap. `walking`: the step the walker is on is marked, and Progress says the next. A tap on a step moves the preview to it (`onOpen` opens it). */
export function Steps({ steps, w, walking, onOpen }: { steps: Step[]; w: Walk; walking: boolean; onOpen: () => void }) {
  w = useWalk(w);
  const { now } = stepAt(steps, w.cum, w.s), [open, setOpen] = useState(false);
  const [icon, hue]: [LucideIcon, Hue] = open || walking ? [ListOrdered, "gray"] : lookOf(steps[0]), more = steps.length - 1;
  return (
    <Fold isOpen={open} onOpenChange={setOpen} icon={icon} hue={hue} title={open || walking ? `Steps (${steps.length})` : steps[0].text}
      hint={open || walking ? undefined : `Then ${more} more ${more === 1 ? "step" : "steps"}`}>
      <List className="ui-steps" density="compact">
        {steps.map((x, k) => {
          const [icon, hue] = lookOf(x), after = metres(w, w.cum[x.i] - (k ? w.cum[steps[k - 1].end] : 0));
          return <ListItem key={k} label={<Text type="large">{x.text}</Text>} description={after >= 10 && x.kind !== "walk" ? `After ${after} m` : undefined} isSelected={walking && k === now}
            startContent={<Disc icon={icon} hue={hue} />} onClick={() => (onOpen(), actions.scrub(w.cum[x.i]))} />;
        })}
      </List>
    </Fold>
  );
}

/** Where the walker is and the time left, then the next step and the metres to it: "ES Floor 01, 2 min left; Leave ES on the south side, 40 m". */
export function Progress({ s, w, live }: { s: UIState; w: Walk; live: boolean }) {
  const r = s.route!, { here } = w, left = 1 - w.walked / (w.meters || 1), arrived = w.walked >= Math.round(w.meters);
  const Icon = live ? LocateFixed : here.b ? Building2 : Trees;
  const next = arrived ? undefined : r.steps?.[stepAt(r.steps, w.cum, w.s).next], Next = next && lookOf(next)[0];
  return (
    <VStack gap={1}>
      <HStack gap={2} vAlign="center">
        <Icon size={16} color={live ? "var(--color-icon-accent)" : "var(--color-icon-secondary)"} aria-label={live ? "You are here" : undefined} />
        <StackItem size="fill">
          <Text hasTabularNumbers color="secondary">{here.b ? `${here.b} Floor ${here.level}` : "Outside"}</Text>
        </StackItem>
        <Text color={arrived ? undefined : "secondary"} weight={arrived ? "semibold" : undefined} hasTabularNumbers>{arrived ? "Arrived" : `${minutes(w.meters * left, s.pace, (r.seconds ?? 0) * left)} min left`}</Text>
        <VoiceButton />
      </HStack>
      <VoiceNote />
      {next && Next && (
        <HStack gap={2} vAlign="start">
          <Next size={16} color="var(--color-icon-secondary)" aria-label="Next" />
          <StackItem size="fill"><Text weight="semibold">{next.text}</Text></StackItem>
          <Text weight="semibold" hasTabularNumbers>{`${metres(w, w.cum[next.i] - w.s)}\u00a0m`}</Text>
        </HStack>
      )}
    </VStack>
  );
}
