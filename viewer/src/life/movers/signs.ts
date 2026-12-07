// Route signs of the buses (buses.ts): LED text on the destination panels of each bus kind (models/_vehicles/buses.json, written by
// build_bus.py with the models), front and kerb side "<number> <headsign>", rear the number. One instanced mesh per kind: each instance
// picks its label's row of one shared canvas atlas through a per-instance attribute.
import * as THREE from "three";
import { NO_AO } from "../../post.ts";

const ROW = 32; // atlas px per label row
const W = 512; // atlas px: the front, side and rear cells side by side
const CELLS = { front: [0, 280], side: [280, 396], rear: [396, 512] };
/** LED colours: amber on most of the fleet, white on the Nova LFS CNG's full-colour signs (2018 on). */
const LED = ["#ff8a1a", "#f4f4f4"];

/** A sign panel in the bus's glb frame (front +z, kerb side -x), 7 mm proud of the model's: o bottom-left as seen, a along, b up. */
export interface Panel { cell: keyof typeof CELLS; o: number[]; a: number[]; b: number[] }
export interface SignText { front: string; rear: string }

/** What route ref's bus shows heading to `to`: "9 DALHOUSIE STATION" and "9"; MAX Orange "MAX ORANGE BRENTWOOD" and "MO". */
export const signText = (ref: string, to: string): SignText =>
  ({ front: (ref === "MO" ? `MAX ORANGE ${to}` : `${ref} ${to}`).toUpperCase(), rear: ref });

/** The atlas row of label l in LED colour white (0 amber, 1 white). */
export const signRow = (l: number, white: number) => 2 * l + white;

/** The sign quads: uv x across the panel's atlas cell, uv y 0..1 up one row (the shader picks the row). */
export function signGeometry(panels: Panel[]) {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  panels.forEach(({ cell, o, a, b }, k) => {
    const [u0, u1] = CELLS[cell].map((x) => x / W);
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([s, t]) => {
      pos.push(o[0] + s * a[0] + t * b[0], o[1] + s * a[1] + t * b[1], o[2] + s * a[2] + t * b[2]);
      uv.push(s ? u1 : u0, t);
    });
    index.push(...[0, 1, 2, 0, 2, 3].map((i) => 4 * k + i));
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  return geo;
}

/** The labels' atlas, two rows each (signRow), lit from inside: never shaded, never dimmed at night. */
export function signMaterial(labels: SignText[]) {
  const rows = 2 * Math.max(1, labels.length);
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: ROW * rows });
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#000000";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.textBaseline = "middle";
  labels.forEach(({ front, rear }, l) => LED.forEach((led, white) => {
    const y = signRow(l, white) * ROW + ROW / 2;
    g.fillStyle = led;
    g.font = "700 22px system-ui, sans-serif";
    g.textAlign = "left";
    for (const [x0, x1] of [CELLS.front, CELLS.side]) g.fillText(front, x0 + 6, y, x1 - x0 - 12); // a long headsign is squeezed
    g.font = "700 28px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText(rear, (CELLS.rear[0] + CELLS.rear[1]) / 2, y, CELLS.rear[1] - CELLS.rear[0] - 8);
  }));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  mat.onBeforeCompile = (s) => {
    s.uniforms.rows = { value: rows };
    s.vertexShader = s.vertexShader
      .replace("void main() {", "attribute float label;\nuniform float rows;\nvoid main() {")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv.y = 1.0 - ( label + 1.0 - uv.y ) / rows;");
  };
  return mat;
}

/** One kind's signs for up to max buses. place(i, m, row): instance i at matrix m showing atlas row; done(n) after the frame's n. */
export function busSigns(panels: Panel[], mat: THREE.Material, max: number) {
  const geo = signGeometry(panels);
  const label = new THREE.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("label", label);
  const mesh = new THREE.InstancedMesh(geo, mat, max);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false; // as fleet() in movers.ts
  mesh.layers.set(NO_AO);
  mesh.count = 0;
  return {
    mesh,
    place(i: number, m: THREE.Matrix4, row: number) {
      mesh.setMatrixAt(i, m);
      label.setX(i, row);
    },
    done(count: number) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = label.needsUpdate = true;
    },
  };
}
