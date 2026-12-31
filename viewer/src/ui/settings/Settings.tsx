import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack } from "@astryxdesign/core/HStack";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Square, Wrench } from "lucide-react";
import { memo, useState } from "react";
import { OfflineDev } from "../../offline/OfflineUI";
import { size } from "../Header";
import type { UIState } from "../store";
import { Details } from "./controls/rows";
import { AboutTab } from "./tabs/AboutTab";
import { GraphicsTab } from "./tabs/GraphicsTab";
import { MapTab } from "./tabs/MapTab";

type TabName = "map" | "graphics" | "about" | "dev";
const TABS: [TabName, string][] = [["map", "Map"], ["graphics", "Graphics"], ["about", "About"], ["dev", "Dev"]];

/** Closed, it keeps its last drawing: the dialog draws its content even then, on every store write (each frame of a route preview). */
export const SettingsScreen = memo(Screen, (was, is) => !was.isOpen && !is.isOpen && was.narrow === is.narrow);

function Screen({ s, isOpen, onClose, narrow }: { s: UIState; isOpen: boolean; onClose: () => void; narrow: boolean }) {
  const [tab, setTab] = useState<TabName>("map");
  const body = (
    <>
      <DialogHeader title="Settings" onOpenChange={(o) => !o && onClose()} hasDivider={false} />
      <TabList value={tab} onChange={(v) => setTab(v as TabName)} layout="fill" size={size} hasDivider role="tablist">
        {TABS.filter(([t]) => t !== "dev" || s.dev).map(([t, label]) => <Tab key={t} value={t} label={label} panelId={`settings-${t}`} />)}
      </TabList>
      <VStack key={tab} className="ui-tab" gap={1} isScrollable minHeight={0} height={narrow ? "100%" : "min(61dvh, 34rem)"}
        id={`settings-${tab}`} role="tabpanel" aria-label={TABS.find(([t]) => t === tab)![1]}>
        {tab === "map" ? <MapTab s={s} onClose={onClose} /> : tab === "graphics" ? <GraphicsTab s={s} onClose={onClose} /> : tab === "about" ? <AboutTab s={s} /> : <DevTab s={s} />}
      </VStack>
    </>
  );
  return narrow ? (
    <BottomSheet isOpen={isOpen} onOpenChange={(o) => !o && onClose()} label="Settings" height="tall" padding={0}>
      <VStack padding={4} gap={4} height="100%">{body}</VStack>
    </BottomSheet>
  ) : (
    <Dialog isOpen={isOpen} onOpenChange={(o) => !o && onClose()} width="30rem" maxHeight="90dvh" padding={0}>
      <VStack padding={5} gap={4} minHeight={0}>{body}</VStack>
    </Dialog>
  );
}

const DevTab = ({ s }: { s: UIState }) => (
  <Details title="Developer" icon={Wrench} open>
    <Text type="supporting" color="secondary">Tools (graph, clock, fly-to) are in the Dev tools card over the map.</Text>
    {s.navKey.map((k) => (
      <HStack key={k.label} gap={2} vAlign="center">
        <Square size={14} fill={k.color} color={k.color} aria-hidden />
        <Text>{k.label}</Text>
      </HStack>
    ))}
    {s.navCount && <Text type="supporting" color="secondary" hasTabularNumbers>{s.navCount}</Text>}
    {s.gfx && <Text type="supporting" color="secondary" hasTabularNumbers>{`Graphics: ${s.gfx}`}</Text>}
    {s.gpu && <Text type="supporting" color="secondary">{`GPU: ${s.gpu}`}</Text>}
    <OfflineDev o={s.offline} />
  </Details>
);
