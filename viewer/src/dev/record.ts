// ?dev floor-tracking recorder: GPS fixes, motion samples (thinned to 20 Hz), compass headings (5 Hz), steps, reckoned
// spots, "I'm here" marks (the ground truth) and tracker events kept in memory, saved as JSON to tune the
// floorTrack.ts / motion.ts / reckon.ts thresholds against real walks on campus.

export interface Entry {
  type: string;
  /** performance.now() ms, one clock for every entry (devicemotion timeStamp uses it too). */
  t: number;
  [k: string]: unknown;
}

/** Entry types kept at most this often, ms. motion 20 Hz: enough for steps (~2 Hz) and lift pushes, a third of the 60 Hz sensor rate. */
const THIN_MS: Record<string, number> = { motion: 50, compass: 200 };

export function recorder() {
  let log: Entry[] | null = null;
  let kept: Record<string, number> = {};
  return {
    get count() {
      return log?.length ?? null;
    },
    start() {
      (log = []), (kept = {});
    },
    /** Stop and hand back what was recorded. */
    stop() {
      const l = log ?? [];
      log = null;
      return l;
    },
    add(type: string, t: number, data: object) {
      if (!log || t - (kept[type] ?? -Infinity) < (THIN_MS[type] ?? 0) - 5) return; // - 5: every 3rd 60 Hz sample, despite jitter
      if (type in THIN_MS) kept[type] = t;
      log.push({ ...data, type, t });
    },
  };
}

/** Save entries as a JSON download. */
export function download(entries: Entry[]) {
  const blob = new Blob([JSON.stringify({ format: "campusfinder-floortrack/2", userAgent: navigator.userAgent, entries })], { type: "application/json" });
  const a = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(blob),
    download: `floortrack-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
  });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000); // Safari reads the blob after click() returns
}
