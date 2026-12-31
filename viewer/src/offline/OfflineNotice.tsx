import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { WifiOff } from "lucide-react";
import type { UIState } from "../ui/store";

export const saved = (o: UIState["offline"]) => `${o.buildings} building${o.buildings === 1 ? "" : "s"} saved`;

/** Under search: no network. */
export function OfflineNotice({ o }: { o: UIState["offline"] }) {
  if (o.online) return null;
  return (
    <Card elevation="low" padding={2} className="ui-status">
      <HStack gap={2} vAlign="center">
        <WifiOff size={18} aria-hidden className="ui-fact-icon" />
        <Text>Offline<Text color="secondary">{` · ${!o.version ? "only what already loaded works" : o.left > 0 ? `${saved(o)}, others need a connection` : "whole campus saved"}`}</Text></Text>
      </HStack>
    </Card>
  );
}
