// Leon the frog: students have painted him up the Social Sciences tower's stairs
// since the 1970s, his story going on floor by floor (discover.ucalgary.ca/portal/landmarks). Here a simple original
// frog painted on the stair by the lift core, one panel per floor, his climb told in FRAMES drawings. All panels are
// one mesh on one small canvas atlas, so they cost one draw call.
import * as THREE from "three";
import type { BoxProp } from "../../../schema/floorplan";

const STAIR = [210.2, -154] as const; // m, world centre of SS's 01Y..1301Y stair box (props.json), by the lift core
const NEAR = 1; // m, a floor's stair box this close to STAIR is that stair
const W = 0.9, H = 0.9, Y0 = 0.22; // m, panel size and bottom: under WALL_H (1.2 m), so it stays on the wall in floor view too
const OFF = 0.02; // m, proud of the wall so it does not z-fight it
const PX = 256, GAP = 4; // atlas pixels per frame side, and the inset that keeps mipmaps from bleeding frames together
export const FRAMES = 5; // lily pad, hop, book, graduation cap, waving at the top

/** One panel: on the floor-landing end wall (local -z) of the floor's stair, facing into the stairwell. */
export interface Panel<F> { f: F; x: number; z: number; rot: number; frame: number }

/** Panels of SS's main stair from every floor's stair props: one per floor that has it, frames climbing with the floors.
 * The -z end is the floor landing of a switchback (stair.ts: flight 1 starts there), the wall a climber walks up to. */
export function leonPanels<F extends { id: string; order: number }>(stairs: { f: F; p: BoxProp }[]): Panel<F>[] {
  const ours = stairs.filter(({ f, p }) => f.id.startsWith("SS/") && Math.hypot(p.x - STAIR[0], p.z - STAIR[1]) < NEAR)
    .sort((a, b) => a.f.order - b.f.order);
  return ours.map(({ f, p }, k) => {
    const back = -(p.d ?? 0) / 2 + OFF;
    return { f, x: p.x + Math.sin(p.rot) * back, z: p.z + Math.cos(p.rot) * back, rot: p.rot, frame: Math.floor((k * FRAMES) / ours.length) };
  });
}

