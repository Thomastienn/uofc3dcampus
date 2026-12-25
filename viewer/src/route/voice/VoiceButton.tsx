// The speaker button that turns spoken steps on and off (voice.ts), and why it cannot be turned on.
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { Text } from "@astryxdesign/core/Text";
import { Volume2, VolumeX } from "lucide-react";
import { useSyncExternalStore } from "react";
import { size } from "../../ui/Header";
import { voice } from "./voice";

export function VoiceButton() {
  const { on } = useSyncExternalStore(voice.subscribe, voice.get);
  return <ToggleButton isIconOnly size={size} label="Read steps aloud" tooltip={on ? "Stop reading steps aloud" : "Read steps aloud"}
    icon={<VolumeX size={18} />} pressedIcon={<Volume2 size={18} />} isPressed={on} onPressedChange={() => void voice.toggle()} />;
}

export function VoiceNote() {
  const { note } = useSyncExternalStore(voice.subscribe, voice.get);
  return note ? <Text color="secondary" role="status">{note}</Text> : null;
}
