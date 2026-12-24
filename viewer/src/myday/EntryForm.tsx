// One entry of My day, new or changed: what it is, its days and times, and where. The place is the user's to pick: the app never
// guesses the room of a class (PRODUCT.md), it only offers the class times the university publishes (ClassTimes.tsx).
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TimeInput, type ISOTimeString } from "@astryxdesign/core/TimeInput";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Trash2, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { HitItem } from "../map/places/cards/SpotItem";
import { Header, size } from "../ui/Header";
import { norm, nothingMatches } from "../ui/search/results";
import { actions, hitKey, isSpot, spotName, type Hit } from "../ui/store";
import { ClassTimes } from "./ClassTimes";
import type { Entry } from "./day";
import { placeOf } from "./ways";

const WEEK: [day: number, short: string, full: string][] = [[1, "Mo", "Monday"], [2, "Tu", "Tuesday"], [3, "We", "Wednesday"], [4, "Th", "Thursday"], [5, "Fr", "Friday"], [6, "Sa", "Saturday"], [0, "Su", "Sunday"]];

export function EntryForm({ old, onBack, onSave, onDelete }: { old?: Entry; onBack: () => void; onSave: (e: Entry) => void; onDelete?: () => void }) {
  const [label, setLabel] = useState(old?.label ?? ""), [days, setDays] = useState(old?.days ?? []);
  const [start, setStart] = useState(old?.start), [end, setEnd] = useState(old?.end), [place, setPlace] = useState(old?.place ?? null);
  /** The label as typed here, for a course's times; a saved one asks for none. */
  const [course, setCourse] = useState("");
  const [q, setQ] = useState(""), [tried, setTried] = useState(false);
  const dq = useDeferredValue(q), hits = useMemo(() => (norm(dq) ? actions.search(dq) : []), [dq]), at = place && placeOf(place);
  // its results are under the field, below the fold of a phone's sheet
  const where = useRef<HTMLDivElement>(null), asking = !!norm(q);
  useEffect(() => { if (asking) where.current?.scrollIntoView({ block: "start" }); }, [asking]);
  const wrong = !days.length ? "Pick at least one day." : !start || !end ? "Set when it starts and ends." : start >= end ? "It has to end after it starts." : "";
  const save = () => (wrong ? setTried(true) : onSave({ id: old?.id ?? Date.now().toString(36), days, start: start!, end: end!, label: label.trim(), place }));
  const pick = (h: Hit) => (setPlace({ name: isSpot(h) ? spotName(h) : h.name, key: hitKey(h) }), setQ(""));
  const time = (what: string, v: string | undefined, set: (v?: string) => void) => (
    <StackItem size="fill"><TimeInput size={size} width="100%" label={what} hourFormat="24h" value={v as ISOTimeString | undefined} onChange={(t) => (set(t?.slice(0, 5)), setCourse(""))} /></StackItem>);
  return (
    <VStack gap={4} data-peek="open">
      <Header title={old ? "Change entry" : "Add to my day"} back={onBack} />
      <VStack gap={2}>
        <TextInput size={size} width="100%" label="What is it?" isOptional placeholder="A course like CPSC 319, or a meeting" value={label} onChange={(v) => (setLabel(v), setCourse(v))} />
        <ClassTimes q={course} onPick={(t) => (setLabel(t.label), setCourse(""), setDays(t.days), setStart(t.start), setEnd(t.end))} />
      </VStack>
      <VStack gap={1}>
        <Text weight="semibold">Days, every week</Text>
        <ToggleButtonGroup type="multiple" size={size} label="Days, every week" value={days.map(String)} onChange={(v) => setDays((v as string[]).map(Number))}>
          {WEEK.map(([d, short, full]) => <ToggleButton key={d} value={String(d)} label={full}>{short}</ToggleButton>)}
        </ToggleButtonGroup>
      </VStack>
      <HStack gap={3}>{time("Starts", start, setStart)}{time("Ends", end, setEnd)}</HStack>
      {place ? (
        <VStack gap={1}>
          <Text weight="semibold">Where</Text>
          <HStack gap={2} vAlign="center">
            <StackItem size="fill">{at ? <List density="compact" edge="flush"><HitItem h={at} onPick={() => setPlace(null)} /></List> : <Text>{`${place.name}, not on the map now`}</Text>}</StackItem>
            <IconButton size={size} variant="ghost" label="Pick another place" tooltip="Pick another place" icon={<X size={18} />} onClick={() => setPlace(null)} />
          </HStack>
        </VStack>
      ) : (
        <VStack gap={2} ref={where}>
          <TextInput size={size} width="100%" label="Where" isOptional description="A class's room is in your own timetable." type="search" startIcon="search" hasClear
            placeholder="Room, building or place" value={q} onChange={setQ} />
          {!!norm(q) && <VStack isScrollable className="ui-results">
            {nothingMatches(q, dq, hits.length) ? <Text color="secondary" role="status">No matches. Try a room number, or a building or place name.</Text>
              : <List density="compact">{hits.map((h) => <HitItem key={hitKey(h)} h={h} onPick={() => pick(h)} />)}</List>}
          </VStack>}
        </VStack>
      )}
      {tried && wrong && <Text role="alert" style={{ color: "var(--color-text-red)" }}>{wrong}</Text>}
      <HStack gap={2}>
        <StackItem size="fill"><Button size={size} width="100%" variant="primary" label="Save" onClick={save} /></StackItem>
        {onDelete && <Button size={size} variant="secondary" label="Delete" icon={<Trash2 size={16} />} onClick={onDelete} />}
      </HStack>
    </VStack>
  );
}
