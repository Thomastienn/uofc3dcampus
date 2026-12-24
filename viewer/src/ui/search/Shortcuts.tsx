// What search offers before anything is typed: a strip of chips on the map, and under the empty field the places used lately and a
// grid of topics, with everything else search finds under More.
import { Button } from "@astryxdesign/core/Button";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ChartNoAxesColumn, Ellipsis, Gamepad2, Gauge, UsersRound } from "lucide-react";
import { useState } from "react";
import { HitItem } from "../../map/places/cards/SpotItem";
import { findRecent, readRecent } from "../../route/start/recent";
import { Disc } from "../card/Disc";
import { size } from "../Header";
import { MAIN } from "../../campus/sites";
import { game } from "../../explore/game/live";
import { actions, hitKey, ui, type Hit } from "../store";
import { MORE, TOPICS, type Topic } from "./topics";

/** A panel picked in More's menu: the menu gives the focus back to its button, which would keep the shortcuts open over the panel. */
const then = (open: () => void) => () => {
  open();
  requestAnimationFrame(() => document.querySelector<HTMLElement>(".ui-chips :focus")?.blur());
};

/** The topics on the plain map, in one row that scrolls sideways. isHidden: its room is kept. */
export const Strip = ({ onTopic, isHidden }: { onTopic: (t: Topic) => void; isHidden: boolean }) => (
  <HStack gap={2} className="ui-strip" data-hidden={isHidden || undefined} role="group" aria-label="Find on campus">
    {TOPICS.map((t) => <Button key={t.label} size={size} label={t.label} className="ui-pill" onClick={() => onTopic(t)}
      icon={<t.icon size={16} color={`var(--color-icon-${t.hue})`} />} />)}
  </HStack>
);

/** Places used lately on top. */
const RECENT = 3;

/** onRoute: a route is shown, whose panel stays over Nearby's, Dates' and How busy's. */
export function Shortcuts({ onRoute, onTopic, onPlace, onPulse, onNumbers, onMeet }: { onRoute: boolean; onTopic: (t: Topic) => void; onPlace: (h: Hit) => void; onPulse: () => void; onNumbers: () => void; onMeet: () => void }) {
  // as the field was opened: a row coming in later would push the grid from under a finger
  const [recent] = useState(() => readRecent().flatMap((r) => findRecent(r, actions.search) ?? []).slice(0, RECENT));
  const { canExplore, campus, drone } = ui.get();
  return (
    // mouse down keeps the field's focus, so a click lands before these hide
    <VStack gap={2} className="ui-chips" onMouseDown={(e) => e.preventDefault()}>
      {!!recent.length && <List density="compact" header={<Text type="supporting" color="secondary" className="ui-recent">Recent</Text>}>
        {recent.map((h) => <HitItem key={hitKey(h)} h={h} onPick={() => onPlace(h)} />)}
      </List>}
      <Grid columns={4} gap={1}>
        {TOPICS.filter((t) => !onRoute || !("open" in t)).map((t) => (
          <Button key={t.label} variant="ghost" label={t.label} className="ui-topic" icon={<Disc icon={t.icon} hue={t.hue} size="lg" />} onClick={() => onTopic(t)} />
        ))}
        <DropdownMenu button={{ label: "More", variant: "ghost", className: "ui-topic", icon: <Disc icon={Ellipsis} size="lg" /> }} hasChevron={false} menuWidth={240} alignment="end"
          items={[
            { type: "section", title: "Campus", items: [
              ...(onRoute ? [] : [{ label: "Meet in the middle", icon: <UsersRound size={16} color="var(--color-icon-orange)" />, onClick: then(onMeet) }]),
              // how busy campus is through the day (PulsePanel)
              ...(onRoute ? [] : [{ label: "How busy?", icon: <Gauge size={16} color="var(--color-icon-cyan)" />, onClick: then(onPulse) }]),
              ...(onRoute || drone || campus !== MAIN ? [] : [{ label: "Where am I? A campus game", icon: <Gamepad2 size={16} color="var(--color-icon-green)" />, isDisabled: !canExplore,
                description: canExplore ? undefined : "Loading 3D buildings…", onClick: () => void game.start() }]),
              { label: "Campus in numbers", icon: <ChartNoAxesColumn size={16} color="var(--color-icon-cyan)" />, onClick: then(onNumbers) },
            ] },
            ...MORE.map(([title, topics]) => ({ type: "section" as const, title,
              items: topics.filter((t) => !onRoute || !("open" in t)).map((t) => ({ label: t.label, icon: <t.icon size={16} color={`var(--color-icon-${t.hue})`} />, onClick: "open" in t ? then(() => onTopic(t)) : () => onTopic(t) })) })),
          ]} />
      </Grid>
    </VStack>
  );
}
