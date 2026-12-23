// Baked .bin parts (bin.ts) as three.js meshes, for the buildings and the map under them.
import * as THREE from "three";
import { buffers, squares, type Part } from "./bin";
import { packNormals, wallQuads } from "./geometry";
import { litGround } from "./lighting/look";
import { surface } from "./life/hooks";
import { floorMats } from "./campus/plan/floorLook";

export const mats = {
  ...floorMats,
  fill: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  line: new THREE.LineBasicMaterial({ vertexColors: true }),
  wall: new THREE.MeshLambertMaterial({ color: 0xe4e0d8, side: THREE.DoubleSide }),
  // single pass: three draws transparent DoubleSide twice (back faces, then front); at opacity 0.16 the order does not show
  shell: new THREE.MeshLambertMaterial({ color: 0x7fa6c4, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, forceSinglePass: true }),
  block: surface(new THREE.MeshLambertMaterial({ color: 0xc9c9c9 })),
  /** fills on the ground (map, building pads): lit on high (look.ts); flat shading as fills have no normals. Less: they are drawn
   *  last baked first (mesh()), and of fills at one height that one shows */
  ground: litGround({ vertexColors: true, side: THREE.DoubleSide, flatShading: true, depthFunc: THREE.LessDepth }),
  /** coloured shapes standing on the ground (hedges, walls, fences): no aerial, grass or paving is laid on them */
  upright: surface(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true })),
};

/** Object3D.add() with no arguments logs an error, so skip empty batches. */
export const addAll = (parent: THREE.Object3D, objs: THREE.Object3D[]) => objs.length && parent.add(...objs);
/** The GPU has the data once uploaded: drop the JS copy (halves geometry RAM). */
export function release(this: { array: unknown }) {
  this.array = null;
}

/** `onGround`: a ground fill, lit and shadowed on high. */
export function mesh(buf: ArrayBuffer, body: number, p: Part, onGround = false): THREE.Object3D {
  const g = new THREE.BufferGeometry();
  const { pos, col, index } = buffers(buf, body, p);
  const wall = p.mat === "wall" || p.mat === "shell" || p.mat === "block";
  g.setAttribute("position", new THREE.BufferAttribute(wall ? wallQuads(pos) : pos, 3, true)); // int16, mesh transform restores metres
  if (col) g.setAttribute("color", new THREE.BufferAttribute(col, 3, true));
  if (onGround) index?.reverse(); // the map is baked bottom up (grass, roads, paths, paint): the top first, so what it covers is not shaded
  if (index) g.setIndex(new THREE.BufferAttribute(index, 1));
  if (wall) g.computeVertexNormals(), g.setAttribute("normal", new THREE.BufferAttribute(packNormals(g.attributes.normal.array), 4, true));
  g.computeBoundingSphere(); // frustum culling needs it, and positions are gone after upload
  for (const a of [...Object.values(g.attributes), ...(g.index ? [g.index] : [])]) (a as THREE.BufferAttribute).onUpload(release);
  const o = p.mat === "line" ? new THREE.LineSegments(g, mats.line) : new THREE.Mesh(g, onGround && p.mat === "fill" ? mats.ground : mats[p.mat]);
  o.castShadow = p.mat === "block" || p.mat === "upright";
  o.receiveShadow = onGround;
  o.position.fromArray(p.o);
  o.scale.fromArray(p.s);
  // ground never moves: compose its matrix once, not on every frame (floor parts move with the floor spacing and walk view)
  if (onGround) o.updateMatrix(), (o.matrixAutoUpdate = false);
  return Object.assign(o, { name: p.name });
}

/** A part of the map on the ground, its fills as one mesh per map square (bin.ts squares()) that all draw from the same buffers. */
export function mapSquares(buf: ArrayBuffer, body: number, p: Part): THREE.Object3D[] {
  const whole = mesh(buf, body, p, true) as THREE.Mesh, { attributes, index } = whole.geometry;
  if (p.mat !== "fill") return [whole];
  return squares(p, attributes.position.array as Int16Array, index!.array as Uint32Array).map(({ start, count, center, radius }) => {
    const o = whole.clone();
    o.geometry = Object.assign(new THREE.BufferGeometry(), { attributes, index, boundingSphere: new THREE.Sphere(new THREE.Vector3(...center), radius) });
    o.geometry.setDrawRange(start, count);
    return o;
  });
}
