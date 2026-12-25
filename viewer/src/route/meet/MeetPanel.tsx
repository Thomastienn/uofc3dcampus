// Meet in the middle, live: where to meet, everyone with the minutes they still have, and what to do: send the link while alone in it, else
// go. Other places wait under it. The people and their ways are on the map (layer.ts).
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { LocateFixed, Navigation, Send } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { placeText } from "../../camera/placeText";
import { openAt, routeClock } from "../../campus/facts/hours/spotHours";
import { OFF_CAMPUS } from "../../map/location/gps";
import { OpenNow, spotSub } from "../../map/places/cards/SpotItem";
import { Header, size, useShare } from "../../ui/Header";
import { rowWords } from "../../ui/search/results";
import { actions, spotKey, spotName, ui, type Spot } from "../../ui/store";
import { meet, silent, type MeetState } from "./live";
import { THERE } from "./middle";
import { meetQuery, nameOf } from "./share";
import { KINDS, MAX_PEOPLE, type KindId, type News, type Someone } from "./room/talk";
import { Who } from "./Who";

/** Other places shown at first and added by each tap on Show more. */
const ROWS = 4;

export function MeetPanel({ m }: { m: MeetState }) {
  if (m.ended) return (
    <VStack gap={3} data-peek="open">
      <Header title={m.ended === "full" ? "This meeting is full" : "This meeting is over"} sub={m.ended === "full" ? "Too many people have it open. Try again later." : "A meeting lasts 2 hours, or until everyone leaves."} onClose={meet.close} />
      <Button size={size} width="100%" variant="primary" label="Start a new one" onClick={meet.start} />
    </VStack>
  );
  if (!m.news) return (
    <VStack gap={3} data-peek="open">
      <Header title="Meet in the middle" onClose={meet.close} />
      {m.id && <HStack gap={2} vAlign="center" role="status"><Spinner size="sm" /><Text color="secondary">{m.lost ? "Can’t reach the meeting. Trying again…" : "Opening the meeting…"}</Text></HStack>}
    </VStack>
  );
  return <Live m={m} news={m.news} />;
}

