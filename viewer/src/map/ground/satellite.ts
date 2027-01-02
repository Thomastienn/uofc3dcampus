// Hybrid seasonal satellite ground (the Graphics Satellite ground setting: Standard on Medium, Sharp on High): world-aligned Esri aerials over the
// terrain.json window, full on outer hills and campus soft ground, nearly full on paved fills, water vector; grass.ts fades it underfoot.
import * as THREE from "three";
import { onYear } from "../../campus/years/past.ts";
import type { Sat } from "../../quality.ts";
import type { Stage } from "../../stage.ts";
import { ui } from "../../ui/store.ts";
import type { TerrainFile } from "./terrain.ts";

/** Satellite overlay opacity on paved ground (roads, parking, plazas, paths). */
export const SAT_PAVED_OPACITY = 0.9;
/** The share of that lost underfoot on paths and plazas: Standard's blurrier aerial would smear their edges. */
export const satelliteFade = (s: Sat) => (s === "sharp" ? 0.15 : 0.75);
/** Aerial opacity over roofs: the photo alone, so a roof reads like the ground aerial around it. */
const SAT_ROOF_OPACITY = 1;

/** The satellite texture URL to load for the Satellite ground setting, or null when vector-only. */
export function satelliteUrl(s: Sat): string | null {
  return s === "sharp" ? "/images/satellite_hi.webp" : s === "standard" ? "/images/satellite_md.webp" : null;
}

/** Main campus [xMin, zMin, width, height] in world metres covered by the sharper core aerial; equals CORE_RECT in scripts/fetch_satellite.py. */
export const SAT_CORE_RECT: [number, number, number, number] = [-850, -870, 1500, 1720];

/** The campus-core aerial drawn over the base one: ~0.4 m/px on Sharp (~3 MB, ~80 MB GPU), 0.6 m/px on Standard (1.3 MB, ~38 MB GPU). */
export function satelliteCoreUrl(s: Sat): string | null {
  return s === "sharp" ? "/images/satellite_core.webp" : s === "standard" ? "/images/satellite_core_md.webp" : null;
}

/** The land out to the horizon: ~3.3 m/px on Sharp (3.7 MB, ~86 MB GPU), ~6.5 m/px on Standard (1.4 MB, ~22 MB GPU). The rect is the box of
 *  the Ultra city's aerial (city/pipeline/config.py "mid", 6700 m each way) in world metres, by city/web/src/orbit.js's fit; equals FAR_RECT
 *  in scripts/fetch_satellite.py. */
export const SAT_FAR_RECT: [number, number, number, number] = [-6679, -6730, 13358, 13393];
export function satelliteFarUrl(s: Sat, phone = false): string | null {
  if (phone && s === "sharp") s = "standard"; // its memory is dear, its screen small
  return s === "sharp" ? "/images/satellite_far_hi.webp" : s === "standard" ? "/images/satellite_far.webp" : null;
}

/** Exact world-space [xMin, zMin, width, height] spanned by terrain.ts mesh(), or a safe unit rect when flat. */
export function terrainRect(t?: TerrainFile | null): [number, number, number, number] {
  if (!t || t.nx < 2 || t.nz < 2) return [0, 0, 1, 1];
  return [t.x0 + t.step / 2, t.z0 + t.step / 2, (t.nx - 1) * t.step, (t.nz - 1) * t.step];
}

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** Smooth edge fade (0..1) inside the satellite UV rectangle [0, 1]^2 so outer hills blend seamlessly into far land. */
export function satEdge(u: number, v: number): number {
  return smoothstep(0, 0.04, u) * smoothstep(0, 0.04, 1 - u) * smoothstep(0, 0.04, v) * smoothstep(0, 0.04, 1 - v);
}

/** Seasonal green-to-straw shift for linear satellite RGB (matches SAT_GLSL): green foliage/grass turns dry tan/straw
 *  as lifeGreen drops toward winter, while neutral gray/warm roofs, driveways and concrete stay unchanged. */
