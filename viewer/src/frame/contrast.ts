// Contrast spot by spot, for High's last pass (passes.ts): each pixel against the brightness around it, so shade keeps its detail and
// pale paving, water and clouds do not burn out, as a curve over the whole picture would do. And the glow round what is bright.
// Both go by small blurred copies of the picture, so they are worked out at few places and read between them: the glow in a small picture,
// the contrast, which goes by the pixel's own brightness too, in a bilateral grid (Chen et al., Real-time edge-aware image processing with the
// bilateral grid, 2007; for contrast in Ghost of Tsushima: Patry, 2021). At every pixel they took 13 blurred reads, and most of the pass.
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

/** How strong. */
export const POWER = 0.26;

/** The grid: a tile of `w` x `h` places for each of `across` x `down` brightnesses, evenly over the stops from black to white. */
const GRID = { w: 128, h: 72, across: 8, down: 4 }, LEVELS = GRID.across * GRID.down;
const DARKEST = Math.log2(0.02), BRIGHTEST = Math.log2(1.02);
/** Mips down from the picture's full height of the finest copy the glow takes. */
const GLOW_TOP = 7.5;

const LUMA = "const vec3 cfLuma = vec3(0.2126, 0.7152, 0.0722);";
const GRID_SHADER = `uniform sampler2D map;
${LUMA}
/** Stops from the brightness at uv to l, fading out where l is far brighter: sky beside a tree, or paving beside a car, would glow. */
float stops(float l, vec2 uv, float level) {
  float d = l - log2(dot(textureLod(map, uv, level).rgb, cfLuma) + 0.02);
  return d * exp(-d * d * (d > 0.0 ? 0.8 : 0.12));
}
void main() {
  const vec2 places = vec2(${GRID.w}.0, ${GRID.h}.0);
  vec2 tile = floor(gl_FragCoord.xy / places), uv = (gl_FragCoord.xy - tile * places) / places, size = vec2(textureSize(map, 0));
  float l = mix(${DARKEST.toFixed(6)}, ${BRIGHTEST.toFixed(6)}, (tile.y * ${GRID.across}.0 + tile.x) / ${LEVELS - 1}.0);
  float level = max(0.0, log2(size.y / 28.0)); // copies 28 pixels high, whatever the picture's size
  float sum = stops(l, uv, level);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7854;
    sum += stops(l, uv + vec2(cos(a) * size.y / size.x, sin(a)) * (i % 2 == 0 ? 0.045 : 0.09), level); // of the picture's height
  }
  gl_FragColor = vec4(sum / 9.0, 0.0, 0.0, 1.0);
}`;
/** The picture 2^level times smaller, each place the mean of all its pixels, as its mips are: what makes those goes through the whole picture at every size. */
const SMALL_SHADER = `uniform sampler2D map;
uniform int level;
void main() {
  vec2 px = 1.0 / vec2(textureSize(map, 0));
  int n = max(1, (1 << level) / 2); // reads a side, each between four pixels
  vec2 from = (gl_FragCoord.xy - 0.5) * float(1 << level) + (level > 0 ? 1.0 : 0.5);
  vec3 sum = vec3(0.0);
  for (int y = 0; y < n; y++) for (int x = 0; x < n; x++) sum += textureLod(map, (from + 2.0 * vec2(x, y)) * px, 0.0).rgb;
  gl_FragColor = vec4(sum / float(n * n), 1.0);
}`;
const GLOW_SHADER = `uniform sampler2D map;
uniform float dark;
varying vec2 vUv;
${LUMA}
void main() {
  float top = log2(float(textureSize(map, 0).y));
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec3 g = textureLod(map, vUv, top - ${GLOW_TOP} + float(i) * 1.1).rgb; glow += g * smoothstep(mix(0.55, 0.3, dark), 0.95, dot(g, cfLuma)); }
  gl_FragColor = vec4(glow, 1.0);
}`;

/** vec3 spotContrast(c, grid, uv, power): c, the colour at uv, set off from the picture around it. */
export const CONTRAST = `
${LUMA}
vec3 spotContrast(vec3 c, sampler2D grid, vec2 uv, float power) {
  const vec2 places = vec2(${GRID.w}.0, ${GRID.h}.0), tiles = vec2(${GRID.across}.0, ${GRID.down}.0);
  float l = dot(c, cfLuma), z = clamp((log2(l + 0.02) - ${DARKEST.toFixed(6)}) * ${((LEVELS - 1) / (BRIGHTEST - DARKEST)).toFixed(6)}, 0.0, ${LEVELS - 1}.0), at = min(floor(z), ${LEVELS - 2}.0);
  vec2 in0 = clamp(uv * places, vec2(0.5), places - 0.5);
  vec2 a = vec2(mod(at, tiles.x), floor(at / tiles.x)), b = vec2(mod(at + 1.0, tiles.x), floor((at + 1.0) / tiles.x));
  float sum = mix(textureLod(grid, (a * places + in0) / (places * tiles), 0.0).r, textureLod(grid, (b * places + in0) / (places * tiles), 0.0).r, z - at);
  if (sum > 0.0) sum *= 1.0 - smoothstep(0.5, 0.85, l); // snow is near white already: lifted, it had a pale band along a dark trunk
  return min(c * exp2(clamp(sum, -1.15, 0.85) * power), 1.0);
}`;

/** The grid and the glow of a picture. */
export function surround(renderer: THREE.WebGLRenderer, dark: { value: number }) {
  const target = (w: number, h: number, more: THREE.RenderTargetOptions) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...more });
  const small = target(1, 1, { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const grid = target(GRID.w * GRID.across, GRID.h * GRID.down, { format: THREE.RedFormat }), glow = target(1, 1, {});
  const map = { value: null as THREE.Texture | null }, level = { value: 0 };
  const pass = (fragmentShader: string, map: { value: THREE.Texture | null }) => new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { map, dark, level }, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  }));
  const draws = [[small, pass(SMALL_SHADER, map)], [grid, pass(GRID_SHADER, { value: small.texture })], [glow, pass(GLOW_SHADER, { value: small.texture })]] as const;
  return {
    grid: grid.texture, glow: glow.texture,
    /** Work both out for around, w x h. */
    of(around: THREE.Texture, w: number, h: number) {
      level.value = Math.max(0, Math.floor(Math.log2(h) - GLOW_TOP)); // down to the glow's finest copy
      for (const t of [small, glow]) t.setSize(Math.max(1, w >> level.value), Math.max(1, h >> level.value));
      map.value = around;
      for (const [to, quad] of draws) renderer.setRenderTarget(to), quad.render(renderer);
    },
  };
}
