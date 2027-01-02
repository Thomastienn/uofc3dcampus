// What the buildings round campus are clad in, on High: brick in courses, lap siding over a concrete foot, panels with joints, ribbed
// metal, shingles on a pitched roof. Drawn from sizes the trade uses, so nothing is downloaded, and a flat coloured box gets its scale.
// What a wall is made of and its height over the building's foot come with the model (models/_surroundings/build.py), siding or stucco
// on a house is made up from its colour.
import type * as THREE from "three";
import { fragDecl, needNoise, world } from "../../../life/glsl.ts";
import { patch } from "../../../life/hooks.ts";
import { satUniforms } from "../satellite.ts";
import { SAT_GLSL } from "../satelliteGlsl.ts";

/** city/web/build/w1_mesh.py MAT, as build.py passes it on. */
const KIND = { concrete: 1, brick: 2, stucco: 3, metal: 4, house: 8 };

/** cladLine(d, w, px): how much of a pixel px m wide lies in a line w m wide whose middle is d m off. */
export const CLAD_GLSL = `
float cladLine(float d, float w, float px) { return clamp((0.5 * w + 0.5 * px - abs(d)) / px, 0.0, 1.0) * min(1.0, w / px); }
/** Shingles on a slope: s m down it, c m along it; the colour's factor. */
float cladShingles(float s, float c, float px) {
  float row = floor(s / 0.14), at = c / 0.32 + 0.37 * row, sheet = smoothstep(0.11, 0.05, px);
  float tab = lifeTileHash(vec2(floor(at), row)) - 0.5;
  float edge = cladLine(fract(s / 0.14) * 0.14 - 0.007, 0.014, px) + 0.5 * cladLine((fract(at) - 0.5) * 0.32, 0.008, px);
  return 1.0 + sheet * (0.34 * tab - 0.5 * edge + 0.05) + 0.16 * (lifeN(vec2(s, c) / 19.0).r - 0.5) + 0.1 * lifeSpeck(vec2(s, c), px);
}
/** A wall of this kind in the colour c: h m over the building's foot, u m along it. */
vec3 cladWall(vec3 c, float kind, float h, float u, float px) {
  const vec3 L = vec3(0.2126, 0.7152, 0.0722);
  float light = dot(c, L);
  if (kind < ${KIND.concrete}.5) { // cast panels
    vec2 at = vec2(u / 4.8, h / 3.3), id = floor(at), f = (fract(at) - 0.5) * vec2(4.8, 3.3);
    float joint = max(cladLine(2.4 - abs(f.x), 0.03, px), cladLine(1.65 - abs(f.y), 0.03, px));
    return c * (1.0 + 0.07 * (lifeTileHash(id) - 0.5)) * (1.0 - 0.45 * joint);
  }
  if (kind < ${KIND.brick}.5) {
    float row = floor(h / 0.076), at = u / 0.21 + 0.5 * mod(row, 2.0), near = smoothstep(0.07, 0.025, px);
    float mortar = max(cladLine((fract(h / 0.076) - 0.5) * 0.076 - 0.033, 0.01, px), cladLine((fract(at) - 0.5) * 0.21 - 0.1, 0.01, px));
    vec3 clay = c * (1.0 + 0.45 * near * (lifeTileHash(vec2(floor(at), row)) - 0.5) + 0.14 * (lifeN(vec2(u, h) / 23.0).r - 0.5));
    return mix(clay, vec3(0.4, 0.37, 0.33) * (0.6 + 0.9 * light), 0.65 * mix(0.17, mortar, near));
  }
  if (kind > ${KIND.metal - 1}.5 && kind < ${KIND.metal}.5) return c * (1.0 - 0.3 * cladLine((fract(u / 0.3) - 0.5) * 0.3, 0.05, px));
  // a house: a white face is a window's frame or a fascia
  float own = lifeTileHash(floor(c.rg * 90.0) + 3.0);
  if (light < 0.7 && own > 0.35) {
    float f = fract(h / 0.19) * 0.19, row = floor(h / 0.19), board = u / 3.7 + 7.0 * lifeTileHash(vec2(row, 5.0));
    c *= 1.02 - 0.42 * cladLine(0.19 - f - 0.009, 0.018, px) - 0.2 * cladLine((fract(board) - 0.5) * 3.7, 0.006, px) + 0.05 * (lifeTileHash(vec2(floor(board), row)) - 0.5);
  }
  if (kind > ${KIND.house - 1}.5) c = mix(vec3(0.27, 0.26, 0.24), c, clamp((h - 0.35) / max(px, 0.01) + 0.5, 0.0, 1.0));
  return c;
}`;

