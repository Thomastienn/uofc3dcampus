// A fact of a card: an icon that says what about, then the fact.
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export const FactRow = ({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) => (
  <HStack gap={2} vAlign="start">
    <Icon size={18} aria-hidden className="ui-fact-icon" />
    <StackItem size="fill">{children}</StackItem>
  </HStack>
);
