// The rows every Settings tab is made of: a section that folds, a switch, and a choice of one with every option in view.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { StackItem } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Fold } from "../../card/Fold";
import { size } from "../../Header";
import "./controls.css";

/** hint: how it is set, so people check a setting without expanding its controls. */
export const Details = ({ open, children, ...fold }: { title: string; hint?: string; icon: LucideIcon; open?: boolean; children: ReactNode }) => (
  <Fold {...fold} defaultIsOpen={!!open}>
    <VStack gap={3} paddingBlockStart={2} paddingBlockEnd={3}>{children}</VStack>
  </Fold>
);

export const enabled = (values: boolean[]) => (values.every(Boolean) ? "All on" : values.some(Boolean) ? `${values.filter(Boolean).length} of ${values.length} on` : "All off");

/** A setting: its name at the start, its switch at the row's end. */
export const Toggle = (p: ComponentProps<typeof Switch>) => <Switch {...p} labelPosition="start" labelSpacing="spread" width="100%" />;

/** What a choice still needs before it does anything, and the button that turns it on. */
export const Needs = ({ say, onClick, off }: { say: string; onClick: () => void; off?: boolean }) => (
  <HStack gap={2} vAlign="center" className="ui-needs">
    <StackItem size="fill"><Text type="supporting" color="secondary">{say}</Text></StackItem>
    <Button size={size} label="Turn on" isDisabled={off} onClick={onClick} />
  </HStack>
);

/** Names to choose from, as Segments takes them. */
export const named = <K extends string>(names: Record<K, string>, icons?: Record<K, ReactNode>) => (Object.keys(names) as K[]).map((k): [K, string, ReactNode?] => [k, names[k], icons?.[k]]);

/** One of a few: one tap picks it. of: value, name and, over the name, a picture. off: why nothing can be picked now. */
export const Segments = <K extends string>({ label, of, value, onChange, off }: { label: string; of: [K, string, ReactNode?][]; value: K; onChange: (v: K) => void; off?: string }) => (
  <VStack gap={1}>
    <Text weight="medium" color={off ? "disabled" : undefined}>{label}</Text>
    <SegmentedControl size={size} label={label} layout="fill" className={of[0][2] ? "seg-fit seg-over" : "seg-fit"} value={value} isDisabled={!!off} disabledMessage={off} onChange={(v) => onChange(v as K)}>
      {of.map(([k, name, picture]) => <SegmentedControlItem key={k} value={k} label={name} icon={picture} />)}
    </SegmentedControl>
  </VStack>
);
