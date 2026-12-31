// A long list's rows under what they share, such as their building: closed, one row says how many and how far; a tap opens its places under it.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { List } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { ReactNode } from "react";

/** line: the grey line under the title; end: at the row's end; rows: drawn once it is open, under `note`, what is true of them all. */
export const GroupRow = ({ icon, title, line, end, isOpen, onOpenChange, note, rows, ...rest }: { icon?: ReactNode; title: ReactNode; line: ReactNode; end?: ReactNode; isOpen: boolean; onOpenChange: (on: boolean) => void; note?: ReactNode; rows: () => ReactNode; "data-peek"?: "open" }) => (
  <Collapsible isOpen={isOpen} onOpenChange={onOpenChange} trigger={
    <HStack {...rest} gap={3} vAlign="center" paddingBlock={1} className="ui-fold">
      {icon}
      <StackItem size="fill"><VStack gap={0}><Text maxLines={2}>{title}</Text>{line}</VStack></StackItem>
      {end && <Text type="supporting" color="secondary" hasTabularNumbers textWrap="nowrap">{end}</Text>}
    </HStack>
  }>
    {isOpen && note}
    {isOpen && <List density="compact">{rows()}</List>}
  </Collapsible>
);
/** The open ones of a list's groups, toggled. */
export const toggled = (open: ReadonlySet<string>, id: string, on: boolean) => new Set(on ? [...open, id] : [...open].filter((x) => x !== id));
