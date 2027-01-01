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
    if (!on() && cube) cube.renderTarget.dispose(), (cube = null), (mirrorU.cfSkyCube.value = null), (was = "");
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
vec3 cfSkyAt(vec3 r) { vec3 c = textureLod(cfSkyCube, r, 0.0).rgb; c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 0.8); return c * (0.9 + 1.4 * c * c); } // a little greyed: glass is no perfect mirror
/** A row of trees at s along it and height y: colour, and how much of it is there. w: a pixel there, m. */
vec4 cfTrees(float s, float y, float seed, float w, float lit) {
  float gap = 7.5, k = floor(s / gap), best = 0.0, shade = 1.0, fir = 0.0;
  // turned against each other, as the noise repeats every 1 / scale metres
  mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
  vec2 q = vec2(s, y) + seed * 3.7, n = lifeN(q * 0.083).rg - 0.5, mid = lifeN(turn * q * 0.19).rg - 0.5, fine = lifeN(turn * turn * q * 0.47).rg - 0.5, tiny = lifeN(turn * q.yx * 1.3).rg - 0.5;
  // boughs swell the outline by a metre, sprays of leaves fringe it
  float leafy = 3.2 * n.x + 2.4 * mid.x + 1.8 * fine.x + 1.5 * tiny.x;
  for (int i = -1; i <= 1; i++) {
    float c = k + float(i), a = cfH(vec2(c, seed)), b = cfH(vec2(seed, c + 9.0));
    if (a < 0.28) continue;
    float x = s - (c + 0.5 + 0.7 * (b - 0.5)) * gap, high = 5.5 + 7.0 * fract(a * 17.0), d;
    bool cone = b > 0.62;
    if (cone) d = 0.2 * high * (1.0 - y / high) * (0.8 + 0.2 * abs(fract(y * 0.9 + b) - 0.5) * 2.0) - abs(x);
    else d = (1.0 - length(vec2(x / (0.36 * high), (y - 0.62 * high) / (0.4 * high)))) * 0.36 * high;
    float there = smoothstep(-0.08 - w, 0.08 + w, d + (cone ? 0.6 * sqrt(max(0.0, 1.0 - y / high)) : 1.0) * leafy);
    if (!cone) {
      // bare, its branches fan out from the trunk under a haze of twigs
      vec2 o = vec2(x, y - 0.24 * high);
      float turned = atan(o.x, o.y) + 0.5 * mid.x + 0.25 * fine.x, len = length(o);
      vec2 line = abs(fract(turned * vec2(1.9, 5.3) + a) - 0.5) / vec2(1.9, 5.3) * len, wide = vec2(0.09, 0.035) * (1.2 - len / high);
      vec2 on = clamp((wide - line) / w + 0.5, 0.0, 1.0) * min(vec2(1.0), 2.0 * wide / w + 0.1);
      // sky shows between the leaves in small gaps, more of them towards the rim
      float holes = 1.0 - 0.85 * smoothstep(0.0, 0.1, 0.9 * tiny.y + 0.6 * fine.y - 0.09 - 0.05 * max(d, 0.0));
      there *= mix(mix(holes, 0.9, smoothstep(0.08, 0.35, w)), max(max(on.x, on.y), 0.26 + 0.5 * fine.y), cfPaneBare);
    }
    there = max(there, cfAA(0.03 * high * (1.0 - 0.8 * y / high) - abs(x + 0.4 * n.y * y * 0.2), w) * step(y, 0.75 * high));
    if (there > best) best = there, shade = 0.5 + 0.5 * smoothstep(-0.6, 0.7, x / (0.3 * high) + (y / high - 0.6) * 1.6 + 2.4 * mid.y + 1.8 * fine.x), fir = cone ? 1.0 : 0.0;
  }
  vec3 leaf = mix(mix(vec3(0.085, 0.13, 0.035), vec3(0.15, 0.125, 0.1), cfPaneBare), vec3(0.04, 0.07, 0.045), fir);
  leaf = mix(leaf, vec3(0.7), 0.35 * cfPaneSnow * fir * smoothstep(0.0, 0.3, fine.y + mid.x));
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
