// Graphics quality: the saved setting (Low, Medium, High, Auto) and ?quality= in the URL, which wins and is not saved.
// Auto starts at the device's level and steps down while frames run slow, measured only once loading is done.

export type Quality = "auto" | Level;
export type Level = "high" | "medium" | "low";

/** Pixel ratio cap, MSAA (fixed when the WebGL context is made, so a change shows after a reload), sun shadow map size and the
 *  share of map trees and parked cars drawn (scenery no one navigates by; map/ground/dressing.ts thins them). */
export const LEVELS: Record<Level, { dpr: number; msaa: boolean; shadow: number; trees: number; cars: number }> = {
  high: { dpr: 2, msaa: true, shadow: 2048, trees: 1, cars: 1 },
  // phones are fill-bound: dpr 1.5 without MSAA rendered faster than with it
  medium: { dpr: 1.5, msaa: false, shadow: 1024, trees: 0.6, cars: 0.5 },
  low: { dpr: 1, msaa: false, shadow: 1024, trees: 0.35, cars: 0.25 },
};

export const QUALITY_KEY = "quality";
const isQuality = (q: string | null): q is Quality => q === "auto" || q === "high" || q === "medium" || q === "low";

/** ?quality= in the URL, else the saved setting, else auto. */
export const readQuality = (search: string, saved: string | null): Quality => {
  const q = new URLSearchParams(search).get("quality");
  return isQuality(q) ? q : isQuality(saved) ? saved : "auto";
};

/** Where a setting starts: auto gives phones medium and the rest high. */
export const startLevel = (q: Quality, phone: boolean): Level => (q === "auto" ? (phone ? "medium" : "high") : q);
export const lower = (l: Level): Level => (l === "high" ? "medium" : "low");

/** The .glb to load at level l: `<name>_md.glb` (medium) or `<name>_lo.glb` (low) when `tiers` lists it, else the high one, url. */
export function tierUrl(url: string, l: Level, tiers: ReadonlySet<string>) {
  const t = url.replace(/\.glb$/, l === "medium" ? "_md.glb" : "_lo.glb");
  return l !== "high" && tiers.has(t) ? t : url;
}

/** Median frame time over this many frames rendered back to back (the camera moving). */
const FRAMES = 60;
/** ms: a median above this (under 40 fps) steps auto down a level. */
export const SLOW = 25;

/** Collects frame times; every FRAMES of them it returns their median and starts again, else null. */
export function frameSampler() {
  let ms: number[] = [];
  return (dt: number) => {
    ms.push(dt);
    if (ms.length < FRAMES) return null;
    const median = ms.sort((a, b) => a - b)[FRAMES >> 1];
    ms = [];
    return median;
  };
}
