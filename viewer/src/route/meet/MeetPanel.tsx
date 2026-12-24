// Meet in the middle: where each person starts, what to meet at, and the places everyone gets to soonest, each with every person's minutes.
// The picked place's ways are on the map (layer.ts).
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowRight, UserRoundPlus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { openAt, routeClock } from "../../campus/facts/hours/spotHours";
import { StartPicker } from "../../map/places/cards/NearestPanel";
import { OpenNow, spotSub } from "../../map/places/cards/SpotItem";
import { Header, size } from "../../ui/Header";
import { rowWords } from "../../ui/search/results";
import { actions, isSpot, spotKey, spotName, type UIState } from "../../ui/store";
import { RouteOptions } from "../RouteOptions";
import { meet, WHO, type MeetState } from "./live";
import { KINDS, MAX_STARTS, meetQuery, MIN_STARTS, startText, type KindId } from "./share";
import "./meet.css";

/** Rows shown at first and added by each tap on Show more. */
const ROWS = 5;
/** The sheet opens down to this row, so the ways show above it. */
const PEEK = 1;

const Who = ({ i }: { i: number }) => <span className="ui-who" style={{ background: WHO[i] }}>{i + 1}</span>;

export function MeetPanel({ s, m }: { s: UIState; m: MeetState }) {
  const [more, setMore] = useState(ROWS);
  /** One more start is being picked. */
  const [adding, setAdding] = useState(false);
  const n = m.starts.length, few = n < MIN_STARTS, places = useMemo(() => m.found.map((x) => x.place), [m.found]), words = useMemo(() => rowWords(places), [places]);
  const clock = routeClock(), hidden = m.starts.some((h) => !startText(h));
  const starts = !!n && (
    <HStack gap={2} wrap="wrap" role="group" aria-label="Starting places">
      {m.starts.map((h, i) => {
        const name = isSpot(h) ? spotName(h) : h.name;
        return <Button key={i} size={size} variant="secondary" label={`Remove ${name}`} icon={<Who i={i} />} endContent={<X size={16} />} onClick={() => meet.remove(i)}>{isSpot(h) ? name : h.id}</Button>;
      })}
      {!few && !adding && n < MAX_STARTS && <Button size={size} variant="ghost" label="Add person" icon={<UserRoundPlus size={16} />} onClick={() => setAdding(true)}>Add</Button>}
    </HStack>
  );
  if (few || adding) return (
    <VStack gap={3} data-peek="open">
      <Header title="Meet in the middle" back={few ? undefined : () => setAdding(false)} share={meetQuery(m.starts, m.kind)} onClose={meet.close} />
      {!n && <Text color="secondary">Add where each of you is, 2 to 5 places, and see where you can all be soonest.</Text>}
      {starts}
      <Text weight="semibold">{`Where does person ${n + 1} start?`}</Text>
      <StartPicker key={n} label={`Where does person ${n + 1} start?`} placeholder="Room, building or place" taken={m.starts} onPick={(h) => (meet.add(h), setAdding(false))} />
    </VStack>
  );
  return (
    <VStack gap={3}>
      <VStack gap={3} data-peek>
        <Header title="Meet in the middle" share={meetQuery(m.starts, m.kind)} onClose={meet.close} />
        {starts}
      </VStack>
      <SegmentedControl size={size} label="Meet at" layout="fill" value={m.kind} onChange={(k) => (setMore(ROWS), meet.setKind(k as KindId))}>
        {KINDS.map(({ id, label }) => <SegmentedControlItem key={id} value={id} label={label} />)}
      </SegmentedControl>
      {m.busy ? <HStack gap={2} vAlign="center" role="status" data-peek="open"><Spinner size="sm" /><Text color="secondary">Finding the fairest places…</Text></HStack>
        : m.msg ? <Text role="status" data-peek="open">{m.msg}</Text>
        : <>
          <List density="compact">
            {m.found.slice(0, more).flatMap((x, i) => {
              const { place } = x, picked = x === m.picked, { label = spotName(place), sub = spotSub(place) } = words(place);
              const there = new Date(clock.getTime() + x.longest * 60_000), open = openAt(place, there);
              return [
                <ListItem key={spotKey(place)} label={label} isSelected={picked} align="start" data-peek={i === Math.min(PEEK, m.found.length - 1) ? "open" : undefined} onClick={() => (picked ? actions.pickRoom(place) : meet.pick(x))}
                  description={
                    <VStack gap={1}>
                      <Text type="supporting" color="secondary" maxLines={1}>{open.state !== "unknown" && <><OpenNow open={open} at={there} /> · </>}{sub}</Text>
                      <HStack gap={2} wrap="wrap">
                        {x.walks.map((w, k) => <HStack key={k} gap={1} vAlign="center"><Who i={k} /><Text type="supporting" hasTabularNumbers>{`${w.minutes} min`}</Text></HStack>)}
                      </HStack>
                    </VStack>
                  }
                  endContent={<Text size="lg" weight="bold" hasTabularNumbers>{`${x.longest} min`}</Text>} />,
                ...(picked ? [<ListItem key="open" label={<Button size={size} variant="secondary" label={`Details and directions to ${label}`} icon={<ArrowRight size={16} />} onClick={() => actions.pickRoom(place)}>Details and directions</Button>} />] : []),
              ];
            })}
          </List>
          {m.found.length > more && <Button size={size} label={`Show more (${m.found.length - more})`} onClick={() => setMore(more + ROWS)} />}
          <Text type="supporting" color="secondary">Fairest first: the last of you is there as soon as can be, and between equals you walk the least in all. Without places closed by then, doors known to need a card, and ways into closed buildings.</Text>
        </>}
      {hidden && <Text type="supporting" color="secondary">Your location is left out of the shared link. Add a room or building instead to share it.</Text>}
      <RouteOptions s={s} />
    </VStack>
  );
}
