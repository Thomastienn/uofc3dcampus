// Directions sheet: a room's or building's page for guests, small as it prints, with the host's own title and time. Those stay in this panel:
// not kept, sent, or put in the link. Loaded when first opened.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Printer } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { placeQuery } from "../../camera/link";
import { Header, size } from "../../ui/Header";
import { actions, isSpot, spotName, type BuildingRef, type Spot, type UIState } from "../../ui/store";
import { SheetPage } from "./SheetPage";
import type { Sheet } from "./ways";

export default function SheetPanel({ s, to, onBack, onClose }: { s: UIState; to: Spot | BuildingRef; onBack: () => void; onClose: () => void }) {
  const [title, setTitle] = useState(""), [when, setWhen] = useState(""), [stepFree, setStepFree] = useState(s.prefs.stairs === Infinity);
  const [sheet, setSheet] = useState<Sheet | "failed" | null>(null);
  const name = isSpot(to) ? spotName(to) : to.name;
  useEffect(() => {
    let live = true;
    setSheet(null);
    actions.sheet(to, stepFree).then((x) => live && setSheet(x), (e) => (console.error(e), live && setSheet("failed")));
    return () => void (live = false);
  }, [to, stepFree, s.parking]);
  // the name a browser gives the PDF
  useEffect(() => {
    const was = document.title;
    document.title = `Directions to ${name}`;
    return () => void (document.title = was);
  }, [name]);
  const query = isSpot(to) ? placeQuery(to) : `?${new URLSearchParams({ b: to.id })}`, page = sheet && sheet !== "failed" && !!sheet.ways.length
    && <SheetPage to={to} sheet={sheet} title={title.trim()} when={when.trim()} stepFree={stepFree} link={location.origin + location.pathname + query} />;
  return (
    <VStack gap={3}>
      <Header title="Directions sheet" sub={name} back={onBack} onClose={onClose} />
      <TextInput size={size} width="100%" label="Event" isOptional placeholder="Thesis defence" value={title} onChange={setTitle} />
      <TextInput size={size} width="100%" label="When" isOptional placeholder="Friday, January 15, 2 pm" value={when} onChange={setWhen} />
      <Switch label="Step-free" width="100%" labelPosition="start" labelSpacing="spread" value={stepFree} onChange={setStepFree} />
      <Button size="lg" width="100%" variant="primary" label="Print or save as PDF" icon={<Printer size={18} />} isDisabled={!page} onClick={() => print()} />
      {sheet === null ? <HStack gap={2} vAlign="center" role="status"><Spinner size="sm" /><Text color="secondary">Finding the ways there…</Text></HStack>
        : sheet === "failed" ? <Text role="status">The ways could not be loaded. Check your connection, then open the sheet again.</Text>
        : page ? <div className="sheet-fit">{page}</div> : <Text role="status">No way there was found.</Text>}
      {page && createPortal(<div className="sheet-print">{page}</div>, document.body)}
    </VStack>
  );
}
