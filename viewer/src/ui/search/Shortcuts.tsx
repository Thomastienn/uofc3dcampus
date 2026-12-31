// What search offers under the empty field: what was done lately (recent/) and a grid of topics, with everything else search finds under More.
// The strip of chips on the map is Strip.tsx.
import { Button } from "@astryxdesign/core/Button";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { Grid } from "@astryxdesign/core/Grid";
import { VStack } from "@astryxdesign/core/VStack";
import { ChartNoAxesColumn, Ellipsis, Flag, Gauge, UsersRound } from "lucide-react";
import { NextClass } from "../../courses/mine/NextClass";
import { report } from "../../report/live";
import { Disc } from "../card/Disc";
import { RecentList } from "./recent/RecentList";
import { MORE, TOPICS, type Topic } from "./topics";

/** A panel picked in More's menu: the menu gives the focus back to its button, which would keep the shortcuts open over the panel. A dialog
 *  opens after that, or it would give the focus back there as it closes. */
const then = (open: () => void) => () => void requestAnimationFrame(() => {
  document.querySelector<HTMLElement>(".ui-chips :focus")?.blur();
  open();
});

/** onRoute: a route is shown, whose panel stays over Nearby's, Dates' and How busy's. The rest: RecentList's. */
export function Shortcuts({ onRoute, onTopic, onPulse, onNumbers, onMeet, onMine, ...recent }: React.ComponentProps<typeof RecentList> & { onRoute: boolean; onTopic: (t: Topic) => void; onPulse: () => void; onNumbers: () => void; onMeet: () => void; onMine: () => void }) {
  const sections = MORE.map(([title, topics]) => ({ type: "section" as const, title,
    items: topics.map((t) => ({ label: t.label, icon: <t.icon size={16} color={`var(--color-icon-${t.hue})`} />, onClick: "open" in t ? then(() => onTopic(t)) : () => onTopic(t) })) }));
  return (
    // mouse down keeps the field's focus, so a click lands before these hide
    <VStack gap={2} className="ui-chips" onMouseDown={(e) => e.preventDefault()}>
      <NextClass onMine={onMine} />
      <RecentList {...recent} />
      <Grid columns={4} gap={1} className="ui-tiles">
        {TOPICS.filter((t) => !onRoute || !("open" in t) || (t.open !== "nearest" && t.open !== "dates")).map((t) => (
          <Button key={t.label} variant="ghost" label={t.label} className="ui-topic" icon={<Disc icon={t.icon} hue={t.hue} size="lg" />} onClick={() => onTopic(t)} />
        ))}
        <DropdownMenu button={{ label: "More", variant: "ghost", className: "ui-topic", icon: <Disc icon={Ellipsis} size="lg" /> }} hasChevron={false} menuWidth={240} alignment="end"
          items={[
            { ...sections[0], items: [
              // how busy campus is through the day (PulsePanel)
              ...(onRoute ? [] : [{ label: "How busy?", icon: <Gauge size={16} color="var(--color-icon-cyan)" />, onClick: then(onPulse) }]),
              ...(onRoute ? [] : [{ label: "Meet in the middle", icon: <UsersRound size={16} color="var(--color-icon-orange)" />, onClick: then(onMeet) }]),
              ...sections[0].items,
            ] },
            ...sections.slice(1),
            { type: "divider" },
            { label: "Campus in numbers", icon: <ChartNoAxesColumn size={16} color="var(--color-icon-cyan)" />, onClick: then(onNumbers) },
            { label: "Report a problem", icon: <Flag size={16} />, onClick: then(() => report.open()) },
          ]} />
      </Grid>
    </VStack>
  );
}