/** Frame k of the story, drawn in a 100 x 100 box (y down) on a transparent ground: the wall shows around him. */
function draw(g: CanvasRenderingContext2D, k: number) {
  const ink = "#1d4d24", skin = "#4fae4a", belly = "#bfe39a";
  const shape = (fill: string, path: () => void) => {
    g.beginPath();
    path();
    g.fillStyle = fill;
    g.fill();
    g.stroke();
  };
  const ellipse = (x: number, y: number, rx: number, ry: number, r = 0) => () => g.ellipse(x, y, rx, ry, r, 0, Math.PI * 2);
  /** Leon sitting at (x, y) (his feet), tilted by r; `look` moves his pupils. */
  const frog = (x: number, y: number, r = 0, look = 0) => {
    g.save();
    g.translate(x, y);
    g.rotate(r);
    shape(skin, ellipse(-17, -6, 11, 6)); // back legs
    shape(skin, ellipse(17, -6, 11, 6));
    shape(skin, ellipse(0, -20, 20, 17)); // body
    shape(belly, ellipse(0, -16, 11, 10));
    for (const s of [-1, 1]) {
      shape(skin, ellipse(s * 10, -37, 8, 8)); // eye bumps
      shape("#ffffff", ellipse(s * 10, -38, 5, 5));
      shape("#111111", ellipse(s * 10 + look, -38, 2, 2.5));
    }
    g.beginPath();
    g.arc(0, -29, 8, 0.2 * Math.PI, 0.8 * Math.PI); // smile
    g.stroke();
    g.restore();
  };
  g.lineWidth = 2.2;
  g.lineJoin = g.lineCap = "round";
  g.strokeStyle = ink;
  if (k === 0) {
    // sitting on a lily pad, ripples round it
    g.strokeStyle = "#5b8fb0";
    for (const r of [44, 36]) (g.beginPath(), g.ellipse(50, 84, r, r / 4, 0, 0, Math.PI * 2), g.stroke());
    g.strokeStyle = ink;
    shape("#3d8a3a", () => (g.moveTo(50, 84), g.ellipse(50, 84, 30, 9, 0, -1.3, 4.5 + 0.3)));
    frog(50, 84, 0, 0);
    shape("#f2a7c3", ellipse(78, 80, 6, 4)); // a flower on the pad
  } else if (k === 1) {
    // mid-hop, legs out behind, motion arcs
    for (const r of [30, 22]) (g.beginPath(), g.arc(26, 78, r, Math.PI * 1.05, Math.PI * 1.45), g.stroke());
    shape(skin, ellipse(32, 66, 14, 4, 0.5)); // stretched legs
    frog(58, 64, -0.5, 2);
    shape(skin, ellipse(74, 58, 7, 3.5, -0.6)); // front hands reaching up
  } else if (k === 2) {
    // reading a book
    frog(50, 86, 0, 0);
    shape("#b6342f", () => (g.moveTo(28, 76), g.lineTo(50, 82), g.lineTo(72, 76), g.lineTo(72, 58), g.lineTo(50, 64), g.lineTo(28, 58), g.closePath()));
    shape("#fbf7ec", () => (g.moveTo(31, 73), g.lineTo(50, 78), g.lineTo(69, 73), g.lineTo(69, 60), g.lineTo(50, 66), g.lineTo(31, 60), g.closePath()));
    g.beginPath();
    for (const y of [65, 69]) g.moveTo(35, y), g.lineTo(46, y + 3), g.moveTo(54, y + 3), g.lineTo(65, y);
    g.moveTo(50, 66);
    g.lineTo(50, 78);
    g.stroke();
  } else if (k === 3) {
    // graduation cap and a rolled diploma
    frog(50, 88, 0, 0);
    shape("#222222", () => g.rect(41, 33, 18, 8));
    shape("#222222", () => (g.moveTo(24, 31), g.lineTo(50, 22), g.lineTo(76, 31), g.lineTo(50, 40), g.closePath()));
    g.strokeStyle = "#e8b931";
    g.beginPath();
    g.moveTo(50, 31);
    g.lineTo(72, 34);
    g.lineTo(73, 46);
    g.stroke();
    g.strokeStyle = ink;
    shape("#fbf7ec", () => g.rect(64, 66, 22, 7));
    shape("#b6342f", () => g.rect(73, 65, 4, 9));
  } else {
    // at the top, waving
    frog(46, 90, 0, 1);
    shape(skin, ellipse(70, 54, 4.5, 12, 0.5)); // raised arm
    shape(skin, ellipse(75, 42, 6, 5));
    g.beginPath();
    for (const [a, b] of [[80, 30], [86, 38], [88, 47]]) g.moveTo(a, b), g.lineTo(a + 5, b - 3);
    g.stroke();
    shape("#f6c945", () => {
      for (let i = 0; i < 10; i++) g.lineTo(20 + Math.cos(i * Math.PI / 5 - Math.PI / 2) * (i % 2 ? 4 : 9), 22 + Math.sin(i * Math.PI / 5 - Math.PI / 2) * (i % 2 ? 4 : 9));
      g.closePath();
    });
  }
}

const CORNERS = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]; // of a panel standing on its bottom edge, facing local +z

/** One mesh of all the panels. `place(lift)`: put each panel at its floor's height lift(f), or leave it out when null. */
export function leonWall<F>(panels: Panel<F>[]) {
  const canvas = Object.assign(document.createElement("canvas"), { width: PX * FRAMES, height: PX });
  const g = canvas.getContext("2d")!;
  for (let k = 0; k < FRAMES; k++) {
    g.setTransform(PX / 100, 0, 0, PX / 100, k * PX, 0);
    draw(g, k);
  }
  const uv: number[] = [], normal: number[] = [], index: number[] = [];
  panels.forEach((p, i) => {
    const u0 = (p.frame * PX + GAP) / canvas.width, u1 = ((p.frame + 1) * PX - GAP) / canvas.width, v0 = GAP / PX, v1 = 1 - GAP / PX;
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    for (let c = 0; c < 4; c++) normal.push(Math.sin(p.rot), 0, Math.cos(p.rot));
    index.push(...[0, 1, 2, 0, 2, 3].map((c) => 4 * i + c));
  });
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(12 * panels.length), 3);
  geo.setAttribute("position", pos);
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  // lit like the wall it is painted on; alphaTest, not blending: no sorting against the other indoor meshes
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map, alphaTest: 0.5 }));
  mesh.name = "leon";
  mesh.frustumCulled = false; // a few dozen triangles
  const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return {
    mesh,
    place(lift: (f: F) => number | null) {
      panels.forEach((p, i) => {
        const y = lift(p.f);
        CORNERS.forEach(([a, b], k) => {
          if (y !== null) v.set(a * W, b * H, 0).applyAxisAngle(up, p.rot);
          pos.setXYZ(4 * i + k, ...(y === null ? ([0, 0, 0] as const) : ([p.x + v.x, y + Y0 + v.y, p.z + v.z] as const))); // left out: a point
        });
      });
      pos.needsUpdate = true;
    },
  };
}