export function satSeasonColor([r, g, b]: readonly [number, number, number], lifeGreen: number): [number, number, number] {
  const gMask = smoothstep(0.006, 0.045, g - Math.max(r, b));
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const k = gMask * (1 - lifeGreen) * 0.85;
  return [
    r + (luma * 1.08 - r) * k,
    g + (luma * 0.96 - g) * k,
    b + (luma * 0.58 - b) * k,
  ];
}

export const SAT_GLSL = `
uniform sampler2D cfSatMap;
uniform float cfSatOn;
uniform float cfSatPaved, cfSatFade;
uniform vec4 cfSatBounds;
uniform sampler2D cfSatCore;
uniform float cfSatCoreOn;
uniform vec4 cfSatCoreBounds;
uniform sampler2D cfSatFar;
uniform float cfSatFarOn;
uniform vec4 cfSatFarBounds;
uniform float cfSatFilm;
float cfSatEdge(vec2 uv) {
  return smoothstep(0.0, 0.04, uv.x) * smoothstep(0.0, 0.04, 1.0 - uv.x)
       * smoothstep(0.0, 0.04, uv.y) * smoothstep(0.0, 0.04, 1.0 - uv.y);
}
// how much of an aerial there is at world xz p (satUv: its place on the base one)
float cfSatCover(vec2 p, vec2 satUv) {
  float k = cfSatEdge(satUv);
  return k < 1.0 && cfSatFarOn > 0.5 ? max(k, cfSatEdge((p - cfSatFarBounds.xy) / cfSatFarBounds.zw)) : k;
}
// the base aerial at satUv, with the sharper campus-core aerial faded in over it at world xz p, and the far one past its edge
vec3 cfSatSample(vec2 p, vec2 satUv) {
  vec2 coreUv = (p - cfSatCoreBounds.xy) / cfSatCoreBounds.zw;
  float k = cfSatCoreOn * cfSatEdge(coreUv);
  vec3 core = k > 0.0 ? texture2D(cfSatCore, coreUv).rgb : vec3(0.0);
  if (k >= 1.0) return core; // most of the campus: the base one under it does not show, and each read is up to 8 (anisotropy)
  vec3 c = texture2D(cfSatMap, satUv).rgb;
  float e = cfSatEdge(satUv);
  if (e < 1.0 && cfSatFarOn > 0.5) return mix(texture2D(cfSatFar, (p - cfSatFarBounds.xy) / cfSatFarBounds.zw).rgb, c, e);
  return mix(c, core, k);
}
vec3 cfSatSeason(vec3 sat, float green) {
  float gMask = smoothstep(0.006, 0.045, sat.g - max(sat.r, sat.b));
  float luma = dot(sat, vec3(0.2126, 0.7152, 0.0722));
  vec3 straw = vec3(luma * 1.08, luma * 0.96, luma * 0.58);
  return mix(sat, straw, gMask * (1.0 - green) * 0.85);
}
// a ground colour as it takes real light (life/light/grade.ts): near the photo city's photo() (city/web/src/light.glsl.js). The aerial is a
// camera's picture, not a measure: WHITE takes its cast off (car parks are yellow-green in it, linear 0.366, 0.376, 0.292), and worn asphalt,
// which sends back ~0.17 of the light, is brought down from the 0.37 it has there. Above it the curve climbs gently: steeper, a pale roof
// gets three times the contrast it has, and looks smeared
const vec3 WHITE = vec3(1.0, 0.965, 1.05);
vec3 cfSatLit(vec3 c) {
  if (cfSatFilm < 0.5) return c;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return max(mix(vec3(l), c, 1.05), 0.0) * WHITE * 0.7 * (1.0 - 0.35 * smoothstep(0.15, 0.35, l) * (1.0 - smoothstep(0.42, 1.2, l)));
}`;

