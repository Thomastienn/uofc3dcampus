import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowLeft, X } from "lucide-react";
import { readPhone } from "../quality";

export const touch = readPhone(location.search) ?? matchMedia("(pointer: coarse)").matches;
/** Finger-sized controls (44 px targets) on phones and touch screens. */
export const size = touch || matchMedia("(max-width: 640px)").matches ? "lg" : "md";

/** Panel title, optional subtitle, back and close buttons. */
export const Header = ({ title, sub, onClose, back }: { title: string; sub?: string; onClose?: () => void; back?: () => void }) => (
  <HStack gap={2} vAlign="start">
    {back && <IconButton size={size} label="Back" icon={<ArrowLeft size={18} />} variant="ghost" onClick={back} />}
    <StackItem size="fill">
      <VStack gap={0.5}>
        <Heading level={2}>{title}</Heading>
        {sub && <Text color="secondary">{sub}</Text>}
      </VStack>
    </StackItem>
    {onClose && <IconButton size={size} label="Close" icon={<X size={18} />} variant="ghost" onClick={onClose} />}
  </HStack>
);
