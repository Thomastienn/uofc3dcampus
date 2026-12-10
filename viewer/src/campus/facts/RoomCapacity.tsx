// A room's seats from data/capacity.json (bake.ts, from the Astra room list in local/astra): nothing when the room has none.
import { Text } from "@astryxdesign/core/Text";
import { useEffect, useState } from "react";
import { addCredits, type RoomRef } from "../../ui/store";
import type { Credit } from "../../map/places/amenities";

interface Capacity { credits: Credit[]; rooms: Record<string, number> }

let loading: Promise<Capacity | null> | undefined;
const load = () =>
  (loading ??= fetch("/capacity.json").then((r) => r.json() as Promise<Capacity>)
    .then((c) => (addCredits(c.credits), c)).catch(() => null));

export function RoomCapacity({ room }: { room: RoomRef }) {
  const [c, setC] = useState<Capacity | null>(null);
  useEffect(() => void load().then(setC), []);
  const seats = c?.rooms[`${room.b} ${room.room.toUpperCase()}`];
  return seats ? <Text color="secondary">Capacity {seats}</Text> : null;
}
