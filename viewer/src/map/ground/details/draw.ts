// Draws the small details (kinds.ts) of scenery.bin: the kinds of the level and season shown, in two batches, as only the larger cast a shadow.
import * as THREE from "three";
import { readBin } from "../../../bin";
import { loadGlb } from "../../../campus/exterior";
import { lookDate, onClock } from "../../../life/hooks";
import type { Level } from "../../../quality";
import type { Stage } from "../../../stage";
import { potted, POTS } from "../instancing/potted";
import { ladder, tierBatch, type Copy } from "../instancing/tierBatch";
import { hash } from "../instancing/variants";
import { DETAILS, type DetailKind } from "./kinds";
import { bikeShare, isOut, kindsAt, packUrl, stepsOf, TIER_UNTIL, type Details, type Pack } from "./shown";

/** A kind that shows this far (m) is large enough for its shadow to be seen. */
const CASTS = 150;

/** Colours of the bikes' frames, near-white in the model. */
const FRAMES = ["#1d1f22", "#8c1d1d", "#1f4e79", "#d9dad6", "#2f6b4f", "#5b6066", "#c98a1b", "#7fb0b5"].map((c) => new THREE.Color(c));

/** What dressing.ts has for its own props: their one material, and the height over the land of a thing that may stand on a kerb. */
export interface Tools {
  paint: (src: THREE.Material) => THREE.Material;
  over: (x: number, z: number, y: number) => number;
}

/** The returned call draws them as the level has them, again on a level change; a new season does it by itself. */
export function drawDetails({ level, graphics, part, y: land, renderer, redraw }: Stage, { details, detailY }: Details, { paint, over }: Tools) {
  let shown: THREE.BatchedMesh[] = [], run = 0;
  const season = () => { const d = lookDate(); return `${isOut("picnic_blanket", d)},${bikeShare(d)}`; };
  let drawn = "";
  const draw = async () => {
    if (!graphics().scenery) return; // hidden with the rest
    const mine = ++run, date = lookDate(), steps = ladder(level());
    drawn = season();
    const kinds = kindsAt(level()).filter((k) => details[k] && isOut(k, date));
    const packs = new Map<string, ReturnType<typeof readBin<Pack>>>(); // for this draw only: the batches hold what they need
    const model = async (kind: DetailKind, tier: Level) => {
      const url = packUrl(DETAILS[kind].from, tier);
      const { buf, head, body } = await (packs.get(url) ?? packs.set(url, readBin<Pack>(url)).get(url)!);
      const [from, size] = head.at[kind], root = await loadGlb(url, buf.slice(body + from, body + from + size));
      root.updateMatrixWorld();
      const mesh = root.getObjectByProperty("isMesh", true) as THREE.Mesh;
      const geo = mesh.geometry.applyMatrix4(mesh.matrixWorld);
      return { geo: POTS[kind] ? potted(geo, level() === "high") : geo, mat: mesh.material as THREE.Material };
    };
    const got = (await Promise.all(kinds.map(async (kind) => {
      const { until } = DETAILS[kind];
      const tiers = await Promise.all(stepsOf(kind, steps).map((l) => model(kind, l).catch((e) => void console.warn("no model", kind, l, e))));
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
