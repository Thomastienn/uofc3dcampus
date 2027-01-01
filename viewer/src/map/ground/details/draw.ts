// Draws the small details (kinds.ts) of scenery.bin: the kinds of the level and season shown, in two batches, as only the larger cast a shadow.
import * as THREE from "three";
import { lookDate, onClock } from "../../../life/hooks";
import type { Level } from "../../../quality";
import type { Stage } from "../../../stage";
import { ladder, tierBatch, type Copy } from "../instancing/tierBatch";
import { hash } from "../instancing/variants";
import { DETAILS, type DetailKind } from "./kinds";
import { bikeShare, isOut, kindsAt, type Details } from "./shown";

/** m from the camera out to which a detail draws at a tier: they are smaller than the props. */
const TIER_UNTIL: Record<Level, number> = { high: 45, medium: 120, low: Infinity, verylow: Infinity };
/** A kind that shows this far (m) is large enough for its shadow to be seen. */
const CASTS = 150;

/** Colours of the bikes' frames, near-white in the model. */
const FRAMES = ["#1d1f22", "#8c1d1d", "#1f4e79", "#d9dad6", "#2f6b4f", "#5b6066", "#c98a1b", "#7fb0b5"].map((c) => new THREE.Color(c));

/** What dressing.ts has for its own props: a model at a tier, whether there is one, their one material, and the height over the land of a thing that may stand on a kerb. */
export interface Tools {
  has: (url: string) => boolean;
  model: (url: string, l: Level, ownMat: boolean) => Promise<{ geo: THREE.BufferGeometry; mat: THREE.Material }>;
  paint: (src: THREE.Material) => THREE.Material;
  over: (x: number, z: number, y: number) => number;
}

/** The returned call draws them as the level has them, again on a level change; a new season does it by itself. */
export function drawDetails({ level, graphics, part, y: land, renderer, redraw }: Stage, { details, detailY }: Details, { has, model, paint, over }: Tools) {
  let shown: THREE.BatchedMesh[] = [], run = 0;
  const season = () => { const d = lookDate(); return `${isOut("picnic_blanket", d)},${bikeShare(d)}`; };
  let drawn = "";
  const draw = async () => {
    if (!graphics().scenery) return; // hidden with the rest
    const mine = ++run, date = lookDate(), steps = ladder(level());
    drawn = season();
    const url = (k: DetailKind) => `/models/_details/${k}.glb`;
    const kinds = kindsAt(level()).filter((k) => details[k] && isOut(k, date) && has(url(k)));
    const got = (await Promise.all(kinds.map(async (kind) => {
      const { until } = DETAILS[kind], mine = steps.filter((_, i) => !i || TIER_UNTIL[steps[i - 1]] < until); // no model it is never near or far enough for
      const tiers = await Promise.all(mine.map((l) => model(url(kind), l, false).catch((e) => void console.warn("no model", url(kind), e))));
      return { kind, until, tiers: tiers.filter((t) => t !== undefined), whole: tiers.every(Boolean) };
    }))).filter((g) => g.whole);
    if (mine === run) {
      for (const b of shown) b.removeFromParent(), b.dispose();
      shown = [true, false].flatMap((casts) => {
        const mine = got.filter((g) => g.until >= CASTS === casts);
        const copies = mine.flatMap(({ kind, until }, k) => Array.from({ length: detailY[kind].length }, (_, i): Copy => {
          const [x, z, turn] = details[kind].slice(3 * i, 3 * i + 3);
          return { kind: k, x, y: land(x, z) + over(x, z, detailY[kind][i]), z, turn, size: 1, until, ...(kind.startsWith("bike_") && { color: FRAMES[Math.floor(hash(x, z, 4) * FRAMES.length)] }) };
        })).filter((c) => !mine[c.kind].kind.startsWith("bike_") || hash(c.x, c.z, 3) < bikeShare(date));
        if (!copies.length) return [];
        const b = tierBatch(mine.map((g) => g.tiers.map((t) => t.geo)), paint(mine[0].tiers[0].mat), copies, steps, TIER_UNTIL);
        b.castShadow = casts;
        part("furniture").add(b);
        return [b];
      });
      renderer.shadowMap.needsUpdate = true;
      redraw();
    }
    for (const g of got) for (const t of g.tiers) t.geo.dispose(); // the batches hold their own copies
  };
  onClock(() => void (drawn && season() !== drawn && draw().catch((e) => console.warn("no details", e))));
  return () => draw().catch((e) => console.warn("no details", e)); // the rest of the map does without
}
