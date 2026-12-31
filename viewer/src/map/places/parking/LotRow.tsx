// A car park in a list: its name and what it costs or whose permit it takes, and under them how full it likely gets as a striped bar, how far it is and what else the price says.
import { HStack } from "@astryxdesign/core/HStack";
import { ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { lower } from "../../../campus/facts/roomFacts";
import { Guess } from "../../../ui/card/Guess";
import { Full } from "./LotSeen";
import { likelyFull, permitLines, priceLines, type DayKind, type Lot, type LotKind } from "./parking";

/** Said once over the rows, for all their bars. */
export const FullNote = () => <Text type="supporting" color="secondary">Bars: <Guess what="How full is a guess" why="It goes by the cars on past aerial photos of days like today. Nobody counts them live.">how full at midday</Guess></Text>;

/** lot: what is known of it, if anything. kinds: the ways to park it is listed for, the first one's price shown; none where the university's pages do not list the
 *  lot: its map's word for it then ("Reserved"). isNow: the driver may use that one now, a permit's price shown too. day: the kind of day it is. away: "230 m", "2 min walk". */
export function LotRow({ name, lot, kinds, isNow, day, away, onPick, ...rest }: { name: string; lot?: Lot; kinds: LotKind[]; isNow: boolean; day: DayKind | null; away?: string; onPick: () => void; "data-peek"?: "open" }) {
  const full = lot && likelyFull(lot, day), [first, ...others] = kinds, isPermit = first?.public === "no", permits = isPermit && others.map((k) => lower(k.label.replace(/ permit$/, ""))).join(", ");
  const { price, note } = !first ? {} : isPermit && isNow ? permitLines(kinds) : priceLines(first), under = isPermit ? note ?? (permits && `or ${permits}`) : [note, others.some((k) => k.public === "no") && "or permit"].filter(Boolean).join(", ");
  return <ListItem {...rest} label={name} align="start" onClick={onPick}
    description={<HStack gap={2} vAlign="center">
      {full && <><span className="lot-full" aria-hidden><Full isLabelHidden guess label="How full at midday" share={full.share} tone={full.tone} /></span><VisuallyHidden>{`${full.say}, `}</VisuallyHidden></>}
      {away && <Text type="supporting" color="secondary" hasTabularNumbers>{away}</Text>}
    </HStack>}
    endContent={!price ? <Text type="supporting" color="secondary" textWrap="nowrap">{lot?.attrs?.DETAILS || "No price listed"}</Text> : <VStack gap={0} hAlign="end">
      <Text weight={isNow ? "semibold" : undefined} color={isNow ? undefined : "secondary"} hasTabularNumbers textWrap="nowrap">{price}</Text>
      {under && <Text type="supporting" color="secondary" hasTabularNumbers textWrap="nowrap">{under}</Text>}
    </VStack>} />;
}
