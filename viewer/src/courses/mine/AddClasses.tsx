// Puts classes on My classes: the calendar file the student portal gives, its page copied and pasted, or a class typed with its section. It is
// read in the browser (ics.ts, paste.ts); the file or text itself goes nowhere and is dropped once read.
import { Button } from "@astryxdesign/core/Button";
import { FileInput } from "@astryxdesign/core/FileInput";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { useState } from "react";
import { size } from "../../ui/Header";
import { ui } from "../../ui/store";
import { loadCourses, loadSubject } from "../courses";
import { icsTexts } from "./ics";
import { mine, update } from "./mine";
import { coursesIn, readPaste } from "./paste";

const NONE = "No class found. Type each course with its section, such as CPSC 217 L01.";
const NONE_FILE = "No class of this term or the next found in that file. Copy your enrolled courses from the same page and paste them below.";
const missedSay = (missed: string[]) => `No section found for ${missed.join(", ")}. Type ${missed.length > 1 ? "each" : "it"} with its section, such as ${missed[0]} L01.`;

/** onAdded: some were found; what to say of those that were not, else "". */
export function AddClasses({ today, onAdded }: { today: string; onAdded: (say: string) => void }) {
  const [text, setText] = useState(""), [say, setSay] = useState<{ of: "file" | "text"; message: string } | null>(null), [busy, setBusy] = useState(false);
  async function take(from: string, of: "file" | "text") {
    const no = (message: string) => setSay({ of, message });
    setSay(null), setBusy(true);
    try {
      const ix = await loadCourses();
      if (!ix) throw new Error("no index");
      const terms = ix.terms.filter((t) => t.to >= today), texts = icsTexts(from);
      // a calendar file's events are dated, so each is looked for in its own term only
      const parts = texts ? terms.flatMap((t) => (texts.has(t.name) ? [{ part: texts.get(t.name)!, of: [t] }] : [])) : [{ part: from, of: terms }];
      const codes = [...new Set(parts.flatMap((p) => coursesIn(p.part, ix.subjects)).map((c) => c.subject))];
      const files = Object.fromEntries(await Promise.all(codes.map(async (c) => [c, await loadSubject(c)] as const)));
      const reads = parts.map((p) => readPaste(p.part, ix.subjects, files, p.of, ui.get().buildings)), found = reads.flatMap((r) => r.found), missed = [...new Set(reads.flatMap((r) => r.missed))];
      if (!found.length) return no(missed.length ? missedSay(missed) : of === "file" ? NONE_FILE : NONE);
      mine.set(update(mine.get(), { found, out: reads.flatMap((r) => r.out) }));
      setText(""), onAdded(missed.length ? missedSay(missed) : "");
    } catch {
      no("Could not load the schedule. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  const status = (of: "file" | "text") => (say?.of === of ? { type: "warning" as const, message: say.message } : undefined);
  return (
    <VStack gap={4}>
      <List listStyle="decimal" density="compact">
        <ListItem label={<Text>Sign in to <Link href="https://my.ucalgary.ca/" isExternalLink>My UCalgary</Link>.</Text>} />
        <ListItem label={<Text>On its Home page, under Enrolled Courses, click <Text weight="semibold">Download Calendar</Text>.</Text>} />
        <ListItem label={<Text>Choose the downloaded file here.</Text>} />
      </List>
      <FileInput mode="dropzone" width="100%" label="Calendar file" isLabelHidden placeholder="Choose calendar file" accept=".ics,text/calendar" maxSize={1_000_000} value={null} isLoading={busy} status={status("file")} statusVariant="detached"
        onChange={(f) => { if (f instanceof File) void f.text().then((t) => take(t, "file")); }} />
      <VStack gap={2}>
        <TextArea size={size} width="100%" rows={2} label="No file? Type your classes, or paste that page" placeholder="CPSC 217 L01, CPSC 217 T03" value={text} onChange={setText} hasSpellCheck={false} status={status("text")}
          onPaste={(e) => { if (text) return; const t = e.clipboardData.getData("text"); e.preventDefault(), setText(t), void take(t, "text"); }} />
        {text.trim() && <Button size={size} width="100%" label="Add these classes" isDisabled={busy} onClick={() => void take(text, "text")} />}
      </VStack>
      <Text type="supporting" color="secondary">Read on this device and never sent. Only each class and its building are kept, not your name, student number or rooms.</Text>
    </VStack>
  );
}
