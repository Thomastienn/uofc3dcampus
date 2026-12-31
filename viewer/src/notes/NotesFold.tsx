// Notes on the card of a place, room or building: a field to leave a line, and under it those people left there, on a building's those of its rooms
// and cafés too, the latest first and fetched some at a time once it is open. No replies.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { MoreMenu } from "@astryxdesign/core/MoreMenu";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { Ellipsis, Flag, StickyNote, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Fold } from "../ui/card/Fold";
import { size, touch } from "../ui/Header";
import { keyOf, type Where } from "./find";
import { notes } from "./live";
import { month, nameOf, NOTE_MAX, shownOn, tidy, wrong } from "./text";

const HELD = "Held back, only you see it";

/** Whether a card's notes were asked for. They stand at its top then, where nothing that loads later moves them; no more once it closes. */
export function useAsked(of: Where) {
  const { read } = useSyncExternalStore(notes.subscribe, notes.get), place = keyOf(of);
  useEffect(() => () => void (place && notes.closed(place)), [place]);
  return !!place && read?.place === place;
}

/** Nothing while there are none, until the card's menu asks to leave the first. */
export function NotesFold({ of }: { of: Where }) {
  const { latest, pages, mine, read } = useSyncExternalStore(notes.subscribe, notes.get), place = keyOf(of), asked = place && read?.place === place ? read : null;
  const [text, setText] = useState(""), [id, setId] = useState(notes.newId), [sending, setSending] = useState(false), [said, setSaid] = useState(""), [lost, setLost] = useState(false), [open, setOpen] = useState(!!asked);
  useEffect(() => void notes.load(), []);
  const box = useRef<HTMLDivElement>(null), shown = useRef<typeof asked>(null);
  useEffect(() => { if (place && asked) setOpen(true), void notes.more(place); }, [place, asked]);
  // once for each ask, and only once open: folded, the field is not there to take the keyboard
  useEffect(() => {
    if (!asked || !open || shown.current === asked) return;
    shown.current = asked;
    box.current?.scrollIntoView({ block: "nearest" });
    if (asked.write && !touch) box.current?.querySelector("input")?.focus();
  }, [asked, open]);
  if (!place) return null;
  const page = pages[place], own = mine.filter((m) => shownOn(place, m.place)), here = [...own.filter((m) => m.held), ...(page?.notes ?? [])], last = here[0] ?? latest?.find((x) => shownOn(place, x.place)), line = tidy(text), bad = wrong(line), left = NOTE_MAX - line.length;
  const leave = async () => {
    if (!line || bad || sending) return;
    setSending(true);
    const how = await notes.leave(id, place, line);
    setSending(false), setLost(how === "lost"), setSaid(how === "lost" ? "" : how === "held" ? HELD : "Your note is up");
    if (how !== "lost") setText(""), setId(notes.newId());
  };
  /** Changed after a try that got no answer it is another note: the first may be up, and its id would keep the old words. */
  const type = (t: string) => { setText(t.slice(0, NOTE_MAX)); if (lost) setLost(false), setId(notes.newId()); };
  const act =(did: Promise<boolean>) => void did.then((ok) => setLost(!ok));
  if (!last && !asked && !open) return null;
  return (
    <Fold isOpen={open} icon={StickyNote} title="Notes" hint={!open && last && `“${last.text}”`}
      onOpenChange={(o) => { setOpen(o); if (o && !page) void notes.more(place); }}>
      <VStack gap={3}>
        <VStack gap={1} ref={box} data-peek={asked ? "open" : undefined}>
          <HStack gap={2} vAlign="start">
            <StackItem size="fill"><TextInput size={size} width="100%" label="Leave a note" isLabelHidden placeholder="Leave a note" value={text} onChange={type} onEnter={() => void leave()} enterKeyHint="send"
              status={bad ? { type: "error", message: bad } : undefined} /></StackItem>
            <Button variant={line ? "primary" : "secondary"} size={size} label="Post" isLoading={sending} isDisabled={!line || !!bad} onClick={() => void leave()} />
          </HStack>
          {line && !bad && <Text type="supporting" color="secondary">{left < 40 ? `${left} letters left` : "Stays for good. No insults, politics or private details."}</Text>}
          {lost && <Text type="supporting" role="alert">That did not go through. Try again.</Text>}
          <VisuallyHidden as="div" role="status">{said}</VisuallyHidden>
        </VStack>
        {!page && <Text color="secondary">{page === null ? "Could not load the notes." : "Loading…"}</Text>}
        {here.length > 0 && <List density="compact" edge="flush" hasDividers>
          {here.map((x, i) => {
            const m = own.find((o) => o.n === x.n);
            return (
              <ListItem key={x.n} data-peek={asked && !i ? "open" : undefined} label={<Text>{x.text}</Text>} description={m?.held ? HELD : `${x.place === place ? "" : `${nameOf(x.place)} · `}${month(x.day)}${m ? " · yours" : ""}`}
                endContent={<MoreMenu size={size} alignment="end" label="Note options" icon={<Ellipsis size={16} color="var(--color-icon-secondary)" />} items={[m ? { label: "Take it back", icon: <Trash2 size={16} />, onClick: () => act(notes.takeBack(m)) } : { label: "Report", icon: <Flag size={16} />, onClick: () => act(notes.report(x.n)) }]} />} />
            );
          })}
        </List>}
        {page?.more && <Button variant="ghost" size={size} label="Show older notes" clickAction={() => notes.more(place)} />}
      </VStack>
    </Fold>
  );
}
