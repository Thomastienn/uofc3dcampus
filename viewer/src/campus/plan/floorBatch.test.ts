import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import "../../dev/nodeImports.ts";

const { mats } = await import("../../mesh.ts");
const { batchWarmer, floorBatches } = await import("./floorBatch.ts");

/** A building's group with one floor of one part, batched. */
const building = () => {
  const group = new THREE.Group(), floor = new THREE.Group();
  const part = new THREE.Mesh(new THREE.PlaneGeometry(), mats.fill);
  floor.add(part);
  group.add(floor, ...floorBatches([part]));
  return { group, part, batch: group.children[1] as THREE.BatchedMesh };
};

test("a building unloaded while its batch waits to be uploaded is passed over, and the renderer keeps its own target", () => {
  let target: unknown = null;
  const drawn: THREE.Object3D[] = [];
  const renderer = {
    getRenderTarget: () => target,
    setRenderTarget: (t: unknown) => (target = t),
    render: (o: THREE.Object3D) => (o.updateMatrixWorld(), drawn.push(o)), // as three does first
  } as unknown as THREE.WebGLRenderer;
  const warm = batchWarmer(renderer, new THREE.Camera());
  const gone = building(), kept = building();
  warm.add(gone.group), warm.add(kept.group);
  // load.ts unload()
  gone.batch.dispose(), gone.batch.removeFromParent(), gone.part.removeFromParent();
  warm.frame();
  assert.equal(target, null);
  assert.deepEqual(drawn, [kept.batch]);
});
