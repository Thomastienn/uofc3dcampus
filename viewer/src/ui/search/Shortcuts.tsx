// What search offers under the empty field: the places used lately and a grid of topics, with everything else search finds under More.
// The strip of chips on the map is Strip.tsx.
import { Button } from "@astryxdesign/core/Button";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { Grid } from "@astryxdesign/core/Grid";
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ChartNoAxesColumn, Ellipsis, Flag, Gauge, UsersRound } from "lucide-react";
import { useState } from "react";
import { HitItem } from "../../map/places/cards/SpotItem";
import { report } from "../../report/live";
import { findRecent, readRecent } from "../../route/start/recent";
import { Disc } from "../card/Disc";
import { actions, hitKey, type Hit } from "../store";
import { MORE, TOPICS, type Topic } from "./topics";

/** A panel picked in More's menu: the menu gives the focus back to its button, which would keep the shortcuts open over the panel. A dialog
 *  opens after that, or it would give the focus back there as it closes. */
const then = (open: () => void) => () => void requestAnimationFrame(() => {
  document.querySelector<HTMLElement>(".ui-chips :focus")?.blur();
  open();
});

/** Places used lately on top. */
const RECENT = 3;

/** onRoute: a route is shown, whose panel stays over Nearby's, Dates' and How busy's. */
export function Shortcuts({ onRoute, onTopic, onPlace, onPulse, onNumbers, onMeet }: { onRoute: boolean; onTopic: (t: Topic) => void; onPlace: (h: Hit) => void; onPulse: () => void; onNumbers: () => void; onMeet: () => void }) {
  // as the field was opened: a row coming in later would push the grid from under a finger
  const [recent] = useState(() => readRecent().flatMap((r) => findRecent(r, actions.search) ?? []).slice(0, RECENT));
  const sections = MORE.map(([title, topics]) => ({ type: "section" as const, title,
    items: topics.map((t) => ({ label: t.label, icon: <t.icon size={16} color={`var(--color-icon-${t.hue})`} />, onClick: "open" in t ? then(() => onTopic(t)) : () => onTopic(t) })) }));
  return (
    // mouse down keeps the field's focus, so a click lands before these hide
    <VStack gap={2} className="ui-chips" onMouseDown={(e) => e.preventDefault()}>
      {!!recent.length && <List density="compact" header={<Text type="supporting" color="secondary" className="ui-recent">Recent</Text>}>
        {recent.map((h) => <HitItem key={hitKey(h)} h={h} onPick={() => onPlace(h)} />)}
      </List>}
      <Grid columns={4} gap={1}>
        {TOPICS.filter((t) => !onRoute || !("open" in t) || (t.open !== "nearest" && t.open !== "dates")).map((t) => (
          <Button key={t.label} variant="ghost" label={t.label} className="ui-topic" icon={<Disc icon={t.icon} hue={t.hue} size="lg" />} onClick={() => onTopic(t)} />
        ))}
        <DropdownMenu button={{ label: "More", variant: "ghost", className: "ui-topic", icon: <Disc icon={Ellipsis} size="lg" /> }} hasChevron={false} menuWidth={240} alignment="end"
          items={[
            sections[0],
            { type: "section", title: "Campus", items: [
              ...(onRoute ? [] : [{ label: "Meet in the middle", icon: <UsersRound size={16} color="var(--color-icon-orange)" />, onClick: then(onMeet) }]),
              // how busy campus is through the day (PulsePanel)
              ...(onRoute ? [] : [{ label: "How busy?", icon: <Gauge size={16} color="var(--color-icon-cyan)" />, onClick: then(onPulse) }]),
              { label: "Campus in numbers", icon: <ChartNoAxesColumn size={16} color="var(--color-icon-cyan)" />, onClick: then(onNumbers) },
              { label: "Report a problem or idea", icon: <Flag size={16} />, onClick: then(() => report.open()) },
            ] },
            ...sections.slice(1),
          ]} />
      </Grid>
    </VStack>
  );
}
