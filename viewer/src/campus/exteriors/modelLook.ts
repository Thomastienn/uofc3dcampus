// How an exterior model's materials look: no visible tiling, the aerial on the roofs, sky reflections, and plain white with the textures off.
import * as THREE from "three";
import { ShaderChunk } from "three";
import { reflectSky } from "../../lighting/sky";
import { patch, surface } from "../../life/hooks";
import { fragDecl, needNoise, world } from "../../life/glsl";
import { satUniforms } from "../../map/ground/satellite";
import { ROOF_SAT_GLSL, ROOF_SAT_MIX, SAT_GLSL } from "../../map/ground/satelliteGlsl";
import { sharpU, wear } from "./wear";

/** Library materials whose texture has no grid of its own (models/_shared/materials/make_materials.py): read through lifeTex, so
 *  a 1-6 m tile does not repeat across a roof or wall. Brick, panels, ribs, boards and paving keep their real coursing. */
const NOISY = /^cf_(roof_(gravel|green|white|grey|black)|aggregate|precast_cream|concrete_grey|stucco)$/;
/** Trim sheet (models/_shared/TRIM.md): a planar roof stretches its roof_membrane or roof_gravel strip across the whole roof, so
 *  the strip's noise turns into streaks. Up-facing faces on those rows get the strip's mean colour (linear) under world-space noise. */
const TRIM_ROOF = `
vec4 cfTrim(sampler2D t, vec2 uv) {
  vec4 c = texture2D(t, uv);
  bool mem = uv.y > 0.3828 && uv.y < 0.4141;
  bool grv = uv.y > 0.9844;
  if (!mem && !grv) return c;
  vec3 f = cross(dFdx(vLifeW), dFdy(vLifeW));
  if (abs(f.y) < 0.9 * length(f)) return c;
  float n = 1.0 + 0.25 * (lifeN(vLifeW.xz / 6.0).r - 0.51) + 0.2 * (lifeN(vLifeW.xz / 0.5).g - 0.51);
  return vec4(cfRoofSat((mem ? vec3(0.631, 0.644, 0.644) : vec3(0.287, 0.27, 0.238)) * n), c.a);
}`;
/** Library roof materials: the no-repeat read, with the aerial over it. */
const ROOF_TEX = `
vec4 cfRoofTex(sampler2D t, vec2 uv) {
  vec4 c = lifeTex(t, uv);
  return vec4(cfRoofSat(c.rgb), c.a);
}`;
/** Declare code (callers first: fragDecl puts each before the last) plus the aerial's GLSL and uniforms. */
function roofSat(s: THREE.WebGLProgramParametersWithUniforms, code: string) {
  Object.assign(s.uniforms, satUniforms);
  fragDecl(s, code, ROOF_SAT_GLSL, SAT_GLSL);
  const base = "vec3 lifeBase = diffuseColor.rgb;"; // world(): after it, so a green or blue photo roof is not read as lawn or water
  s.fragmentShader = s.fragmentShader.replace(base, `${base}\n${ROOF_SAT_MIX}`);
}

const MAP = "texture2D( map, vMapUv )";
/** lifeTex picks its own mip and so ignores anisotropy: on walls, which are seen at a slant, High reads by the slopes instead. */
const slantReads = (glsl: string) => `uniform float cfSharp;\n${glsl.replace(/textureLod\(t, uv \+ (o[ab]), lod\)/g, "(cfSharp > 0.5 ? textureGrad(t, uv + $1, dx, dy) : textureLod(t, uv + $1, lod))")}`;
const mapRead = (f: string) => ShaderChunk.map_fragment.replace(MAP, `${f}( map, vMapUv )`);

