// A closed section of a card, in one line: its icon, its name and, at the line's end, the short answer it holds. Its icon is grey, so colour is left for what a card says is open or closed.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import "./card.css";

type Props = Omit<ComponentProps<typeof Collapsible>, "trigger" | "title"> & { icon: LucideIcon; title: string; hint?: ReactNode };

/** hint: a few words (facts/hints.ts LINE). Where they do not fit beside the name, they stand under it. */
export const Fold = ({ icon: Icon, title, hint, ...rest }: Props) => (
  <Collapsible {...rest} trigger={
    <HStack gap={3} vAlign="center" className="ui-fold">
      <Icon size={20} aria-hidden className="ui-fold-icon" />
      <StackItem size="fill">
        <HStack gap={2} vAlign="center" justify="between" wrap="wrap" className="ui-fold-line">
          <Text weight="medium">{title}</Text>
          {hint && <Text color="secondary" maxLines={1} hasTabularNumbers>{hint}</Text>}
        </HStack>
      </StackItem>
    </HStack>
  } />
);
