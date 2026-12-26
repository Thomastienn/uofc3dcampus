// The overlay's offline parts in Settings, and the ?dev readout. The notices under search are in OfflineNotice.tsx.

import { Button } from "@astryxdesign/core/Button";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Text } from "@astryxdesign/core/Text";
import { useEffect } from "react";
import { size } from "../ui/Header";
import type { UIState } from "../ui/store";
import { refresh, saveAll } from "./offline";
import { saved } from "./OfflineNotice";

const mb = (b: number) => `${b < 10e6 ? (b / 1e6).toFixed(1) : Math.round(b / 1e6)} MB`;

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

/** ?dev: the cache's build (Clear offline data is in dev/DevPanel.tsx). */
export const OfflineDev = ({ o }: { o: UIState["offline"] }) => (
  <Text type="supporting" color="secondary" hasTabularNumbers>{`Offline cache: ${o.version || "none"}, ${mb(o.bytes)}`}</Text>
);
