// What to know about a route besides its steps, a line each: what may stop you (Warnings), what to read before trusting it (Caveats), and
// what else the way is like (WayFacts, inside the Steps fold with their source).
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Accessibility, Clock, Construction, DoorClosed, DoorOpen, IdCard, Siren, StairsArrowUpRight, TrafficCone, Umbrella } from "lucide-react";
import { Children, type ReactNode } from "react";
import { hoursNotes } from "../../campus/facts/hours/closed";
import { readOn } from "../../campus/facts/sources";
import { closedAt } from "../../map/places/closedAreas";
import { Guess } from "../../ui/card/Guess";
import { spotName, type UIState } from "../../ui/store";
import type { GroundLine } from "../ground";
import "../route.css";

type Route = NonNullable<UIState["route"]>;

const GROUND_ICON: Record<GroundLine["kind"], typeof Clock> = { barrier: Accessibility, rough: Accessibility, steps: StairsArrowUpRight, crossing: TrafficCone, covered: Umbrella };

/** One thing to know about the route, icon first: warnings on the warning colour, `quiet` ones (what it went round) grey. */
export function Note({ icon: Icon, text, quiet = false }: { icon: typeof Clock; text: ReactNode; quiet?: boolean }) {
  return (
    <HStack gap={2} vAlign="center" className={quiet ? undefined : "ui-warn"}>
      <Icon size={quiet ? 16 : 20} color={quiet ? "var(--color-icon-gray)" : "var(--color-icon-warning)"} aria-hidden style={{ flexShrink: 0 }} />
      <Text color={quiet ? "secondary" : undefined} weight={quiet ? undefined : "semibold"}>{text}</Text>
    </HStack>
  );
}

/** Nothing to say takes no room among the card's parts. */
const Group = ({ children }: { children: ReactNode }) => (Children.toArray(children).length ? <VStack gap={2}>{children}</VStack> : null);
const groundNotes = (r: Route, kinds: GroundLine["kind"][]) =>
  (r.ground ?? []).filter((g) => kinds.includes(g.kind)).map((g) => <Note key={g.text} icon={GROUND_ICON[g.kind]} text={g.text} quiet={g.kind !== "barrier"} />);
const hourNotes = (r: Route, warn: boolean) => hoursNotes(r.warnings ?? [], r.shut ?? [], r.buildings?.at(-1))
  .filter((n) => !n.quiet === warn).map((n) => <Note key={n.text} icon={n.closed ? DoorClosed : Clock} text={n.text} quiet={!warn} />);

export const Warnings = ({ r }: { r: Route }) => (
  <Group>
    {!!r.locked && <Note icon={IdCard} text={`Card or key needed: ${r.locked}`} />}
    {!!r.unsure && <Note icon={IdCard}
      text={<><Guess what="Not known if this door is open to the public" why="No map or photo we have read shows it as a public entrance.">May need a card</Guess>{`: ${r.unsure}`}</>} />}
    {!!r.emergency && <Note icon={Siren} text={`Leaves by ${r.emergency === 1 ? "an emergency exit" : `${r.emergency} emergency exits`}, which may sound an alarm`} />}
    {r.areas?.map((note) => <Note key={note} icon={Construction} text={`Crosses a closed area, as no other way was found: “${note}”`} />)}
    {r.stops.map((s) => ({ s, note: "kind" in s && closedAt(s.x, s.z)?.note })).filter(({ note }) => note && !r.areas?.includes(note))
      .map(({ s, note }) => <Note key={spotName(s)} icon={Construction} text={`${spotName(s)} is in a closed area: “${note}”`} />)}
    {groundNotes(r, ["barrier"])}
    {hourNotes(r, true)}
  </Group>
);

export const Caveats = ({ r }: { r: Route }) => (
  <Group>
    {!!r.guess && <Note icon={DoorOpen} quiet
      text={<>Look for the <Guess what="Where this door is, is a guess" why="No source draws it, so it is where the floor plan makes it likely.">{r.guess}</Guess></>} />}
    {r.short && <Note icon={DoorOpen} text="No way to one of the rooms is mapped, so this uses the corridor nearest it" quiet />}
    {groundNotes(r, ["rough"])}
  </Group>
);

export const WayFacts = ({ r }: { r: Route }) => (
  <Group>
    {groundNotes(r, ["steps", "crossing", "covered"])}
    {!!r.ground?.length && <Text type="supporting" color="secondary">{`Outside: © OpenStreetMap contributors, ${readOn(r.groundDay!)}`}</Text>}
    {hourNotes(r, false)}
  </Group>
);