/** Break the visible tiling of m's texture, if it is one of the materials above. */
function noTile(m: THREE.Material) {
  const roof = m.name.startsWith("cf_roof_"), planted = m.name === "cf_roof_green";
  if (NOISY.test(m.name))
    patch(m, planted ? "noTilePlanted" : roof ? "noTileRoof" : "noTile", (s) => { // own key: same-key materials share one compiled program
      world(s), needNoise();
      if (roof) roofSat(s, ROOF_TEX);
      if (planted) s.fragmentShader = `#define CF_ROOF_GREEN\n${s.fragmentShader}`;
      s.uniforms.cfSharp = sharpU;
      s.fragmentShader = slantReads(s.fragmentShader).replace("#include <map_fragment>", mapRead(roof ? "cfRoofTex" : "lifeTex"));
    });
  else if (m.name === "facade_trim")
    patch(m, "trimRoof", (s) => {
      world(s), needNoise();
      roofSat(s, TRIM_ROOF);
      s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", mapRead("cfTrim"));
    });
  return m;
}

/** Sharp at a slant (three clamps to what the chip has), and release the decoded ImageBitmap after the first WebGL upload. */
const TEX_SLOTS = ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap"] as const;
function readyMaps(m: THREE.Material) {
  for (const k of TEX_SLOTS) {
    const tex = (m as unknown as Record<string, THREE.Texture | null | undefined>)[k];
    if (tex && !tex.onUpdate) {
      tex.anisotropy = 8; // before that upload, which sets it for good
      tex.onUpdate = () => {
        if (tex.image instanceof ImageBitmap && tex.image.width > 0) tex.image.close();
        tex.onUpdate = null;
      };
    }
  }
  return m;
}

/** Purely matte materials (no metal/roughness map, roughness >= 0.75) skip skyMap PMREM reflections. */
const needsSky = (m: THREE.Material) => !(m instanceof THREE.MeshStandardMaterial) || !!m.metalnessMap || !!m.roughnessMap || m.metalness > 0.05 || m.roughness < 0.75;
/** Materials given reflectSky, noTile and the life/ surface edits: once each, as reflectSky replaces onBeforeCompile and the materials are shared. */
const ready = new WeakSet<THREE.Material>();
export const prep = (m: THREE.Material) => ready.has(m) || (ready.add(m), surface(wear(noTile(readyMaps(needsSky(m) ? reflectSky(m) : m)), m.name.startsWith("cf_") && !NOISY.test(m.name))));

/** Each material's own map and vertex colours, for setTextures to bring back. Not in userData: Material.clone() serialises
 *  that, which PNG-encodes the whole trim sheet on every clone of a shared material (seconds each on a phone). */
type Look = Pick<THREE.MeshStandardMaterial, "map" | "metalnessMap" | "roughnessMap" | "vertexColors" | "metalness" | "roughness"> & { color: number[] };
const textured = new WeakMap<THREE.Material, Look>();
/** Scenery off's look (Very low): plain matte white, like a basemap's buildings (no tint, no sky-blue glass). */
const PLAIN: Look = { map: null, metalnessMap: null, roughnessMap: null, vertexColors: false, metalness: 0, roughness: 1, color: [1, 1, 1] };

/** Show or hide the trim texture and vertex colours on one exterior (off: plain matte white). */
export function setTextures(root: THREE.Object3D, on: boolean) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!m?.isMeshStandardMaterial) return;
    const { map, metalnessMap, roughnessMap, vertexColors, metalness, roughness } = m;
    // TFDL is coloured by vertex colours, not the trim
    const own = textured.get(m) ?? textured.set(m, { map, metalnessMap, roughnessMap, vertexColors, metalness, roughness, color: m.color.toArray() }).get(m)!;
    const { color, ...look } = on ? own : PLAIN;
    if (m.map === look.map && m.vertexColors === look.vertexColors && m.color.equals(m.color.clone().fromArray(color))) return; // materials are shared: most models change nothing
    Object.assign(m, look);
    m.color.fromArray(color);
    m.needsUpdate = true; // USE_MAP is a shader define, so the program must recompile
  });
}
