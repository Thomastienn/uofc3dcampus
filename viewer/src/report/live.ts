// The report being written, if any: opened from a card's three dots (ui/Header.tsx), search's More menu and Settings; ReportDialog.tsx shows it.
import type { Report } from "./receive.ts";

/** A card's title and its link's query, "" for none; neither ever holds the user's location (camera/link.ts). */
export type Subject = Pick<Report, "about" | "link">;
let state: Subject | null = null;
const subs = new Set<() => void>();
const set = (s: Subject | null) => {
  state = s;
  for (const f of [...subs]) f();
};

export const report = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  open: (about = "", link = "") => set({ about, link }),
  close: () => set(null),
};

/** Whether it arrived. keepalive: it still goes out if the page is closed right after the tap. */
export const send = (r: Report): Promise<boolean> =>
  fetch("/api/report", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(r), signal: AbortSignal.timeout(15e3) })
    .then((a) => a.ok, () => false);
