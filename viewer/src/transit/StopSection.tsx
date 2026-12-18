// A bus stop's next departures on its card, each live (with how late it runs) or from the timetable, and Calgary Transit's alerts
// for the stop and its routes, folded.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useSyncExternalStore } from "react";
import { transit } from "./live";
import { clock, departures, lateness, stopAlerts, type BusStop } from "./stop";

const NEXT = 5;
const off = () => () => {};
/** The live answer, read while the card is up (`on`: it is a stop's); undefined while asked for, null for none (live.ts current). */
export const useTransit = (on: boolean) => useSyncExternalStore(on ? transit.subscribe : off, transit.get);

/** "STOP_MOVED" as "Stop moved". */
const effect = (e: string | null) => (e ? e[0] + e.slice(1).toLowerCase().replaceAll("_", " ") : "Service alert");

export function StopSection({ stop }: { stop: BusStop }) {
  const d = useTransit(true), now = Date.now() / 1000, next = d ? departures(d, stop, now).slice(0, NEXT) : [];
  return (
    <VStack gap={2}>
      <VStack gap={0}>
        <Text weight="semibold">Next departures</Text>
        {!next.length && <Text type="supporting">{d ? "No buses listed for the next hour" : d === null ? "No live times right now" : "Reading Calgary Transit’s times…"}</Text>}
      </VStack>
      {next.map((x) => (
        <HStack key={x.trip} gap={2} vAlign="start">
          <StackItem size="fill">
            <VStack gap={0}>
              <Text hasTabularNumbers>{`${x.route} ${x.to}`}</Text>
              <Text type="supporting">{x.late === null ? "Scheduled" : `Live · ${lateness(x.late)}`}</Text>
            </VStack>
          </StackItem>
          <VStack gap={0} hAlign="end">
            <Text weight="semibold" hasTabularNumbers>{x.at - now < 60 ? "Now" : `${Math.floor((x.at - now) / 60)} min`}</Text>
            <Text type="supporting" hasTabularNumbers>{clock(x.at)}</Text>
          </VStack>
        </HStack>
      ))}
      {d && stopAlerts(d, stop).map((a) => (
        <Collapsible key={a.id} defaultIsOpen={false} trigger={<Text type="supporting">{`${effect(a.effect)}: ${a.here ? "this stop" : `route ${a.on.join(", ")}`}`}</Text>}>
          <VStack gap={1} paddingBlock={1}>{a.text.split("\n").map((line, i) => <Text key={i} type="supporting">{line}</Text>)}</VStack>
        </Collapsible>
      ))}
    </VStack>
  );
}
