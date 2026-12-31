// What the map draws, each kind with the mark it has there: a tap hides it, the next brings it back.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { EyeOff } from "lucide-react";
import type { ReactNode } from "react";
import { size } from "../../Header";
import "./controls.css";

/** marks: said before the name while the kind shows. Kinds not in names keep their value. */
export function Pills<K extends string>({ label, names, marks, value, set }: { label: string; names: Partial<Record<K, string>>; marks: Record<K, ReactNode>; value: Record<K, boolean>; set: (v: Record<K, boolean>) => void }) {
  const kinds = Object.keys(names) as K[], on = kinds.filter((k) => value[k]), all = on.length === kinds.length;
  const show = (some: string[]) => set({ ...value, ...Object.fromEntries(kinds.map((k) => [k, some.includes(k)])) });
  return (
    <VStack gap={1}>
      <HStack gap={2} vAlign="center" justify="between">
        <Text type="supporting" color="secondary">Tap one to show or hide it.</Text>
        <Button size={size} variant="ghost" label={all ? "Hide all" : "Show all"} onClick={() => show(all ? [] : kinds)} />
      </HStack>
      <ToggleButtonGroup type="multiple" size={size} label={label} value={on} onChange={(v) => show(v as string[])}>
        {kinds.map((k) => <ToggleButton key={k} value={k} label={names[k]!} className="ui-shown" icon={<EyeOff size={16} aria-hidden />} pressedIcon={marks[k]}>{names[k]}</ToggleButton>)}
      </ToggleButtonGroup>
    </VStack>
  );
}
