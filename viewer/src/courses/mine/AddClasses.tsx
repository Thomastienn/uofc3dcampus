// Puts classes on My classes: the calendar file the student portal gives, its page copied and pasted, or a class typed with its section. It is
// read in the browser (ics.ts, paste.ts); the file or text itself goes nowhere and is dropped once read.
import { Button } from "@astryxdesign/core/Button";
import { FileInput } from "@astryxdesign/core/FileInput";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarArrowDown, ExternalLink, Keyboard, LogIn } from "lucide-react";
import { useState } from "react";
import { Disc } from "../../ui/card/Disc";
import { Fold } from "../../ui/card/Fold";
import { size } from "../../ui/Header";
import { ui } from "../../ui/store";
import { loadCourses, loadIds, loadSubject } from "../courses";
import { icsEvents } from "./ics";
import { mine, update } from "./mine";
import { fileSay, readSchedule, subjectsIn } from "./paste";

const NONE = "No class found. Type each course with its section, such as CPSC 217 L01.";
const NONE_FILE = "No class of this term or the next found in that file. Pick the right term on that page and download it again, or type your classes below.";
const missedSay = (missed: string[]) => `No class found for ${missed.join(", ")}. Check ${missed.length > 1 ? "each" : "its"} code and section, such as CPSC 217 L01.`;

/** onAdded: some were found; what to say of those that were not, else "". */
export function AddClasses({ today, onAdded }: { today: string; onAdded: (say: string) => void }) {
  const [text, setText] = useState(""), [say, setSay] = useState<{ of: "file" | "text"; message: string } | null>(null), [busy, setBusy] = useState(false);
  async function take(from: string, of: "file" | "text") {
    const no = (message: string) => setSay({ of, message });
    setSay(null), setBusy(true);
    try {
      const ix = await loadCourses();
      if (!ix) throw new Error("no index");
      const ids = icsEvents(from) ? await loadIds() : {};
      const files = Object.fromEntries(await Promise.all(subjectsIn(from, ix.subjects, ids).map(async (c) => [c, await loadSubject(c)] as const)));
      const read = readSchedule(from, ix.subjects, ids, files, ix.terms.filter((t) => t.to >= today), ui.get().buildings), { found, missed } = read, before = mine.get();
      const told = of === "file" ? fileSay(read, before) : missed.length ? missedSay(missed) : "";
      if (!found.length) return no(told || (of === "file" ? NONE_FILE : NONE));
      mine.set(update(before, read));
      setText(""), onAdded(told);
    } catch {
      no("Could not load the schedule. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  const status = (of: "file" | "text") => (say?.of === of ? { type: "warning" as const, message: say.message } : undefined);
  return (
    <VStack gap={3}>
      <List density="compact" edge="flush">
        <ListItem label="Sign in to My UCalgary" startContent={<Disc icon={LogIn} hue="blue" />} endContent={<ExternalLink size={16} aria-hidden />} href="https://my.ucalgary.ca/" target="_blank" rel="noopener noreferrer" />
        <ListItem label="Click Download Calendar" startContent={<Disc icon={CalendarArrowDown} hue="blue" />} description={<Text type="supporting" color="secondary">On Home, pick your term. It is under Enrolled Courses.</Text>} />
      </List>
      <FileInput mode="dropzone" width="100%" label="Calendar file" isLabelHidden placeholder="Choose calendar file" maxSize={1_000_000} value={null} isLoading={busy} status={status("file")} statusVariant="detached"
        onChange={(f) => { if (f instanceof File) void f.text().then((t) => take(t, "file")); }} />
      <Fold defaultIsOpen={false} icon={Keyboard} title="No file?" hint="Type or paste them"><VStack gap={2} paddingBlock={2}>
        <TextArea size={size} width="100%" rows={2} label="Your classes, or that page copied and pasted" placeholder="CPSC 217 L01, CPSC 217 T03" value={text} onChange={setText} hasSpellCheck={false} status={status("text")}
          onPaste={(e) => { if (text) return; const t = e.clipboardData.getData("text"); e.preventDefault(), setText(t), void take(t, "text"); }} />
        {text.trim() && <Button size={size} width="100%" label="Add these classes" isDisabled={busy} onClick={() => void take(text, "text")} />}
      </VStack></Fold>
      <Text type="supporting" color="secondary">Never sent. Your name and student number are not kept.</Text>
    </VStack>
  );
}
