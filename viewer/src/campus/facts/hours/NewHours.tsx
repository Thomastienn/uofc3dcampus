// The small "New hours" tag beside a card's open line; tapped, it says which days changed, now and before. Nothing when none did.
import { Grid } from "@astryxdesign/core/Grid";
import { Popover } from "@astryxdesign/core/Popover";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import type { Change } from "./changed";

/** door: the one door the change is for, when the building's hours are listed by door. */
export function NewHours({ changes }: { changes: (Change & { door?: string | null })[] }) {
  if (!changes.length) return null;
  return (
    <Popover label="New hours" alignment="end" content={
      <VStack gap={4}>
        {changes.map((c, i) => (
          <VStack key={i} gap={4}>
            <VStack gap={0}>
              <Text weight="semibold">{c.door ? `${c.door}: regular hours changed` : "Regular hours changed"}</Text>
              <Text type="supporting">{`Noticed ${c.seen}`}</Text>
            </VStack>
            {c.runs.map((r) => (
              <VStack key={r.days} gap={1}>
                <Text>{r.days}</Text>
                <Grid columns={2} rowGap={1} columnGap={2}>
                  <Text color="secondary">Now</Text>
                  <Text weight="semibold" hasTabularNumbers>{r.is}</Text>
                  <Text color="secondary">Before</Text>
                  <Text color="secondary" hasTabularNumbers>{r.was}</Text>
                </Grid>
              </VStack>
            ))}
          </VStack>
        ))}
      </VStack>
    }>
      <Token size="sm" label="New hours" className="ui-tap" />
    </Popover>
  );
}
