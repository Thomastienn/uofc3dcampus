// Tells a meeting's room where this phone is while its user shares: as they walk, and now and then while they stand, so the others can tell
// someone who waits from a phone that was locked, which says nothing.
import { located, OFF_CAMPUS, onLocated } from "../../map/location/gps.ts";
import { actions, ui } from "../../ui/store.ts";
import { VAGUE } from "../start/fresh.ts";
import type { At } from "./room/talk.ts";

/** ms between two positions at least, and at most; m that count as a move. */
const SOON = 3000, STILL = 20_000, STEP = 3;

/** Where the phone is: null when not on campus (that is all the room is told then), undefined while it is not sure. */
export function whereNow(): At | null | undefined {
  const p = located(), { gps } = ui.get();
  if (!p || p.accuracy > VAGUE) return undefined;
  if (gps.fixed && gps.msg === OFF_CAMPUS) return null;
  const h = actions.here();
  return h && "kind" in h ? { x: h.x, z: h.z, floor: h.floorId ?? null, still: false } : undefined;
}

export function due(last: { pos: At | null; when: number } | null, pos: At | null, now: number): boolean {
  if (!last || now - last.when >= STILL) return true;
  if (now - last.when < SOON) return false;
  return !pos || !last.pos ? pos !== last.pos : pos.floor !== last.pos.floor || Math.hypot(pos.x - last.pos.x, pos.z - last.pos.z) >= STEP;
}

/** Until the returned stop. still: a place picked by hand, told as it is. */
export function beacon(still: At | null, tell: (pos: At | null) => void) {
  let last: Parameters<typeof due>[0] = null;
  const say = () => {
    const pos = still ?? whereNow(), now = Date.now();
    if (pos === undefined || !due(last, pos, now)) return;
    last = { pos, when: now };
    tell(pos);
  };
  const off = onLocated(say), timer = setInterval(() => document.hidden || say(), SOON);
  return () => (off(), clearInterval(timer));
}
