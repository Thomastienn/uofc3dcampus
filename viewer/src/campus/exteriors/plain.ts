// The plain city: every exterior model's low tier as one white shape and the concrete under its walls, all in one file (bake/plain.ts
// writes data/bin/plain.bin). Very low draws it in place of 131 .glb files with textures it would not show, and needs no decoder for it.
import * as THREE from "three";
import { readBin } from "../../bin.ts";

/** m per unit of the int16 coordinates: ±655 m, as the longest model reaches 641 m from its origin. */
export const STEP = 0.02;
/** A shape in its model's frame: x, y, z per corner in STEPs, and three corner numbers per triangle. */
export interface Shape { pos: number[]; tris: number[] }
/** Per building: its code, the corners and triangles of its walls and roofs, then those of the concrete; in file order. */
export interface PlainHead { codes: [code: string, corners: number, triangles: number, footCorners: number, footTriangles: number][] }

/** The shapes' numbers for the file, one after the other: x, y and z of every corner as the step from the corner before (a shape's first: from
 *  0), then the triangles as how far back their corner is from the next new one (0: it is new). Corners go in the order the triangles
 *  meet them. The low bytes come first, then the high ones, which are nearly all alike: gzip makes a quarter less of it. */
export function packShapes(shapes: Shape[]) {
  const axes: number[][] = [[], [], []], corners: number[] = [], counts: [corners: number, triangles: number][] = [];
  for (const { pos, tris } of shapes) {
    const at = new Map<number, number>();
    let last = [0, 0, 0];
    for (const i of tris) {
      const k = at.get(i);
      corners.push(k === undefined ? 0 : at.size - k);
      if (k !== undefined) continue;
      at.set(i, at.size);
      const p = pos.slice(3 * i, 3 * i + 3);
      axes.forEach((a, d) => a.push(p[d] - last[d]));
      last = p;
    }
    if (at.size > 65535) throw new Error("plain city: a shape of over 65535 corners");
    counts.push([at.size, tris.length / 3]);
  }
  const all = new Int16Array(3 * axes[0].length + corners.length); // a step over ±32767 wraps, and so does the sum that undoes it
  let o = 0;
  for (const a of [...axes, corners]) all.set(a, o), (o += a.length);
  const bytes = new Uint8Array(2 * all.length);
  all.forEach((v, i) => ((bytes[i] = v & 255), (bytes[all.length + i] = (v >> 8) & 255)));
  return { counts, bytes };
}

/** The geometries of packShapes()'s bytes, in metres and without normals: the material shades each triangle flat. */
export function unpackShapes(counts: [corners: number, triangles: number][], bytes: Uint8Array): THREE.BufferGeometry[] {
  const n = counts.reduce((s, c) => s + c[0], 0), size = 3 * n + 3 * counts.reduce((s, c) => s + c[1], 0);
  let corner = 0, tri = 3 * n;
  return counts.map(([nv, nt]) => {
    const pos = new Float32Array(3 * nv), index = new Uint16Array(3 * nt);
    for (let d = 0; d < 3; d++) for (let i = 0, k = d * n + corner, v = 0; i < nv; i++, k++) {
      v = ((v + (bytes[k] | (bytes[size + k] << 8))) << 16) >> 16;
      pos[3 * i + d] = v * STEP;
    }
    for (let i = 0, next = 0; i < index.length; i++, tri++) {
      const back = bytes[tri] | (bytes[size + tri] << 8);
      index[i] = next - back;
      if (!back) next++;
    }
    corner += nv;
    return new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)).setIndex(new THREE.BufferAttribute(index, 1));
  });
}

// lit like the textured models with their textures off were; the shadow side of a wall is the light from the ground
const wall = new THREE.MeshLambertMaterial({ name: "plain", flatShading: true }), concrete = new THREE.MeshLambertMaterial({ name: "footing", color: 0x8c8a85, flatShading: true });

/** The plain city's shapes by building code: each call makes the building's meshes, in its model's frame. */
export async function readPlain(): Promise<(code: string) => THREE.Group> {
  const { buf, head, body } = await readBin<PlainHead>("/bin/plain.bin");
  const geos = unpackShapes(head.codes.flatMap(([, a, b, c, d]): [number, number][] => [[a, b], [c, d]]), new Uint8Array(buf, body));
  const at = new Map(head.codes.map(([code], i) => [code, i]));
  return (code) => {
    const i = at.get(code);
    if (i === undefined) throw new Error("not in plain.bin: run npm run models");
    const group = new THREE.Group();
    for (const [geo, mat] of [[geos[2 * i], wall], [geos[2 * i + 1], concrete]] as const) if (geo.index!.count) group.add(new THREE.Mesh(geo, mat));
    return group;
  };
}
