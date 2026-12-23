// The line a card answers first with: open or closed, in green, amber or red. Closed and closing soon fill the row, so nobody walks there for nothing.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import "./card.css";
import { Disc, type Hue } from "./Disc";

export type Tone = "success" | "warning" | "error" | "neutral";
const HUE: Record<Tone, Hue> = { success: "green", warning: "orange", error: "red", neutral: "gray" };

/** say: the state in bold; when: what follows it in grey; sub: one more line under them; children: what a tap unfolds. */
export function Status({ tone, icon, say, when, sub, children }: { tone: Tone; icon: LucideIcon; say: string; when?: string; sub?: ReactNode; children?: ReactNode }) {
  const line = (
    <HStack gap={3} vAlign="center">
      <Disc icon={icon} hue={HUE[tone]} />
      <StackItem size="fill">
        <VStack gap={0}>
          <Text hasTabularNumbers><Text weight="semibold" color="inherit" className="ui-status-say">{say}</Text>{when && <Text color="secondary">{` ${when}`}</Text>}</Text>
          {sub}
        </VStack>
      </StackItem>
    </HStack>
  );
  return (
    <VStack className="ui-status-line" data-tone={tone}>
      {children ? <Collapsible defaultIsOpen={false} trigger={line}>{children}</Collapsible> : line}
    </VStack>
  );
}