function Live({ m, news }: { m: MeetState; news: News }) {
  const [more, setMore] = useState(ROWS), [going, setGoing] = useState(false);
  const { gps } = useSyncExternalStore(ui.subscribe, ui.get);
  const { picked } = m, { people, you } = news, alone = people.length < 2;
  const words = useMemo(() => rowWords(m.found.map((x) => x.place)), [m.found]);
  const { said, share } = useShare("Meet in the middle", meetQuery(m.id), "Let’s meet in the middle. Open this and share your location:");
  const walk = (p: Someone) => picked?.walks[m.who.indexOf(p.n)];
  const row = (p: Someone) => {
    const w = walk(p), ago = silent(p, m), here = !!w && w.meters < THERE;
    const note = !p.pos ? "Not on campus yet" : ago ? `Last seen ${ago} min ago` : p.pos.still ? "Picked by hand, does not move" : "";
    return <ListItem key={p.n} startContent={<Who p={p} />} label={<Text maxLines={1} weight={p.n === you ? "semibold" : undefined}>{nameOf(p, you)}</Text>}
      description={note ? <Text type="supporting" color="secondary" maxLines={1}>{note}</Text> : undefined}
      endContent={w && <Text hasTabularNumbers weight="semibold">{here ? "There" : `${w.minutes} min`}</Text>} />;
  };
  const clock = routeClock(), there = picked && new Date(clock.getTime() + picked.longest * 60_000), open = picked && openAt(picked.place, there!);
  /** The way there from where the user is now. */
  async function go(to: Spot) {
    const pos = people.find((p) => p.n === you)?.pos, from = actions.here() ?? (pos && { kind: "here" as const, name: "Your location", sub: "", x: pos.x, z: pos.z, floorId: pos.floor ?? undefined });
    setGoing(true);
    const at = from && await actions.ends(from, [to]).catch(() => null);
    setGoing(false);
    if (!meet.get().on) return;
    meet.went(spotKey(to));
    if (at && !("miss" in at)) void actions.route(at.from, at.stops[0]);
    else actions.pickRoom(to); // no way found: the place's own card, with Directions
  }
  const others = m.found.filter((x) => x !== picked), all = !!picked && picked.walks.every((w) => w.meters < THERE);
  const { label, sub = "" } = picked ? { sub: spotSub(picked.place), ...words(picked.place), label: `Meet at ${spotName(picked.place)}` } : { label: alone ? "Now send the link" : "Meet in the middle" };
  const link = <Button size={size} width="100%" variant={picked ? "secondary" : "primary"} label={said || "Send link"} icon={<Send size={18} />} onClick={() => void share()} />;
  const wait = !alone && !picked && !m.msg && (m.busy ? "Finding the middle…" : "Waiting for someone else on campus.");
  // the phone went quiet: the others see the last place it gave
  const quiet = m.sharing && !!gps.msg && gps.msg !== OFF_CAMPUS && !people.find((p) => p.n === you)?.pos?.still;
  return (
    <VStack gap={3}>
      <VStack gap={3} data-peek="open">
        <Header title={label} sub={sub || (alone && !picked ? "Your friends show up here once they share too." : undefined)} onClose={meet.close} />
        {picked && <Text>{open!.state !== "unknown" && <><OpenNow open={open!} at={there!} /> · </>}{all ? "everyone is there" : `everyone there in ${picked.longest} min`}</Text>}
        {m.lost && <Text role="status">{m.leaving ? "No connection. The others still see where you were, until you are back online." : "No connection. The map shows where everyone was."}</Text>}
        {m.full && <Text role="status">{`This meeting is full: ${MAX_PEOPLE} people share already.`}</Text>}
        {quiet && <Text role="status">{gps.msg}</Text>}
        {!!people.length && <List density="compact">{people.map(row)}</List>}
        {news.watching > +(you === null) && <Text type="supporting" color="secondary">{watchers(news.watching - +(you === null))}</Text>}
        {!!m.msg && <Text role="status">{m.msg}</Text>}
        {wait && <Text color="secondary" role="status">{wait}</Text>}
        {!m.sharing && !m.full && <Button size={size} width="100%" variant="primary" label="Share my location" icon={<LocateFixed size={18} />} onClick={() => meet.setAsk(true)} />}
        <HStack gap={2}>
          <StackItem size="fill">{link}</StackItem>
          {picked && <StackItem size="fill"><Button size={size} width="100%" variant={m.sharing ? "primary" : "secondary"} label="Directions" icon={<Navigation size={18} />} isLoading={going} onClick={() => void go(picked.place)} /></StackItem>}
        </HStack>
        {m.sharing && <Button size={size} width="100%" variant="ghost" label="Stop sharing" onClick={meet.stop} />}
      </VStack>
      {(!!m.found.length || !!m.msg) && <SegmentedControl size={size} label="Meet at" layout="fill" value={news.kind} onChange={(k) => (setMore(ROWS), meet.setKind(k as KindId))} isDisabled={!m.sharing}>
        {KINDS.map(({ id, label }) => <SegmentedControlItem key={id} value={id} label={label} />)}
      </SegmentedControl>}
      {!!others.length && <List density="compact">
        {others.slice(0, more).map((x) => {
          const { label = spotName(x.place), sub = spotSub(x.place) } = words(x.place);
          return <ListItem key={spotKey(x.place)} label={label} description={<Text type="supporting" color="secondary" maxLines={1}>{sub}</Text>} onClick={m.sharing ? () => meet.pick(placeText(x.place), news.rev, true) : undefined}
            endContent={<Text size="lg" weight="bold" hasTabularNumbers>{`${x.longest} min`}</Text>} />;
        })}
      </List>}
      {others.length > more && <Button size={size} label={`Show more (${others.length - more})`} onClick={() => setMore(more + ROWS)} />}
    </VStack>
  );
}

/** Others with the link open who do not share: who sees you is no secret. */
const watchers = (n: number) => `${n} more ${n === 1 ? "person is" : "people are"} watching`;
