// The weather pill while an official warning or bad air is in effect: the worst one in its official colour; a tap says each one's gist,
// until when, and links the source. Without one the pill is the plain weather (ui/LocateMe.tsx).
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { Popover } from "@astryxdesign/core/Popover";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { TriangleAlert } from "lucide-react";
import type { Item } from "./list";
import "./warnings.css";

/** weather: "−28° · Snow"; its degrees stay in front of the warning. */
export function WarningPill({ items, weather }: { items: Item[]; weather: string }) {
  const [first, ...rest] = items, degrees = weather.split(" · ")[0];
  return (
    <Popover label="Weather warnings" placement="above" alignment="end" width={304} content={
      <VStack gap={4}>
        {items.map((i, n) => (
          <VStack key={i.title} gap={1}>
            <Text weight="semibold">{i.title}</Text>
            <Text type="supporting" color="secondary" hasTabularNumbers>{i.when}</Text>
            <Text maxLines={5}>{i.gist}</Text>
            {items[n + 1]?.link.url !== i.link.url && <Text type="supporting"><Link href={i.link.url} isExternalLink>{i.link.label}</Link></Text>}
          </VStack>
        ))}
      </VStack>
    }>
      <Button className="ui-warning" data-colour={first.colour} size="lg" elevation="med" icon={<TriangleAlert size={18} />}
        label={[degrees, first.pill].filter(Boolean).join(" · ") + (rest.length ? ` +${rest.length}` : "")} />
    </Popover>
  );
}
