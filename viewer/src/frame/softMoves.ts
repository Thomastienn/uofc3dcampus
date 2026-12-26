// Fewer pixels while the camera moves on a GPU too slow for them (post.ts draws them): decided from measured frame times, kept only
// where it pays, and never at rest.

/** Moving frames in a row that a decision takes: their median, so one hitch counts for nothing. */
const FRAMES = 12;
/** ms: moving frames slower than this at full resolution (under 45 fps) are worth a try with fewer pixels. */
export const SLOW = 22;
/** The try holds where frames then take under this share of the time; else the pixels are not what is slow. */
const GAIN = 0.85;
/** ms without a move that count as the camera at rest: longer than the gaps between two events of one drag. */
export const REST = 150;
/** ms a decision holds before full resolution is measured again, at the start of a move, or fewer pixels are tried again. */
export const HOLD = 60_000;

export function softMoves() {
  let soft = false, full = 0, until = 0, last = -Infinity, ms: number[] = [];
  return {
    /** The camera moved before the frame at now. dt: ms since the frame before it, null where that does not time a frame; busy: the
     *  GPU still drew that one, else the page was what took the time, and no pixels saved would help. */
    moved(now: number, dt: number | null, busy: boolean) {
      if (now - last > REST) {
        ms = [];
        if (now >= until) soft = false;
      }
      last = now;
      if (dt === null || ms.push(soft || busy ? dt : 0) < FRAMES) return;
      const median = ms.sort((a, b) => a - b)[FRAMES >> 1];
      ms = [];
      if (soft ? median > full * GAIN : median > SLOW && now >= until) (soft = !soft), (full = median), (until = now + HOLD);
    },
    /** Draw the frame at now with fewer pixels. */
    at: (now: number) => soft && now - last <= REST,
  };
}
