// The soft shade a chair, a table or a machine leaves on the floor under it, where the ceiling's lamps do not reach: a flat dark patch per thing,
// drawn with its other instances. Without it furniture seems to float; the AO of a frame is too coarse and grainy for legs and seats.
import * as THREE from "three";

/** m past the thing's own footprint, where the shade has faded out; less behind it (local -z), where a wall may stand with another room past it. */
const REACH = 0.22, BEHIND = 0.06;
const HEIGHT = 0.02; // m over the floor, whose rooms are drawn at 0.015 (explore/indoor/surfaces/slabs.ts)

/** Only drawn while one walks inside (propMeshes.ts). */
export const shadeMat = new THREE.MeshBasicMaterial({ color: 0x0a0908, transparent: true, depthWrite: false });
shadeMat.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float dark;\nvarying float vDark;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvDark = dark;");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vDark;")
    .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.a = 0.4 * vDark * vDark * (3.0 - 2.0 * vDark);");
};

/** The patch under a thing made of `parts`, in its own frame; none for what hangs, lies flat or is long. */
export function shadeUnder(parts: THREE.BufferGeometry[], reach = REACH): THREE.BufferGeometry | undefined {
  const box = new THREE.Box3();
  for (const g of parts) g.boundingBox ?? g.computeBoundingBox(), box.union(g.boundingBox!);
  const { min, max } = box;
  if (box.isEmpty() || Math.abs(min.y) > 0.1 || max.y < 0.3 || max.x - min.x > 4 || max.z - min.z > 4) return;
  // dark over the inner footprint, to nothing `reach` outside it
  const inset = (a: number, b: number) => Math.min(0.12, (b - a) / 3);
  const cut = (a: number, b: number, before = reach) => [a - before, a + inset(a, b), b - inset(a, b), b + reach], xs = cut(min.x, max.x), zs = cut(min.z, max.z, BEHIND);
  const pos: number[] = [], dark: number[] = [], index: number[] = [];
  zs.forEach((z, j) => xs.forEach((x, i) => (pos.push(x, HEIGHT, z), dark.push(+(i % 3 > 0 && j % 3 > 0)))));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const a = 4 * j + i, b = a + 1, c = a + 4, d = a + 5;
    // each corner's square is split along the line from the dark corner, so its fall-off is round and not a crease
    index.push(...((i === 0) === (j === 0) ? [a, c, d, a, d, b] : [a, c, b, b, c, d]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("dark", new THREE.Float32BufferAttribute(dark, 1));
  g.setIndex(index);
  return g;
}
