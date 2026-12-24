// The sun map's card on the map: the day and time shown, the slider through the day, what the colours mean, the benches and seats in the
// sun, and how it is worked out. With another card open only the time and the slider stay.
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Slider } from "@astryxdesign/core/Slider";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Armchair, Info, Square, X } from "lucide-react";
import { memo, useSyncExternalStore } from "react";
import { sceneDate } from "../../../life/clock";
import { SpotItem } from "../../../map/places/cards/SpotItem";
import { Fold } from "../../../ui/card/Fold";
import { size } from "../../../ui/Header";
import { actions, spotKey, type UIState } from "../../../ui/store";
import { CAMPUS_TZ } from "../../facts/hours/hours";
import { clock, days, key, STEP } from "./day";
import { sunMap, type SunState } from "./live";

const dayName = new Intl.DateTimeFormat("en-CA", { timeZone: CAMPUS_TZ, weekday: "short", month: "short", day: "numeric" });

/** What to show, and of which day. Memo here and below: a drag of the slider draws the card on every frame, and these stay as they are. */
const Picks = memo(function Picks({ view, date }: { view: SunState["view"]; date: string }) {
  const picks = days(sceneDate(location.search).getTime());
  return (
    <HStack gap={2}>
      <StackItem style={{ flex: "2 1 auto" }}>
        <SegmentedControl className="seg-fit" size={size} layout="fill" label="What to show" value={view} onChange={(v) => sunMap.setView(v as SunState["view"])}>
          <SegmentedControlItem value="now" label="One time" />
          <SegmentedControlItem value="day" label="All day" />
        </SegmentedControl>
      </StackItem>
      <StackItem style={{ flex: "3 1 auto" }}>
        <SegmentedControl className="seg-fit" size={size} layout="fill" label="Day" value={date} onChange={(d) => sunMap.setDay(picks.find((p) => p.date === d)!)}>
          {picks.filter((p, i) => i === picks.findIndex((q) => q.date === p.date)).map((p) => <SegmentedControlItem key={p.date} value={p.date} label={p.name} />)}
        </SegmentedControl>
      </StackItem>
    </HStack>
  );
});

const Key = memo(({ view, light }: Pick<SunState, "view" | "light">) => (
  <HStack gap={3} wrap="wrap">
    {key(view, light).map((r) => (
      <HStack key={r.label} gap={1} vAlign="center">
        <Square size={14} fill={r.color} color={r.color} aria-hidden style={{ flexShrink: 0 }} />
        <Text type="supporting" hasTabularNumbers>{r.label}</Text>
      </HStack>
    ))}
  </HStack>
));

const Seats = memo(({ seats, now, narrow, you }: { seats: NonNullable<SunState["seats"]>; now: boolean; narrow: boolean; you: boolean }) => (
  <Fold defaultIsOpen={!narrow} icon={Armchair} hue="green" title={now ? `${seats.sunny} of ${seats.of} benches and seats in the sun` : "Sun on the nearest benches and seats"}
    hint={you ? "Nearest to you first" : "Nearest to the middle of the map first"}>
    <List density="compact">
      {seats.near.map(({ spot, m, say }) => <SpotItem key={spotKey(spot)} r={spot} sub={[say, ...spot.sub.split(" · ").slice(1).filter((x) => x !== "outdoors")].join(" · ")}
        end={<Text type="supporting" color="secondary" hasTabularNumbers>{`${Math.round(m)} m`}</Text>} onPick={() => actions.pickRoom(spot)} />)}
    </List>
  </Fold>
));

const How = memo(() => (
  <Fold defaultIsOpen={false} icon={Info} title="How this is worked out" hint="Calculated from shapes, not measured">
    <VStack gap={2} paddingBlockStart={1}>
      <Text>From where the sun stands, and the shapes of the land, the buildings and the trees. It shows where the sun would reach the ground under a clear sky.</Text>
      <Text>Trees are where a 2020 laser survey found them, as tall as it measured. How wide they are is our guess. Broadleaf trees count only while they have leaves, by the usual dates.</Text>
      <Text>Left out: clouds, buildings off the map, parked cars, and thin things such as lamp posts and bare branches. A building counts as solid down to the ground, so the ground under a bridge or a canopy shows as shade, and seats on or under a roof are not listed.</Text>
      <Text>Buildings are gray: only the ground is worked out.</Text>
    </VStack>
  </Fold>
));

export function SunCard({ s, narrow }: { s: UIState; narrow: boolean }) {
  const { day, light, at, view, busy, msg, seats } = useSyncExternalStore(sunMap.subscribe, sunMap.get), now = view === "now";
  if (!day) return null; // its code is still loading
  const small = s.insets.bottom > 0 || s.insets.left > 0; // a phone's sheet, or a wide screen's card under this one
  return (
    <Card elevation="med" padding={3} className="ui-status ui-sun">
      <VStack gap={2}>
        <HStack gap={2} vAlign="start">
          <StackItem size="fill">
            <Text weight="semibold" hasTabularNumbers>{`${now ? `Sun at ${clock(at)}` : "Hours of sun"} · ${dayName.format(at)}`}</Text>
            <Text type="supporting" color="secondary" hasTabularNumbers display="block">{`Sunrise ${clock(light.rise)} · Sunset ${clock(light.set)}`}</Text>
          </StackItem>
          {busy && <Spinner size="sm" />}
          <StackItem className="ui-tap"><IconButton size="sm" variant="ghost" label="Back to the normal map" tooltip="Back to the normal map" icon={<X size={16} />} onClick={() => actions.setMapMode("none")} /></StackItem>
        </HStack>
        {!small && <Picks view={view} date={day.date} />}
        {now && (
          <StackItem className="ui-tap">
            {/* in whole steps of the clock, its ends at the sunrise and the sunset themselves */}
            <Slider label="Time of day" isLabelHidden min={Math.floor(light.rise / STEP)} max={Math.ceil(light.set / STEP)} value={Math.round(at / STEP)}
              formatValue={(v) => clock(Math.min(light.set, Math.max(light.rise, v * STEP)))} onChange={(v: number) => sunMap.setAt(v * STEP)} valueDisplay="none" width="100%" />
          </StackItem>
        )}
        {msg && <Text>{msg}</Text>}
        {now && (at === light.rise || at === light.set) && <Text>{at === light.rise ? "The sun is only coming up. Move the slider to see it reach the ground." : "The sun is going down, and no longer reaches the ground."}</Text>}
        <Key view={view} light={light} />
        {!small && seats && <Seats seats={seats} now={now} narrow={narrow} you={s.gps.fixed} />}
        {!small && <How />}
      </VStack>
    </Card>
  );
}