/** cfRoofSat(c): notes the core aerial at world xz vLifeW.xz for an up-facing face in cfRoofAerial (rgb, a = opacity) and
 *  returns c as it came; ROOF_SAT_MIX then puts the aerial over the finished base colour, so the material's tint and the
 *  baked AO do not darken the photo (needs SAT_GLSL, world()). */
export const ROOF_SAT_GLSL = `
uniform float cfSatRoof;
uniform sampler2D cfSatLean; // scripts/fit_roof_lean.py: the aerial is not true-ortho, so roofs lean; rg = xz shift per metre of height, b = ground y
vec4 cfRoofAerial = vec4(0.0);
vec3 cfRoofSat(vec3 c) {
  vec3 f = cross(dFdx(vLifeW), dFdy(vLifeW));
  vec3 l = texture2D(cfSatLean, (vLifeW.xz - cfSatCoreBounds.xy) / cfSatCoreBounds.zw).rgb;
  float h = vLifeW.y - (l.b * 255.0 * 0.25 - 32.0);
  vec2 uv = (vLifeW.xz + h * (l.rg - 0.5) * 1.28 - cfSatCoreBounds.xy) / cfSatCoreBounds.zw;
  float k = cfSatRoof * cfSatCoreOn * cfSatEdge(uv) * step(0.5 * length(f), abs(f.y));
  if (k <= 0.0) return c;
  vec3 a = texture2D(cfSatCore, uv).rgb;
  // up close the photo's own shadows and tree smudges read as stains: only the roof's colour stays, over ~13 m, greyed where trees tint it,
  // and of what lies on it (seams, patches, drains) as much light and dark as a roof has by itself
  float far = distance(cameraPosition, vLifeW), near = 1.0 - smoothstep(150.0, 450.0, far);
  if (near > 0.0) {
    const vec3 L = vec3(0.2126, 0.7152, 0.0722);
    vec3 soft = textureLod(cfSatCore, uv, 5.0).rgb;
    float own = clamp(dot(a, L) / max(dot(soft, L), 0.02), 0.84, 1.25); // no darker: that is a tree's shade
#ifndef CF_ROOF_GREEN // modelLook.ts: a planted roof is green by itself
    soft = mix(soft, vec3(dot(soft, L)) / WHITE, smoothstep(0.0, 0.02, soft.g - max(soft.r, soft.b)));
#endif
    if (cfSatFilm > 0.5) soft *= mix(1.0, own, smoothstep(40.0, 260.0, far));
    a = mix(a, soft, near);
  }
  cfRoofAerial = vec4(cfSatLit(a), k);
  return c;
}`;
/** Goes after <color_fragment>: the base colour is whole there (texture, material tint, vertex colour). */
export const ROOF_SAT_MIX = "diffuseColor.rgb = mix(diffuseColor.rgb, cfRoofAerial.rgb, cfRoofAerial.a);";

const fallback = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
fallback.needsUpdate = true;

/** Shared shader uniforms consumed by grass.ts on every GROUND material. */
export const satUniforms = {
  cfSatMap: { value: fallback as THREE.Texture },
  cfSatOn: { value: 0 },
  cfSatPaved: { value: SAT_PAVED_OPACITY },
  cfSatFade: { value: 0 }, // satelliteFade() of the setting
  cfSatBounds: { value: new THREE.Vector4(0, 0, 1, 1) },
  cfSatCore: { value: fallback as THREE.Texture },
  cfSatCoreOn: { value: 0 },
  cfSatCoreBounds: { value: new THREE.Vector4(...SAT_CORE_RECT) },
  cfSatFar: { value: fallback as THREE.Texture },
  cfSatFarOn: { value: 0 },
  cfSatFarBounds: { value: new THREE.Vector4(...SAT_FAR_RECT) },
  cfSatFilm: { value: 0 }, // 1 while life/light/grade.ts lights the ground
  cfSatRoof: { value: 0 }, // aerial opacity over roofs (Sharp's core aerial): SAT_ROOF_OPACITY once the lean map is in
  cfSatLean: { value: fallback as THREE.Texture },
};

