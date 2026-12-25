// Meet in the middle, once the user has said where they are: the link to send while they are alone in it, then the fairest place, who walks how
// long, and the two things to do: send it, and go. Other places wait under it. The picked place's ways are on the map (layer.ts).
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Navigation, Send, UserRoundPlus } from "lucide-react";
import { useMemo, useState } from "react";
import { openAt, routeClock } from "../../campus/facts/hours/spotHours";
import { OpenNow, spotSub } from "../../map/places/cards/SpotItem";
import { Header, size, useShare } from "../../ui/Header";
import { rowWords } from "../../ui/search/results";
import { actions, spotKey, spotName } from "../../ui/store";
import { meet, type MeetState } from "./live";
import { KINDS, MAX_STARTS, startName, type KindId } from "./share";
import { Who } from "./Who";

/** Other places shown at first and added by each tap on Show more. */
const ROWS = 4;

export function MeetPanel({ m }: { m: MeetState }) {
  const [more, setMore] = useState(ROWS), [going, setGoing] = useState(false);
  const { picked, me } = m, n = m.starts.length, alone = n < 2;
  const words = useMemo(() => rowWords(m.found.map((x) => x.place)), [m.found]);
  const text = picked && !alone ? `Let’s meet at ${spotName(picked.place)}.` : "Where are you? Tap to see where we meet.";
  const { said, share } = useShare("Meet in the middle", meet.query(), text);
  const send = () => void share().then((ok) => ok && meet.sent());
  const add = n < MAX_STARTS && <Button size={size} variant="ghost" label="Add someone yourself" icon={<UserRoundPlus size={16} />} onClick={() => meet.setAsk(n)} />;
  const people = (
    <List density="compact">
      {m.starts.map((s, i) => (
        <ListItem key={i} startContent={<Who i={i} />} label={<Text maxLines={1} weight={i === me ? "semibold" : undefined}>{i === me ? `You · ${startName(s)}` : startName(s)}</Text>} onClick={() => meet.setAsk(i === me ? "me" : i)}
          endContent={picked ? <Text hasTabularNumbers weight="semibold">{`${picked.walks[i]?.minutes ?? "–"} min`}</Text> : <Text type="supporting" color="secondary">Change</Text>} />
      ))}
    </List>
  );
  if (alone) return (
    <VStack gap={3} data-peek="open">
      <Header title={m.lost ? "Ask your friend again" : "Now send the link"} sub={m.lost ? "Their place is no longer on the map." : m.unsent ? "Your friend adds their own place." : "Open the link they send back to see where to meet."} onClose={meet.close} />
      {people}
      <Button size={size} width="100%" variant="primary" label={said || (m.unsent ? "Send link" : "Send link again")} icon={<Send size={18} />} onClick={send} />
      {add}
    </VStack>
  );
  const clock = routeClock(), there = picked && new Date(clock.getTime() + picked.longest * 60_000), open = picked && openAt(picked.place, there!);
  /** The way there from where the user is now, else from where they said. */
  async function go() {
    const from = actions.here() ?? (me === null ? null : m.starts[me]), to = picked!.place;
    setGoing(true);
    const at = from && await actions.ends(from, [to]).catch(() => null);
    setGoing(false);
    if (!meet.get().on) return;
    if (at && !("miss" in at)) void actions.route(at.from, at.stops[0]);
    else actions.pickRoom(to); // no way found: the place's own card, with Directions
  }
  /** Sending comes first while the others have something else. */
  const news = m.unsent || m.passed, others = m.found.filter((x) => x !== picked);
  const { label, sub = "" } = picked ? { sub: spotSub(picked.place), ...words(picked.place), label: `Meet at ${spotName(picked.place)}` } : { label: "Meet in the middle" };
  return (
    <VStack gap={3}>
      <VStack gap={3} data-peek="open">
        <Header title={label} sub={sub || undefined} onClose={meet.close} />
        {picked && <Text>{open!.state !== "unknown" && <><OpenNow open={open!} at={there!} /> · </>}{`${n > 2 ? "all" : "both"} there in ${picked.longest} min`}</Text>}
        {m.passed && <Text role="status">The place they sent is closed by then, or gone.</Text>}
        {!!m.lost && <Text role="status">One place in the link is no longer on the map, so that person is left out.</Text>}
        {people}
        {!!m.msg && <Text role="status">{m.msg}</Text>}
        {m.busy && !picked ? <HStack gap={2} vAlign="center" role="status"><Spinner size="sm" /><Text color="secondary">Finding the middle…</Text></HStack>
          : <HStack gap={2}>
            <StackItem size="fill"><Button size={size} width="100%" variant={news ? "primary" : "secondary"} label={said || (news && m.linked && n === 2 ? "Send back" : "Send")} icon={<Send size={18} />} isDisabled={m.busy} onClick={send} /></StackItem>
            {picked && <StackItem size="fill"><Button size={size} width="100%" variant={news ? "secondary" : "primary"} label="Directions" icon={<Navigation size={18} />} isLoading={going} onClick={() => void go()} /></StackItem>}
          </HStack>}
      </VStack>
      <SegmentedControl data-peek={m.msg ? "open" : undefined} size={size} label="Meet at" layout="fill" value={m.kind} onChange={(k) => (setMore(ROWS), meet.setKind(k as KindId))}>
        {KINDS.map(({ id, label }) => <SegmentedControlItem key={id} value={id} label={label} />)}
      </SegmentedControl>
      {!!others.length && <List density="compact">
        {others.slice(0, more).map((x) => {
          const { label = spotName(x.place), sub = spotSub(x.place) } = words(x.place);
          return <ListItem key={spotKey(x.place)} label={label} description={<Text type="supporting" color="secondary" maxLines={1}>{sub}</Text>} onClick={() => meet.choose(x)}
            endContent={<Text size="lg" weight="bold" hasTabularNumbers>{`${x.longest} min`}</Text>} />;
        })}
      </List>}
      {others.length > more && <Button size={size} label={`Show more (${others.length - more})`} onClick={() => setMore(more + ROWS)} />}
      {add}
    </VStack>
  );
}
