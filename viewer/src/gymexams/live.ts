// The gyms' exam bookings as the app holds them: read from /api/gym-exams when the card of a room finals are written in opens,
// and kept 15 minutes, as the Worker keeps them. Without an answer the card shows the seating note alone.
import { useEffect, useSyncExternalStore } from "react";
import type { GymExams } from "./read.ts";

const REFRESH = 15 * 60e3;
let data: GymExams | null = null, readAt = 0;
const subs = new Set<() => void>();
const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f));

async function read() {
  readAt = Date.now();
  data = (await fetch("/api/gym-exams").then((r) => (r.ok ? (r.json() as Promise<GymExams>) : null)).catch(() => null)) ?? data;
  for (const f of [...subs]) f();
}

/** The bookings, read while a card shows them (`on`). null until they are in, or when they cannot be had. */
export function useGymExams(on: boolean): GymExams | null {
  useEffect(() => { if (on && Date.now() - readAt >= REFRESH) void read(); }, [on]);
  return useSyncExternalStore(subscribe, () => data);
}
