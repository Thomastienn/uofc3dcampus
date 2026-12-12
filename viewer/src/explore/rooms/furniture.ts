import * as THREE from "three";

/** Oriented furniture and wall footprints. Resolve a player disc in each block's local axes. */
export function furniture() {
  const blocks: { x: number; z: number; w: number; d: number; c: number; s: number; yaw: number }[] = [];
  function block(x: number, z: number, width: number, depth: number, yaw = 0) {
    blocks.push({ x, z, w: width / 2, d: depth / 2, c: Math.cos(yaw), s: Math.sin(yaw), yaw });
  }

  // Substep under the player radius so a sprint cannot tunnel through a thin partition.
  function move(x: number, z: number, dx: number, dz: number) {
    const r = 0.27, steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
    for (let i = 0; i < steps; i++) {
      x += dx / steps;
      z += dz / steps;
      for (const b of blocks) {
        const u = (x - b.x) * b.c - (z - b.z) * b.s, v = (x - b.x) * b.s + (z - b.z) * b.c;
        const a = u - THREE.MathUtils.clamp(u, -b.w, b.w), h = v - THREE.MathUtils.clamp(v, -b.d, b.d);
        const dd = a * a + h * h;
        if (dd >= r * r || !dd) continue;
        const push = r / Math.sqrt(dd) - 1;
        x += (b.c * a + b.s * h) * push;
        z += (b.c * h - b.s * a) * push;
      }
    }
    return { x, z };
  }

  /** The entering distance along a camera arm, clipped against both slabs of each block. */
  function boom(x: number, z: number, dx: number, dz: number) {
    let t = 1;
    for (const b of blocks) {
      const u = (x - b.x) * b.c - (z - b.z) * b.s, v = (x - b.x) * b.s + (z - b.z) * b.c;
      const du = dx * b.c - dz * b.s || 1e-9, dv = dx * b.s + dz * b.c || 1e-9;
      const a = (-b.w - u) / du, h = (b.w - u) / du, p = (-b.d - v) / dv, q = (b.d - v) / dv;
      const enter = Math.max(Math.min(a, h), Math.min(p, q));
      if (enter >= 0 && enter < t && enter <= Math.min(Math.max(a, h), Math.max(p, q))) t = enter;
    }
    return t === 1 ? 1 : Math.max(0, t - 0.18 / Math.max(0.18, Math.hypot(dx, dz)));
  }

  /** Soft, feathered contact patches in a single draw. */
  function shadows() {
    if (!blocks.length) return;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const c = canvas.getContext("2d")!;
    c.filter = "blur(5px)";
    c.fillRect(10, 10, 44, 44);
    const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, opacity: 0.22, depthWrite: false });
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const patches = new THREE.InstancedMesh(g, m, blocks.length);
    const o = new THREE.Object3D();
    blocks.forEach(({ x, z, w, d, yaw }, i) => {
      o.position.set(x, 0.012, z);
      o.rotation.y = yaw;
      o.scale.set(2.8 * w + 0.4, 1, 2.8 * d + 0.4);
      o.updateMatrix();
      patches.setMatrixAt(i, o.matrix);
    });
    return patches;
  }

  return { move, boom, block, shadows };
}
