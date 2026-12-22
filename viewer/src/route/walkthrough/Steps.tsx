// The route in words: the list of its steps, folded under one heading, and where a walker is on it with the step that comes next.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowUpDown, Building2, Footprints, ListOrdered, LocateFixed, LogIn, LogOut, MapPin, StairsArrowDownLeft, StairsArrowUpRight, Trees, Waypoints } from "lucide-react";
import { actions, type UIState } from "../../ui/store";
import { minutes } from "../prefs";
import { stepAt, type Step } from "../steps";

type Walk = NonNullable<UIState["walk"]>;

const ICON: Record<Step["kind"], typeof Trees> = { leave: LogOut, enter: LogIn, walk: Footprints, through: Waypoints, stair: StairsArrowUpRight, elevator: ArrowUpDown, arrive: MapPin };
const iconOf = (s: Step) => (s.kind === "stair" && s.down ? StairsArrowDownLeft : ICON[s.kind]);
/** Metres of the route from s to s + d on the walk's track: the track counts storey heights too, the route's metres do not. */
const metres = (w: Walk, d: number) => Math.round((d / (w.max || 1)) * w.meters);

/** `walking`: the step the walker is on is marked. A tap on a step moves the preview to it (`onOpen` opens it). */
export function Steps({ steps, w, walking, onOpen }: { steps: Step[]; w: Walk; walking: boolean; onOpen: () => void }) {
  const { now } = stepAt(steps, w.cum, w.s);
  return (
    <Collapsible defaultIsOpen={false} trigger={
      <HStack gap={2} vAlign="center" paddingBlock={1}>
        <ListOrdered size={18} color="var(--color-icon-secondary)" aria-hidden />
        <Text weight="semibold">{`Steps (${steps.length})`}</Text>
      </HStack>
    }>
      <List className="ui-steps" density="compact">
        {steps.map((x, k) => {
          const Icon = iconOf(x), after = metres(w, w.cum[x.i] - (k ? w.cum[steps[k - 1].end] : 0));
          return <ListItem key={k} label={<Text>{x.text}</Text>} description={after >= 10 && x.kind !== "walk" ? `After ${after} m` : undefined} isSelected={walking && k === now}
            startContent={<Icon size={18} aria-hidden />} onClick={() => (onOpen(), actions.scrub(w.cum[x.i]))} />;
        })}
      </List>
    </Collapsible>
  );
}

/** Where the walker is and the time left, then the next step and the metres to it: "ES Floor 01, 2 min left; Leave ES on the south side, 40 m". */
export function Progress({ s, w, live }: { s: UIState; w: Walk; live: boolean }) {
  const r = s.route!, { here } = w, left = 1 - w.walked / (w.meters || 1), arrived = w.walked >= Math.round(w.meters);
  const Icon = live ? LocateFixed : here.b ? Building2 : Trees;
  const next = arrived ? undefined : r.steps?.[stepAt(r.steps, w.cum, w.s).next], Next = next && iconOf(next);
  return (
    <VStack gap={1}>
      <HStack gap={2} vAlign="center">
        <Icon size={16} color={live ? "var(--color-icon-accent)" : "var(--color-icon-secondary)"} aria-label={live ? "You are here" : undefined} />
        <StackItem size="fill">
          <Text hasTabularNumbers color="secondary">{here.b ? `${here.b} Floor ${here.level}` : "Outside"}</Text>
        </StackItem>
        <Text color={arrived ? undefined : "secondary"} weight={arrived ? "semibold" : undefined} hasTabularNumbers>{arrived ? "Arrived" : `${minutes(w.meters * left, s.pace, (r.seconds ?? 0) * left)} min left`}</Text>
      </HStack>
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
