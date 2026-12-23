// A closed section of a card: its icon, its name and, where it helps to decide on a tap, a line of what is in it.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Disc, type Hue } from "./Disc";

type Props = Omit<ComponentProps<typeof Collapsible>, "trigger" | "title"> & { icon: LucideIcon; hue?: Hue; title: string; hint?: string; end?: ReactNode };

/** end: at the row's end, before the chevron, such as a Guess token. */
export const Fold = ({ icon, hue, title, hint, end, ...rest }: Props) => (
  <Collapsible {...rest} trigger={
    <HStack gap={3} vAlign="center">
      <Disc icon={icon} hue={hue} />
      <StackItem size="fill">
        <VStack gap={0}>
          <Text weight="semibold">{title}</Text>
          {hint && <Text type="supporting" color="secondary" maxLines={1}>{hint}</Text>}
        </VStack>
      </StackItem>
      {end}
    </HStack>
  } />
);
