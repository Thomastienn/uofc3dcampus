import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useState } from "react";
import { accent } from "../indoor/surfaces/palette";
import { arrivals } from "../outlook";
import type { Location } from "../places";

/** Names the building and floor the walker has just come to, then goes. The card at top left tells a screen reader (Where.tsx). */
export function Arrival({ at }: { at: Location | null }) {
  const [fresh] = useState(arrivals), [shown, show] = useState<Location | null>(null);
  useEffect(() => {
    show(fresh(at?.floor ?? null, performance.now()) ? at : null);
    const t = setTimeout(show, 3000, null);
    return () => clearTimeout(t);
  }, [at?.floor]);
  return shown && <Card key={shown.floor} className="explore-arrival" padding={3} elevation="med" aria-hidden>
    <HStack gap={2} vAlign="center">
      <Text className="explore-code" type="large" weight="bold" style={{ background: accent(shown.id) }}>{shown.id}</Text>
      <VStack gap={0}>
        <Text type="large" weight="bold" maxLines={1}>{shown.name}</Text>
        <Text color="secondary">Floor {shown.level}</Text>
      </VStack>
    </HStack>
  </Card>;
}
