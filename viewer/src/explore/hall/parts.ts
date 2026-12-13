// Vertex-coloured triangles in world metres, merged into one mesh. Faces are shaded once at build time
// by their normal, the way the plan walls are (indoor/decor.ts): the structure is unlit, so it looks the same by day and night.
import * as THREE from "three";

type V = [number, number, number];

export class Parts {
  pos: number[] = [];
  col: number[] = [];
  private tint = new THREE.Color();

  /** A flat polygon (convex, in order). */
  face(color: number, ...p: V[]) {
    const [a, b, c] = p;
    const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    const nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const l = Math.hypot(nx, ny, nz) || 1;
    const shade = ny / l > 0.7 ? 1 : ny / l < -0.7 ? 0.8 : 0.78 + 0.12 * Math.abs(nx / l);
    this.tint.setHex(color).multiplyScalar(shade);
    for (let i = 1; i < p.length - 1; i++) for (const v of [p[0], p[i], p[i + 1]]) {
      this.pos.push(...v);
      this.col.push(this.tint.r, this.tint.g, this.tint.b);
    }
  }

  /** Axis-aligned box from its low to its high corner. */
  box(color: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    const f = (...p: V[]) => this.face(color, ...p);
    f([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]);
    f([x0, y0, z0], [x0, y0, z1], [x1, y0, z1], [x1, y0, z0]);
    f([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]);
    f([x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1]);
    f([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]);
    f([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]);
  }

  /** Box centred on x, y, z of size w, h, d, tilted so its +z end rises by pitch (stairs). */
  tilted(color: number, x: number, y: number, z: number, w: number, h: number, d: number, pitch = 0) {
    const m = new THREE.Matrix4().makeRotationX(-pitch).setPosition(x, y, z);
    const c = (i: number, j: number, k: number): V => {
      const v = new THREE.Vector3((i - 0.5) * w, (j - 0.5) * h, (k - 0.5) * d).applyMatrix4(m);
      return [v.x, v.y, v.z];
    };
    const f = (...p: V[]) => this.face(color, ...p);
    f(c(0, 1, 0), c(1, 1, 0), c(1, 1, 1), c(0, 1, 1));
    f(c(0, 0, 0), c(0, 0, 1), c(1, 0, 1), c(1, 0, 0));
    f(c(0, 0, 0), c(1, 0, 0), c(1, 1, 0), c(0, 1, 0));
    f(c(0, 0, 1), c(0, 1, 1), c(1, 1, 1), c(1, 0, 1));
    f(c(0, 0, 0), c(0, 1, 0), c(0, 1, 1), c(0, 0, 1));
    f(c(1, 0, 0), c(1, 0, 1), c(1, 1, 1), c(1, 1, 0));
  }

  /** Vertical wall along a line, one face. */
  wall(color: number, ax: number, az: number, bx: number, bz: number, y0: number, y1: number) {
    this.face(color, [ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]);
  }

  /** Flat horizontal rectangle, facing up. */
  floor(color: number, x0: number, z0: number, x1: number, z1: number, y: number) {
    this.face(color, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]);
  }

  /** Vertical round column. */
  column(color: number, x: number, z: number, y0: number, y1: number, r: number, segments = 14) {
    for (let i = 0; i < segments; i++) {
      const a = 2 * Math.PI * i / segments, b = 2 * Math.PI * (i + 1) / segments;
      const [ax, az, bx, bz] = [x + r * Math.cos(a), z + r * Math.sin(a), x + r * Math.cos(b), z + r * Math.sin(b)];
      this.face(color, [ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]);
    }
  }

  mesh(material: THREE.Material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    return new THREE.Mesh(g, material);
  }
}
