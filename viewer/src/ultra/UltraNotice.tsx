import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

/** How to give the browser the dedicated card; none for a Mac, which switches by itself. */
const STEPS = /Windows/.test(navigator.userAgent) ? [
  "In Windows Settings, open System > Display > Graphics.",
  "Pick your browser, or add it, and set it to High performance.",
  "Close every browser window, then come back and pick Ultra.",
] : /Linux/.test(navigator.userAgent) ? [
  "Close every browser window.",
  "Right-click the browser's icon and pick Launch using Discrete Graphics Card. The name varies by desktop.",
  "Come back here and pick Ultra.",
] : [];

/** Asks before Ultra goes on. strongGpu: the browser is known to draw with a dedicated graphics card (gpu.ts); some hide which they use. */
export function UltraNotice({ isOpen, strongGpu, onClose, onUse }: { isOpen: boolean; strongGpu: boolean; onClose: () => void; onUse: () => void }) {
  return (
    <Dialog isOpen={isOpen} onOpenChange={(o) => !o && onClose()} width={420} padding={5}>
      <VStack gap={4}>
        <DialogHeader title="Ultra is experimental" onOpenChange={(o) => !o && onClose()} hasDivider={false} />
        <Text>We recommend High instead. Ultra has known display problems, such as black trees, needs several GB of memory and downloads 650 MB.</Text>
        {!strongGpu && <Text>We could not confirm that your browser is using a dedicated graphics card. Without one, Ultra is very heavy and the map may stutter.</Text>}
        {!strongGpu && STEPS.length > 0 && <VStack gap={1}>
          <Text weight="semibold">If this computer has one, switch your browser to it first</Text>
          <List listStyle="decimal" density="compact">{STEPS.map((x) => <ListItem key={x} label={<Text>{x}</Text>} />)}</List>
        </VStack>}
        <HStack gap={2} hAlign="end">
          <Button label="Use Ultra anyway" variant="ghost" onClick={onUse} />
          <Button label="Not now" variant="primary" onClick={onClose} />
        </HStack>
      </VStack>
    </Dialog>
  );
}
