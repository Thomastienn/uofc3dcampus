// What High's panes mirror: the sky the app draws, in a cube of its own that is drawn again only when that sky changes, and in front of it
// rows of trees and buildings, a guess that stands still in the world, so panes side by side show one skyline and it shifts with the eye.
import * as THREE from "three";

/** The sky as a cube (linear), and how bare the broadleaf trees are, 0..1. */
export const mirrorU = { cfSkyCube: { value: null as THREE.CubeTexture | null }, cfPaneBare: { value: 0 }, cfPaneSun: { value: new THREE.Vector3() }, cfPaneSky: { value: new THREE.Vector3() } };

const SIZE = 512;
/** Keep the cube of `dome`, the sky's mesh (skyDome.ts), as the sky is; `on`: High draws. Returns a check to call before a frame. */
export function mirrorSky(renderer: THREE.WebGLRenderer, dome: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>, on: () => boolean, redraw: () => void) {
  let cube: THREE.CubeCamera | null = null, was = "", last = -Infinity, waiting = 0;
  const alone = new THREE.Scene(), copy = new THREE.Mesh(dome.geometry, dome.material);
  copy.frustumCulled = false;
  alone.add(copy);
  // whatever the sky is drawn from, but for the eye's height
  const says = () => JSON.stringify(Object.entries(dome.material.uniforms).filter(([k]) => k !== "lift").map(([, { value: v }]) => (v?.isTexture ? [v.id, v.version, v.source.version] : v?.toArray ? v.toArray() : v)));
  function draw() {
    waiting = 0;
    if (!on() || !dome.visible) return;
    if (!cube) {
      const target = new THREE.WebGLCubeRenderTarget(SIZE, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
      mirrorU.cfSkyCube.value = target.texture;
      cube = new THREE.CubeCamera(0.1, 10, target);
    }
    const lift = dome.material.uniforms.lift, eye = lift.value;
    lift.value = 0;
    cube.update(renderer, alone);
    lift.value = eye;
    last = performance.now();
    redraw();
  }
  return () => {
    if (!on() || !dome.visible || waiting) return;
    const now = says();
    if (now === was) return;
    was = now;
    waiting = window.setTimeout(draw, Math.max(0, 1000 - performance.now() + last)); // not inside a frame, and once a second at most
  };
}

/** cfMirror(p, r, n, base): the light a pane at world p that faces n sends back along r; base: the world height of the ground before it. */
export const MIRROR = `
uniform samplerCube cfSkyCube;
uniform float cfPaneBare;
uniform vec3 cfPaneSun, cfPaneSky; // light a white thing sends back in full sun, and in shade
/** The sky's colours are the screen's: as light that the film curve (film.ts) turns into them. */
vec3 cfSkyAt(vec3 r) { vec3 c = textureLod(cfSkyCube, r, 0.0).rgb; return c * (0.9 + 1.4 * c * c); }
/** A row of trees at s along it and height y: colour, and how much of it is there. w: a pixel there, m. */
vec4 cfTrees(float s, float y, float seed, float w, float lit) {
  float gap = 7.5, k = floor(s / gap), best = 0.0, shade = 1.0, fir = 0.0;
  vec2 n = lifeN(vec2(s, y) * 0.11 + seed).rg - 0.5, fine = lifeN(vec2(s, y) * 0.31 + seed).rg - 0.5, leafy = lifeN(vec2(y, s) * 1.3 + seed).rg - 0.5;
  for (int i = -1; i <= 1; i++) {
    float c = k + float(i), a = cfH(vec2(c, seed)), b = cfH(vec2(seed, c + 9.0));
    if (a < 0.28) continue;
    float x = s - (c + 0.5 + 0.7 * (b - 0.5)) * gap, high = 5.5 + 7.0 * fract(a * 17.0), d;
    bool cone = b > 0.62;
    if (cone) d = 0.2 * high * (1.0 - y / high) * (0.82 + 0.18 * abs(fract(y * 0.9 + b) - 0.5) * 2.0) - abs(x);
    else d = (1.0 - length(vec2(x / (0.36 * high), (y - 0.62 * high) / (0.4 * high)))) * 0.36 * high;
    float rough = cone ? 0.6 : 2.0, there = smoothstep(-0.1 - w, 0.1 + w, d + rough * n.x + (cone ? 0.8 : 2.2) * fine.x + 1.1 * leafy.x);
    there *= 1.0 - 0.75 * smoothstep(0.1, 0.2, leafy.y + 0.6 * fine.y) * (1.0 - smoothstep(0.1, 0.4, w)); // sky between the leaves
    if (!cone) there *= 1.0 - 0.62 * cfPaneBare * (0.6 + 0.8 * step(0.0, fine.y));
    there = max(there, cfAA(0.13 - abs(x), w) * step(y, 0.5 * high));
    if (there > best) best = there, shade = 0.55 + 0.45 * smoothstep(-0.5, 0.6, x / (0.3 * high) + (y / high - 0.6) * 1.6 + 1.4 * n.y + 1.8 * fine.y + 1.6 * leafy.x), fir = cone ? 1.0 : 0.0;
  }
  vec3 leaf = mix(mix(vec3(0.085, 0.13, 0.035), vec3(0.15, 0.125, 0.1), cfPaneBare), vec3(0.04, 0.07, 0.045), fir);
  leaf = mix(leaf, vec3(0.7), 0.35 * cfPaneSnow * fir * smoothstep(0.1, 0.4, fine.y + n.y));
  return vec4(leaf * (cfPaneSky * (0.35 + 0.5 * shade) + cfPaneSun * lit * shade * shade), best);
}
/** A row of buildings, the same way. */
vec4 cfFronts(float s, float y, float seed, float w, float lit) {
  float wide = 34.0, k = floor(s / wide), a = cfH(vec2(k, seed)), b = cfH(vec2(seed, k)), x = s - k * wide, high = 7.6 + 3.8 * floor(4.0 * a);
  float there = cfAA(high - y, w) * cfAA(min(x, wide * (0.72 + 0.28 * b) - x), w);
  vec2 q = vec2(mod(x, 2.6) - 1.3, mod(y, 3.8) - 1.9);
  float pane = mix(0.32, cfAA(0.85 - abs(q.x), w) * cfAA(0.85 - abs(q.y), w), 1.0 - smoothstep(0.6, 2.4, w));
  vec3 wall = b < 0.4 ? vec3(0.42, 0.38, 0.32) : b < 0.7 ? vec3(0.27, 0.16, 0.11) : vec3(0.36, 0.37, 0.38);
  return vec4(mix(wall, vec3(0.09, 0.11, 0.13), pane) * (cfPaneSky * 0.6 + cfPaneSun * lit), there);
}
vec3 cfMirrorAt(vec3 p, vec3 r, vec3 n, float base, float ang, vec3 sun) {
  float up = p.y - base, out1 = max(dot(r, n), 0.02);
  vec3 t = normalize(vec3(n.z, 0.0, -n.x)), c;
  float d0 = dot(p, n), lit = max(-dot(n, sun), 0.0) * step(0.0, sun.y), seed = floor(dot(n.xz, vec2(5.0, 11.0)));
  if (r.y > 0.0 || abs(n.y) > 0.7) c = cfSkyAt(vec3(r.x, max(r.y, 0.004), r.z));
  else {
    // the ground where the ray lands, from the aerial: lawns, paths and roofs across the street
    float go = max(up, 0.3) / max(-r.y, 0.004);
    vec2 at = p.xz + r.xz * min(go, 400.0), uv = (at - cfSatBounds.xy) / cfSatBounds.zw;
    c = mix(vec3(0.09, 0.1, 0.075), cfSatLit(textureLod(cfSatMap, uv, clamp(log2(max(go * ang * 4.0 / sqrt(max(-r.y, 0.01)), 1.0)), 0.0, 6.0)).rgb), cfSatOn * cfSatEdge(uv));
    c = mix(c, vec3(0.6), 0.8 * cfPaneSnow) * cfPaneFloor;
    c = mix(c, cfSkyAt(vec3(r.x, 0.01, r.z)) * 0.7, smoothstep(150.0, 400.0, go));
  }
  if (abs(n.y) > 0.7) return c;
  // the rows stand where the world is, not where this pane is: the same ones for walls 12 m apart
  for (int i = 2; i >= 0; i--) {
    float far = float(i == 2 ? 85 : i == 1 ? 45 : 20), away = (ceil(d0 / 12.0) * 12.0 + far - d0) / out1;
    float y = up + r.y * away, s = dot(p, t) + dot(r, t) * away, w = away * ang;
    if (y < 0.0 || y > 26.0 || away > 900.0) continue;
    vec4 o = i == 2 ? cfFronts(s, y, seed + 3.0, w, lit) : cfTrees(s, y, seed + float(i) * 5.0, w, lit);
    c = mix(c, mix(o.rgb, cfPaneLow * 0.5, 0.25 * smoothstep(0.0, 400.0, away)), o.a);
  }
  return c;
}`;
