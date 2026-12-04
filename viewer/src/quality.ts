// Graphics quality: the saved setting (Very low, Low, Medium, High, Auto) and ?quality= in the URL, which wins and is not saved.
// High, Medium and Low have the same features at falling quality; Low holds still (no frames but on a change). Very low is the map
// alone: no textures, trees, cars or sky effects. Auto starts at the device's level (or the one it settled on last time) and steps
// down while frames run slow, up while they run fast, timed only while the camera moves once loading is done.
import type { ModelKind } from "./ui/models.ts";

export type Quality = "auto" | Level;
export type Level = "high" | "medium" | "low" | "verylow";
/** Lowest first. */
const ORDER: Level[] = ["verylow", "low", "medium", "high"];

/** Pixel ratio cap, MSAA (fixed when the WebGL context is made, so a change shows after a reload), sun shadow map size, the
 *  share of map trees and parked cars drawn (scenery no one navigates by; map/ground/dressing.ts thins them), whether the scene
 *  moves (wind, water, traffic: else it holds still and renders only on a change) and whether it has scenery (time of day,
 *  night, seasons, clouds; life/). */
export const LEVELS: Record<Level, { dpr: number; msaa: boolean; shadow: number; trees: number; cars: number; moves: boolean; scenery: boolean }> = {
  high: { dpr: 2, msaa: true, shadow: 2048, trees: 1, cars: 1, moves: true, scenery: true },
  // phones are fill-bound: dpr 1.5 without MSAA rendered faster than with it
  medium: { dpr: 1.5, msaa: false, shadow: 1024, trees: 0.6, cars: 0.5, moves: true, scenery: true },
  low: { dpr: 1, msaa: false, shadow: 1024, trees: 0.35, cars: 0.25, moves: false, scenery: true },
  verylow: { dpr: 1, msaa: false, shadow: 1024, trees: 0, cars: 0, moves: false, scenery: false },
};
/** Model kinds Very low hides whatever their Settings switch says (the switches come back as set on leaving it): the ones no one navigates by. */
export const BARE: ModelKind[] = ["trees", "cars", "traffic", "trains", "birds", "animals", "furniture", "signals", "indoor"];

export const QUALITY_KEY = "quality";
const isQuality = (q: string | null): q is Quality => q === "auto" || ORDER.includes(q as Level);

/** ?quality= in the URL, else the saved setting, else auto. */
export const readQuality = (search: string, saved: string | null): Quality => {
  const q = new URLSearchParams(search).get("quality");
  return isQuality(q) ? q : isQuality(saved) ? saved : "auto";
};

/** Where a setting starts: auto where it settled last time (learned), else medium on phones and high on the rest. */
export const startLevel = (q: Quality, phone: boolean, learned?: Level): Level => (q === "auto" ? (learned ?? (phone ? "medium" : "high")) : q);
export const lower = (l: Level): Level => ORDER[Math.max(0, ORDER.indexOf(l) - 1)];
export const higher = (l: Level): Level => ORDER[Math.min(ORDER.length - 1, ORDER.indexOf(l) + 1)];

/** Where auto settled on this device, and the highest level it may try (one below any it left for running slow). */
export const AUTO_KEY = "quality.auto";
export function readAuto(saved: string | null): { level?: Level; cap: Level } {
  const [l, c] = (saved ?? "").split(",") as Level[];
  return { level: ORDER.includes(l) ? l : undefined, cap: ORDER.includes(c) ? c : "high" };
}

/** The .glb to load at level l: `<name>_md.glb` (medium) or `<name>_lo.glb` (low, very low) when `tiers` lists it, else the high one, url. */
export function tierUrl(url: string, l: Level, tiers: ReadonlySet<string>) {
  const t = url.replace(/\.glb$/, l === "medium" ? "_md.glb" : "_lo.glb");
  return l !== "high" && tiers.has(t) ? t : url;
}

/** ms between frames that only the scene's own motion asks for (wind, water, traffic): a 144 Hz screen draws those at 72 fps and
 *  a 120 Hz one at 60, halving the idle CPU and GPU load; camera moves still draw every frame. Under a 60 Hz frame (16.7 ms), so a
 *  60 Hz screen skips none. */
export const AMBIENT_MS = 13.5;

/** Median frame time over this many frames rendered back to back (the camera moving). */
const FRAMES = 60;
/** ms: a median above this (under 40 fps) counts toward stepping auto down a level; under FAST (about 55 fps and up) toward up. */
export const SLOW = 25, FAST = 18;
/** Medians in a row (60 camera-moving frames each) that step auto down, or up: up waits longer, as each step loads models. */
const DOWN = 2, UP = 5;

/** Auto's steps for medians of frames at level l: the level to switch to, or null to stay. It never goes back up to a level
 *  it left for running slow: cap() is the highest it may try, to keep for next time. */
export function autoPilot(cap: Level) {
  let slow = 0, fast = 0;
  return {
    cap: () => cap,
    next(median: number, l: Level): Level | null {
      slow = median > SLOW ? slow + 1 : 0;
      fast = median < FAST ? fast + 1 : 0;
      if (slow >= DOWN && l !== "verylow") return (slow = fast = 0), (cap = lower(l));
      if (fast >= UP && ORDER.indexOf(l) < ORDER.indexOf(cap)) return (slow = fast = 0), higher(l);
      return null;
    },
  };
}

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
