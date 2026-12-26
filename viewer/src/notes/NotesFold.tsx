// Notes on the card of a place, room or building: the lines people left there, on a building's those of its rooms and cafés too, the latest first and
// fetched some at a time once it is open, and a field to leave one. No replies.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Flag, StickyNote, Trash2 } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Fold } from "../ui/card/Fold";
import { size } from "../ui/Header";
import { keyOf, type Where } from "./find";
import { notes } from "./live";
import { month, nameOf, NOTE_MAX, shownOn, wrong } from "./text";
import "./notes.css";

const SAID = { shown: "It is up. Thank you.", held: "The automatic check held this back, so only you see it. If it was wrong, the student who makes this map can let it through.", lost: "Could not leave it. Check your connection and try again." };

export function NotesFold({ of }: { of: Where }) {
  const { latest, pages, mine, read } = useSyncExternalStore(notes.subscribe, notes.get), place = keyOf(of);
  const [text, setText] = useState(""), [id, setId] = useState(notes.newId), [step, setStep] = useState<"" | "sending" | keyof typeof SAID>(""), [lost, setLost] = useState(false);
  useEffect(() => void notes.load(), []);
  useEffect(() => { if (place && read === place) void notes.more(place); }, [place, read]);
  useEffect(() => () => void (place && notes.closed(place)), [place]);
  if (!place) return null;
  const page = pages[place], own = mine.filter((m) => shownOn(place, m.place)), here = [...own.filter((m) => m.held), ...(page?.notes ?? [])], last = here[0] ?? latest?.find((x) => shownOn(place, x.place)), line = text.trim(), bad = wrong(line);
  const leave = async () => {
    if (!line || bad || step === "sending") return;
    setStep("sending");
    const how = await notes.leave(id, place, line);
    setStep(how);
    if (how !== "lost") setText(""), setId(notes.newId());
  };
  const act = (did: Promise<boolean>) => void did.then((ok) => setLost(!ok));
  return (
    <Fold key={String(read === place)} defaultIsOpen={read === place} icon={StickyNote} hue="orange" title="Notes" hint={last ? `“${last.text}”` : "Leave the first one here"}
      onOpenChange={(open) => { if (open && !page) void notes.more(place); }}>
      <VStack gap={3}>
        <TextInput size="lg" width="100%" label="Leave a note" placeholder="One line for whoever comes next" value={text} onChange={(t) => (setText(t.slice(0, NOTE_MAX)), setStep(""))} onEnter={() => void leave()} enterKeyHint="send"
          description={line.length > NOTE_MAX - 40 ? `${NOTE_MAX - line.length} letters left` : undefined} status={bad ? { type: "error", message: bad } : undefined} />
        {(line || step) && <>
          <Button variant="primary" size={size} width="100%" label="Leave it here" isLoading={step === "sending"} isDisabled={!line || !!bad} onClick={() => void leave()} />
          <Text type="supporting">It stays for good, with the month, and your name only if you write it. A program checks each one and holds back insults, politics and anything private about someone.</Text>
        </>}
        <VStack gap={0} role="status">{step && step !== "sending" && <Text>{SAID[step]}</Text>}</VStack>
        {!page && <Text color="secondary">{page === null ? "Could not load the notes." : "Loading…"}</Text>}
        {here.length > 0 && <VStack gap={2} as="ul" className="ui-notes">
          {here.map((x, i) => {
            const m = own.find((o) => o.n === x.n);
            return (
              <li key={x.n} data-peek={read === place && !i ? "open" : undefined} className="ui-note" data-held={m?.held || undefined}>
                <HStack gap={1} vAlign="start">
                  <StackItem size="fill"><VStack gap={0}>
                    <Text>{x.text}</Text>
                    <Text type="supporting" color="secondary">{`${x.place === place ? "" : `${nameOf(x.place)} · `}${month(x.day)}${m ? " · yours" : ""}${m?.held ? " · held back" : ""}`}</Text>
                  </VStack></StackItem>
                  {m ? <IconButton size={size} variant="ghost" label="Take it back" tooltip="Take it back" icon={<Trash2 size={16} />} onClick={() => act(notes.takeBack(m))} />
                    : <IconButton size={size} variant="ghost" label="Report this note" tooltip="Report this note" icon={<Flag size={16} />} onClick={() => act(notes.report(x.n))} />}
                </HStack>
              </li>
            );
          })}
        </VStack>}
        {page?.more && <Button size={size} label="Show older notes" clickAction={() => notes.more(place)} />}
        {lost && <Text role="alert">That did not go through. Check your connection and try again.</Text>}
      </VStack>
    </Fold>
  );
}