/** Lays courses on the walls. Their uv: what each is made of, and its height over the building's foot in m. */
export const cladWalls = (m: THREE.Material) => patch(m, "cladding", (s) => {
  world(s), needNoise();
  fragDecl(s, CLAD_GLSL);
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vClad;")
    .replace("#include <project_vertex>", "#include <project_vertex>\nvClad = uv;");
  const base = "vec3 lifeBase = diffuseColor.rgb;";
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vClad;").replace(base, `${base}
{
  vec3 n = cross(dFdx(vLifeW), dFdy(vLifeW));
  float run = length(n.xz), px = max(length(fwidth(vLifeW)) * 0.6, 0.002);
  if (run > 0.9 * length(n) && px < 0.5) diffuseColor.rgb = cladWall(diffuseColor.rgb, vClad.x, vClad.y, dot(vLifeW.xz, vec2(-n.z, n.x) / run), px);
}`);
});

/** For a roof's shader: up (its face's unit normal) and diffuseColor are there. */
export const SHINGLES = `
  float slant = length(up.xz), sheet = max(length(fwidth(vLifeW)) * 0.6, 0.002);
  if (slant > 0.15 && slant < 0.85 && sheet < 0.5) {
    vec2 down = up.xz / slant * sign(up.y);
    diffuseColor.rgb *= cladShingles(dot(vLifeW.xz, down) / abs(up.y), dot(vLifeW.xz, vec2(-down.y, down.x)), sheet);
  }`;

/** Roofs take their colour from the aerial at their baked place on it (uv: world km), as the photo leans; their own until it is in. On a
 *  pitched one the photo's tree shade reads as stains up close: there only its colour over ~6 m shows, greyed where trees tint it, half and half with the roof's own.
 *  A flat one keeps the photo's light and dark up close no more than a roof has by itself: at 0.8 m a pixel it is a smear there. */
export const aerialRoof = (m: THREE.Material) => patch(m, "aerialRoof", (s) => {
  world(s), needNoise();
  Object.assign(s.uniforms, satUniforms);
  fragDecl(s, SAT_GLSL);
  fragDecl(s, CLAD_GLSL);
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vAerial;")
    .replace("#include <project_vertex>", "#include <project_vertex>\nvAerial = uv * 1000.0;");
  const base = "vec3 lifeBase = diffuseColor.rgb;"; // world(): after it, so a green roof is not read as lawn
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vAerial;")
    .replace(base, `${base}\nvec3 up = normalize(cross(dFdx(vLifeW), dFdy(vLifeW)));\nif (cfSatOn > 0.5) {
  vec2 at = (vAerial - cfSatBounds.xy) / cfSatBounds.zw;
  vec3 photo = cfSatLit(texture2D(cfSatMap, at).rgb);
  float stain = (1.0 - smoothstep(0.96, 0.99, abs(up.y))) * (1.0 - smoothstep(500.0, 1800.0, distance(cameraPosition, vLifeW)));
  if (stain > 0.0) {
    vec3 soft = textureLod(cfSatMap, at, 3.0).rgb;
    soft = cfSatLit(mix(soft, vec3(dot(soft, vec3(0.2126, 0.7152, 0.0722))), smoothstep(0.0, 0.02, soft.g - max(soft.r, soft.b))));
    photo = mix(photo, mix(diffuseColor.rgb, soft, 0.5), stain);
  }
  float close = (1.0 - smoothstep(150.0, 450.0, distance(cameraPosition, vLifeW))) * smoothstep(0.96, 0.99, abs(up.y));
  if (close > 0.0) {
    vec3 wide = cfSatLit(textureLod(cfSatMap, at, 4.0).rgb), grey = vec3(dot(wide, vec3(0.2126, 0.7152, 0.0722)));
    wide = mix(wide, grey, smoothstep(0.0, 0.02, wide.g - max(wide.r, wide.b)));
    photo = mix(photo, wide * clamp(dot(photo, vec3(0.333)) / max(dot(wide, vec3(0.333)), 0.02), 0.86, 1.16), close);
  }
  diffuseColor.rgb = photo;
}${SHINGLES}`);
});
