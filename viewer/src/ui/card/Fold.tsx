// One line of a card: its icon, what it is about and, at the line's end, the answer. Fold opens to what stands behind the answer; Fact has no more to say.
// The icon is grey, so colour is left for what a card says is open or closed.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import "./card.css";

/** hint: the answer, a few words (facts/hints.ts LINE). Where they do not fit beside the title, they stand under it. sub: a line in grey under both, for what changes the answer. */
interface Line { icon: LucideIcon; title: string; hint?: ReactNode; sub?: ReactNode }
const Row = ({ icon: Icon, title, hint, sub }: Line) => (
  <VStack gap={0} className="ui-fold">
    <HStack gap={3} vAlign="center">
      <Icon size={20} aria-hidden className="ui-fold-icon" />
      <StackItem size="fill">
        <HStack gap={2} vAlign="center" justify="between" wrap="wrap" className="ui-fold-line">
          <Text weight="medium">{title}</Text>
          {hint && <Text color="secondary" maxLines={1} hasTabularNumbers>{hint}</Text>}
        </HStack>
      </StackItem>
    </HStack>
    {sub && <Text type="supporting" color="secondary" hasTabularNumbers className="ui-fold-sub">{sub}</Text>}
  </VStack>
);

export const Fold = ({ icon, title, hint, sub, ...rest }: Line & Omit<ComponentProps<typeof Collapsible>, "trigger" | "title">) => (
  <Collapsible {...rest} trigger={<Row icon={icon} title={title} hint={hint} sub={sub} />} />
);
/** Stands among a card's Folds, in their CollapsibleGroup. */
export const Fact = ({ icon, title, hint, sub, ...rest }: Line & Omit<ComponentProps<"div">, "title">) => <div {...rest} className="ui-fact"><Row icon={icon} title={title} hint={hint} sub={sub} /></div>;
