import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { memo, useSyncExternalStore } from "react";
import { soon } from "../../events/soon";
import { size } from "../Header";
import { TOPICS, type Topic } from "./topics";

/** The topics on the plain map: on a phone one row that scrolls sideways, on a desktop wrapped under the search card. isHidden: its room is kept.
 *  memo: half of what the first screen draws, and the store changes often. */
export const Strip = memo(({ onTopic, isHidden }: { onTopic: (t: Topic) => void; isHidden: boolean }) => {
  const events = useSyncExternalStore(soon.subscribe, () => soon.get().label); // how many are on, once read
  return (
    <HStack gap={2} className="ui-strip" data-hidden={isHidden || undefined} role="group" aria-label="Find on campus">
      {TOPICS.map((t) => <Button key={t.label} size={size} label={"open" in t && t.open === "events" ? events : t.label} className="ui-pill" onClick={() => onTopic(t)}
        icon={<t.icon size={16} color={`var(--color-icon-${t.hue})`} />} />)}
    </HStack>
  );
});
