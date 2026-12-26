import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { memo } from "react";
import { size } from "../Header";
import { TOPICS, type Topic } from "./topics";

/** Events has its button among the map's controls (LocateMe.tsx): the strip is for finding a place. */
const PILLS = TOPICS.filter((t) => t.label !== "Events");

/** The topics on the plain map: on a phone one row that scrolls sideways, on a desktop wrapped under the search card. isHidden: its room is kept.
 *  memo: half of what the first screen draws, and the store changes often. */
export const Strip = memo(({ onTopic, isHidden }: { onTopic: (t: Topic) => void; isHidden: boolean }) => (
  <HStack gap={2} className="ui-strip" data-hidden={isHidden || undefined} role="group" aria-label="Find on campus">
    {PILLS.map((t) => <Button key={t.label} size={size} label={t.label} className="ui-pill" onClick={() => onTopic(t)}
      icon={<t.icon size={16} color={`var(--color-icon-${t.hue})`} />} />)}
  </HStack>
));
