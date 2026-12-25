// Whether the app knows where the user is well enough to start a route there unasked.
import type { Position } from "../../map/location/gps.ts";

/** ms: an older fix is where a phone was before it slept in a pocket, some 150 m of walking ago. */
const OLD = 2 * 60_000;
/** m: a fix less sure than this may be buildings away. */
export const VAGUE = 100;

export const fresh = (p: Pick<Position, "timestamp" | "accuracy"> | null, now = Date.now()) => !!p && now - p.timestamp < OLD && p.accuracy <= VAGUE;
