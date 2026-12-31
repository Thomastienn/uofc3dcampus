// Puts classes on My classes: the schedule copied from the student portal in one paste, or a class typed with its section. It is read in the
// browser (paste.ts); the text itself goes nowhere and is dropped once read.
import { Button } from "@astryxdesign/core/Button";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { ClipboardPaste, Copy, ExternalLink } from "lucide-react";
import { useRef, useState } from "react";
import { Disc } from "../../ui/card/Disc";
import { size } from "../../ui/Header";
import { ui } from "../../ui/store";
import { loadCourses, loadSubject } from "../courses";
import { mine, update } from "./mine";
import { coursesIn, readPaste } from "./paste";

const NONE = "No class found. Copy the whole schedule page, or type a course with its section, such as CPSC 217 L01.";
const missedSay = (missed: string[]) => `No section found for ${missed.join(", ")}. Type ${missed.length > 1 ? "each" : "it"} with its section, such as ${missed[0]} L01.`;

/** onAdded: some were found; what to say of those that were not, else "". */
export function AddClasses({ today, onAdded }: { today: string; onAdded: (say: string) => void }) {
  const [text, setText] = useState(""), [say, setSay] = useState(""), [busy, setBusy] = useState(false), field = useRef<HTMLTextAreaElement>(null);
  async function take(from: string) {
    setText(from), setSay(""), setBusy(true);
    try {
      const ix = await loadCourses();
      if (!ix) throw new Error("no index");
      const codes = [...new Set(coursesIn(from, ix.subjects).map((c) => c.subject))];
      const files = Object.fromEntries(await Promise.all(codes.map(async (c) => [c, await loadSubject(c)] as const)));
      const read = readPaste(from, ix.subjects, files, ix.terms.filter((t) => t.to >= today), ui.get().buildings.map((b) => b.id));
      const { found, missed } = read;
      if (!found.length) return setSay(missed.length ? missedSay(missed) : NONE);
      mine.set(update(mine.get(), read));
      setText(""), onAdded(missed.length ? missedSay(missed) : "");
    } catch {
      setSay("Could not load the schedule. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  const byHand = () => (setSay("Your browser did not let us read what you copied. Paste it in the field instead."), field.current?.focus());
  const paste = () => (navigator.clipboard?.readText ? navigator.clipboard.readText().then(take, byHand) : byHand());
  return (
    <VStack gap={3}>
      <List density="compact" edge="flush">
        <ListItem label="Open your schedule in My UCalgary" startContent={<Disc icon={ExternalLink} hue="blue" />} href="https://my.ucalgary.ca/" target="_blank" rel="noopener noreferrer" />
        <ListItem label="Select the whole page and copy it" startContent={<Disc icon={Copy} hue="blue" />} />
      </List>
      <Button size={size} variant="primary" width="100%" label="Paste my schedule" icon={<ClipboardPaste size={18} />} isLoading={busy} onClick={paste} />
      <TextArea ref={field} size={size} width="100%" rows={2} label="Or type your classes" placeholder="CPSC 217 L01, CPSC 217 T03" value={text} onChange={setText} hasSpellCheck={false}
        status={say ? { type: "warning", message: say } : undefined}
        onPaste={(e) => { if (!text) e.preventDefault(), void take(e.clipboardData.getData("text")); }} />
      {text.trim() && <Button size={size} width="100%" label="Add these classes" isDisabled={busy} onClick={() => void take(text)} />}
      <Text type="supporting" color="secondary">Only your classes and their buildings are kept, only on this device. What you paste is never sent.</Text>
    </VStack>
  );
}
