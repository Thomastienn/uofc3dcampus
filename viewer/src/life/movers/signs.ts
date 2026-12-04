// Route signs of the buses (buses.ts): amber LED text on the destination panels of models/_vehicles/build_bus.py, front and kerb
// side "<number> <headsign>", rear the number. One instanced mesh for every bus, so one draw call: each instance picks its label's
// row of a canvas atlas through a per-instance attribute.
import * as THREE from "three";

const ROW = 32; // atlas px per label
const W = 512; // atlas px: the front, side and rear cells side by side
const CELLS = [[0, 280], [280, 396], [396, 512]]; // px, of front, side, rear
const AMBER = "#ffb21a";

/** The panels in the bus's glb frame (front +z, kerb side -x), 7 mm proud of the model's: [corner bottom-left, along, up] as seen. */
const PANELS: [number[], number[], number[]][] = [
  [[-1, 2.57, 6.115], [2, 0, 0], [0, 0.24, 0]],
  [[-1.305, 2.16, 3.64], [0, 0, 0.8], [0, 0.22, 0]],
  [[0.42, 2.46, -6.115], [-0.84, 0, 0], [0, 0.24, 0]],
];

/** The three sign quads: uv x across the atlas cells, uv y 0..1 up one row (the shader picks the row). */
export function signGeometry() {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  PANELS.forEach(([o, a, b], k) => {
    const [u0, u1] = CELLS[k].map((x) => x / W);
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

/** Signs for up to max buses showing the given labels. place(i, m, label): instance i at matrix m; done(n) after the frame's n. */
export function busSigns(labels: { num: string; to: string }[], max: number) {
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: ROW * Math.max(1, labels.length) });
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#000000";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = AMBER;
  g.textBaseline = "middle";
  labels.forEach(({ num, to }, r) => {
    const y = r * ROW + ROW / 2;
    g.font = "700 22px system-ui, sans-serif";
    g.textAlign = "left";
    for (const [x0, x1] of CELLS.slice(0, 2)) g.fillText(`${num} ${to}`, x0 + 6, y, x1 - x0 - 12); // a long headsign is squeezed
    g.font = "700 28px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText(num, (CELLS[2][0] + CELLS[2][1]) / 2, y, CELLS[2][1] - CELLS[2][0] - 8);
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map, toneMapped: false }); // lit from inside: never shaded, never dimmed at night
  mat.onBeforeCompile = (s) => {
    s.uniforms.rows = { value: Math.max(1, labels.length) };
    s.vertexShader = s.vertexShader
      .replace("void main() {", "attribute float label;\nuniform float rows;\nvoid main() {")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv.y = 1.0 - ( label + 1.0 - uv.y ) / rows;");
  };
  const geo = signGeometry();
  const label = new THREE.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("label", label);
  const mesh = new THREE.InstancedMesh(geo, mat, max);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false; // as fleet() in movers.ts
  mesh.count = 0;
  return {
    mesh,
    place(i: number, m: THREE.Matrix4, l: number) {
      mesh.setMatrixAt(i, m);
      label.setX(i, l);
    },
    done(count: number) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = label.needsUpdate = true;
    },
  };
}
