// The findings a card shows, as React reads them. Apart from load.ts, which the map's chunk imports too and which must not pull React in.
import { useEffect, useState } from "react";
import type { Spot } from "../ui/store.ts";
import type { Found } from "./found.ts";
import { loadFound } from "./load.ts";

/** undefined: loading; null: nothing found; "failed": it is there and did not load. */
export function useFound(file: string | null): Found | null | undefined | "failed" {
  const [got, set] = useState<{ file: string; found: Found | null | "failed" }>();
  useEffect(() => {
    let live = true;
    if (file) loadFound(file).then((found) => live && set({ file, found }), () => live && set({ file, found: "failed" }));
    return () => void (live = false);
  }, [file]);
  return file ? (got?.file === file ? got.found : undefined) : null;
}
/** Where the findings of a room, a residence or a spot are; undefined for a place that has none of its own. */
export const foundAt = (p: Spot) => ("kind" in p ? (p.spotId ? { file: p.kind === "residence" ? p.spotId : "spots", key: p.spotId } : undefined) : { file: `rooms/${p.b}`, key: `${p.b} ${p.room.toUpperCase()}` });
/** The file, where it is in. */
export const inHand = (f: ReturnType<typeof useFound>) => (f === "failed" ? null : f);
