import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { X } from "lucide-react";
import { useSyncExternalStore } from "react";
import { size } from "../ui/Header";
import { install } from "./install";

/** The button, or the steps where a page may not open the browser's prompt. Also in Settings. */
export function Install() {
  const way = useSyncExternalStore(install.subscribe, install.way);
  if (way === "prompt") return <Button size={size} variant="primary" label="Add to home screen" onClick={install.prompt} />;
  return <Text type="supporting" color="secondary">{way === "steps" ? "Tap Share in your browser (in Safari it may be under •••), then Add to Home Screen."
    : "Look for Install or Add to Home screen in your browser's menu. Not every browser has it."}</Text>;
}

/** Under search on phones, until it is closed. */
export const InstallCard = () => (
  <Card elevation="low" padding={2} className="ui-status">
    <HStack gap={2} vAlign="start">
      <StackItem size="fill"><VStack gap={1} hAlign="start"><Text weight="medium">Use this map like an app</Text><Install /></VStack></StackItem>
      <IconButton size={size} variant="ghost" label="Close" icon={<X size={18} />} onClick={install.close} />
    </HStack>
  </Card>
);
