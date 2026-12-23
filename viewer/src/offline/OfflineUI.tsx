// The overlay's offline parts: the Settings section, the notices under search (offline, new build ready) and the ?dev readout.

import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useEffect } from "react";
import { size } from "../ui/Header";
import type { UIState } from "../ui/store";
import { refresh, saveAll, update } from "./offline";

const mb = (b: number) => `${b < 10e6 ? (b / 1e6).toFixed(1) : Math.round(b / 1e6)} MB`;
const saved = (o: UIState["offline"]) => `${o.buildings} building${o.buildings === 1 ? "" : "s"} saved`;

/** Settings: what is saved, and the whole-campus download. */
export function OfflineSettings({ o }: { o: UIState["offline"] }) {
  useEffect(() => void refresh(), []);
  if (!o.version) return <Text type="supporting" color="secondary">Offline use starts after the first visit, in browsers that support it.</Text>;
  return (
    <>
      <Text type="supporting" color="secondary">Buildings you open are saved, so they work without a connection.</Text>
      <Text hasTabularNumbers weight="medium">{`${saved(o)} · ${mb(o.bytes)}`}</Text>
      {o.progress !== null ? <ProgressBar label="Downloading campus…" value={o.progress * 100} hasValueLabel />
        : o.left > 0 ? <Button size={size} label={`Download whole campus (about ${mb(o.left)})`} isDisabled={!o.online} onClick={saveAll} />
        : <Text type="supporting" color="secondary">The whole campus is saved for offline use.</Text>}
      {o.msg && <Text type="supporting" color="secondary">{o.msg}</Text>}
    </>
  );
}

/** Under search: no network, or a new build ready to load. */
export function OfflineNotice({ o }: { o: UIState["offline"] }) {
  if (o.update) return (
    <Card elevation="low" padding={2} className="ui-status">
      <HStack gap={2} vAlign="center">
        <StackItem size="fill"><Text>A new version is ready.</Text></StackItem>
        <Button size="sm" label="Reload" variant="primary" onClick={update} />
      </HStack>
    </Card>
  );
  if (o.online) return null;
  return (
    <Card elevation="low" padding={2} className="ui-status">
      <Text>{!o.version ? "Offline: only what this page already loaded works."
        : o.left > 0 ? `Offline: ${saved(o)}. Others open once you're back online.` : "Offline: the whole campus is saved."}</Text>
    </Card>
  );
}

/** ?dev: the cache's build (Clear offline data is in dev/DevPanel.tsx). */
export const OfflineDev = ({ o }: { o: UIState["offline"] }) => (
  <Text type="supporting" color="secondary" hasTabularNumbers>{`Offline cache: ${o.version || "none"}, ${mb(o.bytes)}`}</Text>
);
