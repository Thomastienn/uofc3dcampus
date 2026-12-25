// "Where are you?": the one thing Meet in the middle asks, over the whole screen of a phone. A friend's link opens on it. The phone's own
// position only finds the building it is in: that name is the answer, and all that a link can carry.
import { Button } from "@astryxdesign/core/Button";
import { Dialog } from "@astryxdesign/core/Dialog";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { HitItem } from "../../map/places/cards/SpotItem";
import { size, touch } from "../../ui/Header";
import { norm, nothingMatches } from "../../ui/search/results";
import { actions, hitKey } from "../../ui/store";
import { LocateButton, useMyLocation } from "../start/MyLocation";
import { meet, type MeetState } from "./live";
import { startName } from "./share";
import { Who } from "./Who";

/** Rows of a search: past these, more letters find it sooner than a scroll. */
const ROWS = 12;
/** A first fix can be hundreds of metres off: this many tries, ms apart, for one that says which building. */
const TRIES = 10, WAIT = 800;
/** ms: a link this old may no longer say where the friend is. */
const OLD = 3 * 3_600_000;

function age(id: number) {
  const h = Math.floor((Date.now() - id) / 3_600_000), d = Math.floor(h / 24);
  return d ? `${d} ${d === 1 ? "day" : "days"}` : `${h} hours`;
}

export function MeetAsk({ m, narrow }: { m: MeetState; narrow: boolean }) {
  return (
    <Dialog isOpen={m.on && m.ask !== null} onOpenChange={(o) => !o && meet.skip()} purpose="form" aria-label="Meet in the middle" variant={narrow ? "fullscreen" : "standard"} width="26rem" padding={5}>
      {m.ask !== null && <Question key={m.ask} m={m} />}
    </Dialog>
  );
}

function Question({ m }: { m: MeetState }) {
  const [q, setQ] = useState(""), dq = useDeferredValue(q);
  const hits = useMemo(() => (norm(dq) ? actions.search(dq).slice(0, ROWS) : []), [dq]);
  /** The phone's fix is being turned into a building; "rough" when none was good enough. */
  const [step, setStep] = useState<"" | "finding" | "rough">("");
  const asked = useRef(0);
  useEffect(() => () => void asked.current++, []);
  async function locate() {
    const t = ++asked.current;
    setStep("finding");
    for (let i = 0; i < TRIES; i++) {
      const b = await actions.hereBuilding();
      if (t !== asked.current) return;
      if (b) return meet.answer(b);
      await new Promise((r) => setTimeout(r, WAIT));
      if (t !== asked.current) return;
    }
    setStep("rough");
  }
  const mine = useMyLocation(() => void locate());
  const mineToSay = m.ask === "me", friend = mineToSay && m.linked && m.me === null, n = m.starts.length;
  const old = friend && Date.now() - m.id > OLD;
  return (
    <VStack gap={5}>
      <HStack gap={2} vAlign="start">
        <StackItem size="fill">
          <VStack gap={1}>
            <Text color="secondary">Meet in the middle</Text>
            <Heading level={1} className="ui-ask" tabIndex={-1} data-autofocus="dialog-title">{mineToSay ? "Where are you?" : `Where is person ${(m.ask as number) + 1}?`}</Heading>
          </VStack>
        </StackItem>
        <IconButton size={size} label="Close" icon={<X size={18} />} variant="ghost" onClick={meet.skip} />
      </HStack>
      {mineToSay && !m.linked && m.me === null && <Text>Next, you get a link that asks your friends the same.</Text>}
      {friend && n === 1 && <HStack gap={2} vAlign="center"><Who i={0} /><Text>{`Your friend is at ${startName(m.starts[0])}`}</Text></HStack>}
      {friend && !!m.lost && <Text role="status">{n ? "One place in this link is no longer on the map." : "Your friend’s place is no longer on the map. Answer, then send them the link back."}</Text>}
      {old && <Text role="status">{`This link is ${age(m.id)} old, so ${n > 1 ? "people" : "your friend"} may have moved.`}</Text>}
      <VStack gap={3}>
        {mineToSay && !norm(q) && <LocateButton finding={mine.finding || step === "finding"} ask={() => (mine.here ? void locate() : mine.ask())} />}
        {step === "rough" && <Text type="supporting" color="secondary" role="status">Your phone is not sure where you are. Search instead.</Text>}
        <TextInput size={size} width="100%" label={mineToSay ? "Or search where you are" : "Where they are"} isLabelHidden type="search" startIcon="search" hasClear hasAutoFocus={!touch}
          placeholder={mineToSay ? "Or a building, room or place" : "Building, room or place"} value={q} onChange={(v) => (setQ(v), setStep(""), asked.current++, mine.callOff())} />
        {!!norm(q) && (nothingMatches(q, dq, hits.length) ? <Text color="secondary" role="status">No matches. Try a building or a room number.</Text>
          : <List density="compact">{hits.map((h) => <HitItem key={hitKey(h)} h={h} onPick={() => meet.answer(h)} />)}</List>)}
      </VStack>
      {friend && n > 1 && !norm(q) && (
        <VStack gap={2}>
          <Text color="secondary">Already in? Tap your place.</Text>
          <HStack gap={2} wrap="wrap">
            {m.starts.map((s, i) => <Button key={i} size={size} label={startName(s)} icon={<Who i={i} />} onClick={() => meet.iAm(i)} />)}
          </HStack>
        </VStack>
      )}
      {typeof m.ask === "number" && m.ask < n && !norm(q) && <Button size={size} variant="ghost" label={`Remove ${startName(m.starts[m.ask])}`} onClick={() => meet.remove(m.ask as number)} />}
    </VStack>
  );
}
