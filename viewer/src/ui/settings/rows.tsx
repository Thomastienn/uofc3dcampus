// The rows every Settings tab is made of: a section that folds, a switch that stands as a section of its own, and a set of category switches.
import { HStack } from "@astryxdesign/core/HStack";
import { Selector } from "@astryxdesign/core/Selector";
import { StackItem } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Disc, type Hue } from "../card/Disc";
import { Fold } from "../card/Fold";
import { size } from "../Header";

export const NEEDS_SCENERY = "Turn on Scenery in Graphics.";

/** A short summary lets people check a setting without expanding its controls. */
export const Details = ({ summary, open, children, ...fold }: { title: string; hint?: string; icon: LucideIcon; hue: Hue; summary?: string; open?: boolean; children: ReactNode }) => (
  <Fold {...fold} defaultIsOpen={!!open} end={summary && <Text color="secondary" hasTabularNumbers>{summary}</Text>}>
    <VStack gap={3} paddingBlockStart={2} paddingBlockEnd={3}>{children}</VStack>
  </Fold>
);

export const enabled = (values: boolean[]) => (values.every(Boolean) ? "All on" : values.some(Boolean) ? `${values.filter(Boolean).length} of ${values.length} on` : "All off");

/** A setting: its name at the start, its switch at the row's end. */
export const Toggle = (p: ComponentProps<typeof Switch>) => <Switch {...p} labelPosition="start" labelSpacing="spread" width="100%" />;

/** Any control in line with the sections' names, behind its disc. */
export const DiscRow = ({ icon, hue, children }: { icon: LucideIcon; hue: Hue; children: ReactNode }) => (
  <HStack gap={3} vAlign="center" paddingBlock={1}>
    <Disc icon={icon} hue={hue} />
    <StackItem size="fill">{children}</StackItem>
  </HStack>
);

/** A choice in line with the others of its group: its name at the start, the list at the row's end. */
export const Pick = <K extends string>({ label, names, value, onChange, off }: { label: string; names: Record<K, string>; value: K; onChange: (v: K) => void; off?: string }) => (
  <HStack gap={3} vAlign="center">
    <StackItem size="fill"><Text weight="semibold" color={off ? "disabled" : undefined}>{label}</Text></StackItem>
    <Selector label={label} isLabelHidden size={size} width="9rem" value={value} isDisabled={!!off} disabledMessage={off} onChange={(v) => onChange(v as K)}
      options={Object.entries<string>(names).map(([value, label]) => ({ value, label }))} />
  </HStack>
);

type Kinds<K extends string> = { names: Partial<Record<K, string>>; value: Record<K, boolean>; set: (v: Record<K, boolean>) => void };

/** The main switch of a set of categories, on while any is. Kinds not in names keep their value. */
export function AllSwitch<K extends string>({ label, description, names, value, set }: Kinds<K> & { label: string; description?: string }) {
  const kinds = Object.keys(names) as K[];
  return <Toggle label={label} description={description} value={kinds.some((k) => value[k])}
    onChange={(on) => set({ ...value, ...Object.fromEntries(kinds.map((k) => [k, on])) })} />;
}

/** A switch per category. off: why none of them does anything now, for the tooltip, as their group says it once in words;
 *  why(k): why k alone does nothing, said under it. */
export function KindSwitches<K extends string>({ names, value, set, off, why }: Kinds<K> & { off?: string; why?: (k: K) => string | undefined }) {
  return (Object.keys(names) as K[]).map((k) => {
    const reason = off ? undefined : why?.(k);
    return <Toggle key={k} label={names[k]!} description={reason} disabledMessage={off ?? reason} isDisabled={!!(off ?? reason)} value={value[k]}
      onChange={(on) => set({ ...value, [k]: on })} />;
  });
}
