// "What's wrong?": one tap on a kind sends the report. Words are asked for only after that, and only an idea needs them.
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Grid } from "@astryxdesign/core/Grid";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { Bug, Lightbulb, MapPinOff, MapPinX, MonitorSmartphone, Route, Send, type LucideIcon } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Disc } from "../ui/card/Disc";
import { FactRow } from "../ui/card/FactRow";
import { size, touch } from "../ui/Header";
import { ui } from "../ui/store";
import { report, send, type Subject } from "./live";
import { TEXT_MAX, type Kind } from "./receive";

const KINDS: [Kind, string, LucideIcon, "red" | "orange" | "purple" | "green"][] = [
  ["info", "Wrong info", MapPinX, "red"], ["route", "Bad directions", Route, "orange"],
  ["broken", "Broken or slow", Bug, "purple"], ["idea", "I have an idea", Lightbulb, "green"],
];

/** What a tap does and sends, said before the tap. */
const SENT: [LucideIcon, string][] = [
  [Send, "One tap sends it to the app’s maker"],
  [MonitorSmartphone, "With this card, browser, screen and graphics"],
  [MapPinOff, "Never your location"],
];

export function ReportDialog() {
  const at = useSyncExternalStore(report.subscribe, report.get);
  return (
    <Dialog isOpen={!!at} onOpenChange={(o) => !o && report.close()} purpose="form" width="22rem" padding={0}>
      {at && <Form at={at} />}
    </Dialog>
  );
}

function Form({ at }: { at: Subject }) {
  const [id] = useState(() => crypto.randomUUID());
  const [kind, setKind] = useState<Kind | null>(null);
  const [text, setText] = useState("");
  const [step, setStep] = useState<"" | "sending" | "sent" | "failed">("");
  /** The words that arrived; null before the first report did. */
  const [arrived, setArrived] = useState<string | null>(null);
  const words = text.trim(), idea = kind === "idea";
  const post = async (kind: Kind) => {
    setStep("sending");
    const { quality, offline } = ui.get();
    const ok = await send({ id, kind, text: words, ...at, device: `${innerWidth}x${innerHeight}, ${quality} graphics, version ${offline.version || "unknown"}` });
    setStep(ok ? "sent" : "failed");
    if (ok) setArrived(words);
  };
  const pick = (k: Kind) => (setKind(k), k !== "idea" && void post(k));
  const header = (title: string) => <DialogHeader title={title} subtitle={at.about || undefined} onOpenChange={report.close} hasDivider={false} />;

  if (!kind) return (
    <VStack gap={3} padding={4}>
      {header("What’s wrong?")}
      <Grid columns={2} gap={2}>
        {KINDS.map(([k, label, icon, hue]) => (
          <Button key={k} variant="secondary" label={label} className="ui-topic" icon={<Disc icon={icon} hue={hue} size="lg" />} onClick={() => pick(k)} />
        ))}
      </Grid>
      <VStack gap={1}>
        {SENT.map(([icon, say]) => <FactRow key={say} icon={icon}><Text type="supporting" color="secondary">{say}</Text></FactRow>)}
      </VStack>
    </VStack>
  );
  const over = !!arrived, left = !over && !!words;
  return (
    <VStack gap={3} padding={4}>
      {header(step === "sent" ? "Sent, thank you!" : idea ? "What’s your idea?" : step === "failed" ? "Not sent" : "Sending…")}
      {!over && <TextArea label={idea ? "Your idea" : "Anything to add?"} isOptional={!idea} rows={3} htmlMaxLength={TEXT_MAX} value={text} onChange={setText}
        hasAutoFocus={idea || !touch} placeholder="Add your email if you want a reply." width="100%" />}
      <VStack gap={0} role="status">
        {step === "failed" && <Text>Could not send. Check your connection and try again.</Text>}
      </VStack>
      <Button variant="primary" size={size} width="100%" isLoading={step === "sending"} isDisabled={idea && !words}
        label={step === "failed" ? "Try again" : left || (idea && !over) ? "Send" : "Done"}
        onClick={() => (step === "failed" || left ? void post(kind) : report.close())} />
    </VStack>
  );
}
