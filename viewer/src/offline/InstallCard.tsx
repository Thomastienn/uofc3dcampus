import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Download, EllipsisVertical, Share, SquarePlus, X } from "lucide-react";
import { useSyncExternalStore } from "react";
import icon from "../../icon.svg";
import { Taps } from "../ui/card/Taps";
import { size } from "../ui/Header";
import { install } from "./install";

/** The button, or the steps where a page may not open the browser's prompt. Also in Settings. */
export function Install() {
  const way = useSyncExternalStore(install.subscribe, install.way);
  if (way === "prompt") return <Button size={size} variant="primary" label="Add to home screen" onClick={install.prompt} />;
  const steps = way === "steps";
  return (
    <VStack gap={0.5}>
      <Taps of={steps ? [[Share, "Share"], [SquarePlus, "Add to Home Screen"]] : [[EllipsisVertical, "Browser menu"], [Download, "Install"]]} />
      <Text type="supporting" color="secondary">{steps ? "In Safari, Share may be under •••" : "Or Add to Home screen. Not every browser has it."}</Text>
    </VStack>
  );
}

/** Under search on phones, until it is closed. */
export const InstallCard = () => (
  <Card elevation="low" padding={2} className="ui-status">
    <HStack gap={2} vAlign="start">
      <img src={icon} alt="" width={40} height={40} />
      <StackItem size="fill"><VStack gap={1} hAlign="start"><Text weight="semibold">Use this map like an app</Text><Install /></VStack></StackItem>
      <IconButton size={size} variant="ghost" label="Close" icon={<X size={18} />} onClick={install.close} />
    </HStack>
  </Card>
);