/** Manage lazy loading and disposal of the tiered satellite textures (base + campus core) as the Satellite ground setting changes. */
export function satelliteGround(st: Stage, phone: boolean) {
  const loader = new THREE.TextureLoader();
  let hasBounds = false;

  /** One lazily loaded texture bound to uniforms `map`/`on`, following `urlOf()`. */
  function slot(map: { value: THREE.Texture }, on: { value: number }, urlOf: (s: Sat) => string | null) {
    let activeUrl: string | null = null;
    let loadedTex: THREE.Texture | null = null;
    let reqId = 0;

    function drop() {
      on.value = 0;
      map.value = fallback;
      loadedTex?.dispose();
      loadedTex = null;
      activeUrl = null;
    }

    return function sync() {
      // none in a past year: today's photo would paint the roofs of buildings not there yet on the ground
      const sat = ui.get().year === null ? st.graphics().satellite : "off";
      const url = hasBounds ? urlOf(sat) : null;
      if (!url) {
        reqId++;
        if (activeUrl || on.value > 0) (drop(), st.redraw());
        return;
      }
      if (url === activeUrl && loadedTex) {
        on.value = 1;
        st.redraw();
        return;
      }
      const id = ++reqId;
      activeUrl = url;
      loader.load(
        url,
        (tex) => {
          if (id !== reqId) return void tex.dispose();
          tex.flipY = false; // image row 0 is north (zMin), matching (p.z - zMin) / h
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.generateMipmaps = true;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.anisotropy = Math.min(sat === "sharp" ? 8 : 4, st.renderer.capabilities.getMaxAnisotropy());
          tex.needsUpdate = true;
          loadedTex?.dispose();
          loadedTex = tex;
          map.value = tex;
          on.value = 1;
          st.redraw();
        },
        undefined,
        () => {
          // Offline without cached image or missing bake: stay on vector ground cleanly
          if (id === reqId) (drop(), st.redraw());
        },
      );
    };
  }

  const u = satUniforms;
  const base = slot(u.cfSatMap, u.cfSatOn, satelliteUrl);
  const core = slot(u.cfSatCore, u.cfSatCoreOn, satelliteCoreUrl);
  const far = slot(u.cfSatFar, u.cfSatFarOn, (s) => satelliteFarUrl(s, phone));
  let lean = false;
  /** Fetch the roof lean map the first time Sharp is wanted (~80 kB); roofs stay plain until it is in, and on Standard, whose aerial
   *  shows a roof as blots. */
  function roofLean() {
    const sharp = st.graphics().satellite === "sharp";
    u.cfSatRoof.value = sharp && u.cfSatLean.value !== fallback ? SAT_ROOF_OPACITY : 0;
    if (lean || !hasBounds || !sharp) return;
    lean = true;
    loader.load("/images/roof_lean.png", (tex) => {
      tex.flipY = false;
      tex.colorSpace = THREE.NoColorSpace; // data, not colour
      tex.generateMipmaps = false;
      tex.minFilter = tex.magFilter = THREE.NearestFilter;
      tex.needsUpdate = true;
      u.cfSatLean.value = tex;
      roofLean();
      st.redraw();
    }, undefined, () => (lean = false));
  }
  const sync = () => ((u.cfSatFade.value = satelliteFade(st.graphics().satellite)), base(), far(), core(), roofLean());

  st.onLevel(sync);
  onYear(sync);
  return {
    setBounds(t?: TerrainFile | null) {
      hasBounds = !!(t && t.nx >= 2 && t.nz >= 2);
      satUniforms.cfSatBounds.value.set(...terrainRect(t));
      sync();
    },
  };
}
