// ?dev floor-tracking recorder: GPS fixes, motion samples (thinned to 20 Hz) and tracker events kept in memory,
// saved as JSON to tune the floorTrack.ts / motion.ts thresholds against real walks on campus.

export interface Entry {
  type: string;
  /** performance.now() ms, one clock for every entry (devicemotion timeStamp uses it too). */
  t: number;
  [k: string]: unknown;
}

const MOTION_MS = 50; // 20 Hz: enough for steps (~2 Hz) and lift pushes, a third of the 60 Hz sensor rate

export function recorder() {
  let log: Entry[] | null = null;
  let lastMotion = -Infinity;
  return {
    get count() {
      return log?.length ?? null;
    },
    start() {
      (log = []), (lastMotion = -Infinity);
    },
    /** Stop and hand back what was recorded. */
    stop() {
      const l = log ?? [];
      log = null;
      return l;
    },
    add(type: string, t: number, data: object) {
      if (!log || (type === "motion" && t - lastMotion < MOTION_MS - 5)) return; // - 5: every 3rd 60 Hz sample, despite jitter
      if (type === "motion") lastMotion = t;
      log.push({ ...data, type, t });
    },
  };
}

/** Save entries as a JSON download. */
export function download(entries: Entry[]) {
  const blob = new Blob([JSON.stringify({ format: "campusfinder-floortrack/1", userAgent: navigator.userAgent, entries })], { type: "application/json" });
  const a = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(blob),
    download: `floortrack-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
  });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000); // Safari reads the blob after click() returns
}
