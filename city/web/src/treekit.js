// Tree prototypes of unit height (same recipe as the Blender scene) and the picture atlas used for distant trees.
import * as THREE from "three";

export const PROTOS = 6; // 0-1 conifers, 2-5 broadleaf
export const COLS = 16;
export const ROWS = [0, 15, 30, 46, 64, 84]; // camera elevation of each atlas row, degrees; 30 = the sun
export const FRAME = 256;
export const R = 0.66; // half size of a frame in tree units

export function rng(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** cards = leaf count, k = leaf size factor, sprig = square cards that the shader cuts into small leaves.
 * Vertex data: position, normal, (leaf?, openness, random), place on the card -1..1 (trunk: angle, height). */
export function prototype(i, cards, k, sprig = false) {
  const r = rng(1966 + i);
  const u = (a, b) => a + (b - a) * r();
  const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r());
  const P = [], N = [], A = [], L = [], I = [];
  const corners = sprig ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : [[-1, 0], [0, -0.6], [1, 0], [0, 1]];
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const tube = (a, b, r0, r1, n) => {
    const d = b.clone().sub(a).normalize();
    const s = d.clone().cross(v(0.3, 0.9, 0.1)).normalize();
    const t = d.clone().cross(s);
    const o = P.length / 3;
    for (const [c, q] of [[a, r0], [b, r1]])
      for (let j = 0; j < n; j++) {
        const w = (j * 6.2832) / n;
        const m = s.clone().multiplyScalar(Math.cos(w)).addScaledVector(t, Math.sin(w));
        P.push(...c.clone().addScaledVector(m, q));
        N.push(...m);
        A.push(0, 160, 128, 0);
        L.push(w, c.z);
      }
    for (let j = 0; j < n; j++) I.push(o + j, o + ((j + 1) % n), o + n + ((j + 1) % n), o + j, o + n + ((j + 1) % n), o + n + j);
  };
  const card = (p, n, w, h, open) => {
    n.normalize();
    const s = n.clone().cross(v(gauss(), gauss(), gauss())).normalize();
    const t = n.clone().cross(s);
    const o = P.length / 3;
    const q = Math.floor(r() * 255);
    for (const [a, b] of corners) {
      P.push(...p.clone().addScaledVector(s, a * w).addScaledVector(t, b * h));
      L.push(a, b);
      N.push(...n);
      A.push(255, Math.round(255 * Math.min(1, Math.max(0, open))), q, 0);
    }
    I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  if (i < 2) {
    tube(v(0, 0, 0), v(0, 0, 0.95), 0.018, 0.004, 6);
    for (let c = 0; c < cards; c++) {
      let z, y;
      do {
        z = r();
        y = r() * 1.05;
      } while (y > (z ** 0.1 * (1 - z) ** 0.5) / 0.86);
      z = z * 0.9 + 0.07;
      const rad = 0.2 * (1 - z) ** 0.85 + 0.008, a = u(0, 6.2832), f = u(0.45, 1.05), q = rad * f;
      card(v(Math.cos(a) * q, Math.sin(a) * q, z - q * 0.35), v(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 1), 0.016 * k, 0.035 * k, 0.15 + 0.85 * ((f - 0.45) / 0.6));
    }
  } else {
    tube(v(0, 0, -0.02), v(0, 0, 0.05), 0.034, 0.022, 9);
    tube(v(0, 0, 0.05), v(0, 0, 0.42), 0.022, 0.014, 9);
    const n = 15 + Math.floor(r() * 7), bl = [];
    for (let j = 0; j < n; j++) {
      const a = j * 2.4 + u(-0.4, 0.4), z = j ? u(0.28, 0.84) : 0.85, q = j ? u(0.35, 1) * 0.29 * Math.sqrt(Math.max(0.1, 1 - ((z - 0.52) / 0.4) ** 2)) : 0;
      const c = v(q * Math.cos(a), q * Math.sin(a), z);
      bl.push([c, u(0.085, 0.15)]);
      const knee = v(c.x * 0.45, c.y * 0.45, 0.26 + (z - 0.26) * 0.4);
      tube(v(0, 0, 0.24 + 0.12 * r()), knee, 0.01, 0.006, 5);
      tube(knee, c, 0.006, 0.002, 4);
    }
    const mid = v(0, 0, 0.56);
    for (let c = 0; c < cards; c++) {
      const [b, q] = bl[Math.floor(r() * n)];
      const d = v(gauss(), gauss(), gauss()).normalize();
      const p = b.clone().addScaledVector(d.clone().multiply(v(1, 1, 0.85)), q * u(0.55, 1) * (1 + 0.28 * Math.sin(d.x * 5 + b.x * 60) * Math.sin(d.y * 6 + b.y * 50) + 0.15 * gauss()));
      let deep = 0; // how many other clusters cover this leaf
      for (const [e, f] of bl) deep += Math.max(0, 1 - p.distanceTo(e) / f);
      card(p, d.clone().add(v(gauss(), gauss(), gauss()).multiplyScalar(0.5)), 0.02 * k, 0.026 * k, (0.35 + 1.5 * p.distanceTo(mid)) * (1.15 - 0.4 * Math.min(deep, 1.6)) + 0.25 * (p.z - 0.5));
    }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("aux", new THREE.BufferAttribute(new Uint8Array(A), 4, true));
  g.setAttribute("at", new THREE.Float32BufferAttribute(L, 2));
  g.setIndex(I);
  g.boundingSphere = new THREE.Sphere(); // unused, the trees do their own culling
  release(g);
  return g;
}

/** Lets go of a geometry's arrays once the GPU has them. */
export function release(g) {
  for (const a of [...Object.values(g.attributes), g.index]) a.onUpload(function () {
    this.array = null;
  });
}

/** Draws every prototype from 16 x 6 directions; bake(fallen) draws them again with that share of the broadleaf leaves gone. Both pictures are zero outside the tree, so their mips stay weighted by cover. */
export async function bakeAtlas(renderer, protos, sunAz) {
  const rt = new THREE.WebGLRenderTarget(COLS * FRAME, ROWS.length * FRAME * PROTOS, { count: 2, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const scene = new THREE.Scene(), gone = { value: 0 };
  protos.forEach((g, p) => {
    const m = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, side: THREE.DoubleSide,
      uniforms: { uGone: gone, uP: { value: p }, uAz: { value: sunAz }, uEl: { value: ROWS.map((e) => (e * Math.PI) / 180) } },
      vertexShader: /* glsl */ `precision highp float; in vec3 position, normal; in vec4 aux; uniform float uGone, uP, uAz, uEl[6]; out vec3 vN; out vec4 vA; out float vD; flat out vec3 vV;
        void main() { if (uP > 1.5 && aux.x > .5 && aux.z < uGone * 1.01) { gl_Position = vec4(0, 0, -1, 1); return; } float c = float(gl_InstanceID % 16), r = float(gl_InstanceID / 16), a = uAz + c * .39269908, e = uEl[int(r)];
          vec3 d = vec3(cos(a) * cos(e), sin(a) * cos(e), sin(e)), s = normalize(cross(vec3(0, 0, 1), d)), u = cross(d, s), p = position - vec3(0, 0, .5);
          vec2 q = vec2(dot(p, s), dot(p, u)) / ${R}; vD = dot(p, d) / ${R}; vN = normal; vA = aux; vV = d;
          gl_Position = vec4(((vec2(c, r + uP * 6.) + q * .5 + .5) / vec2(16, ${ROWS.length * PROTOS}.)) * 2. - 1., .5 + .49 * vD, 1); }`,
      fragmentShader: /* glsl */ `precision highp float; in vec3 vN; in vec4 vA; in float vD; flat in vec3 vV; layout(location = 0) out vec4 a; layout(location = 1) out vec4 b;
        void main() { vec3 n = normalize(vN); if (dot(n, vV) < 0.) n = -n; a = vec4(n * .5 + .5, 1); b = vec4(vA.xyz, vD * .5 + .5); }`,
    });
    g.instanceCount = COLS * ROWS.length;
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    scene.add(o);
  });
  const cam = new THREE.OrthographicCamera(), clear = new THREE.Color();
  function bake(fallen) {
    gone.value = fallen;
    const old = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
    renderer.getClearColor(clear);
    renderer.setRenderTarget(rt);
    const gl = renderer.getContext(), depth = gl.createRenderbuffer(); // 150 MB, only while it draws
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, rt.width, rt.height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(scene, cam);
    renderer.setRenderTarget(rt); // still bound, unless its mips were made through another
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, null);
    gl.deleteRenderbuffer(depth);
    renderer.setRenderTarget(old);
    renderer.setClearColor(clear, alpha);
  }
  await renderer.compileAsync(scene, cam);
  bake(0);
  return { rt, bake };
}