// Hybrid seasonal satellite ground (Medium + High, toggleable in Settings): world-aligned Esri aerials over the
// terrain.json window, full on outer hills and campus soft ground, 60% overlay on paved fills (30% on surveyed paving), water vector.
import * as THREE from "three";
import type { Level } from "../../quality.ts";
import type { Stage } from "../../stage.ts";
import type { TerrainFile } from "./terrain.ts";

export const SATELLITE_KEY = "campusfinder.satellite";
/** Satellite overlay opacity on paved ground (roads, parking, plazas, paths); surveyed paving gets half to stay crisp. */
export const SAT_PAVED_OPACITY = 0.6;

/** The satellite texture URL to load for quality level `l` and Settings switch `enabled`, or null when vector-only. */
export function satelliteUrl(l: Level, enabled: boolean): string | null {
  if (!enabled) return null;
  if (l === "high") return "/images/satellite_hi.webp";
  if (l === "medium") return "/images/satellite_md.webp";
  return null;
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
uniform float cfSatPaved;
uniform vec4 cfSatBounds;
float cfSatEdge(vec2 uv) {
  return smoothstep(0.0, 0.04, uv.x) * smoothstep(0.0, 0.04, 1.0 - uv.x)
       * smoothstep(0.0, 0.04, uv.y) * smoothstep(0.0, 0.04, 1.0 - uv.y);
}
vec3 cfSatSeason(vec3 sat, float green) {
  float gMask = smoothstep(0.006, 0.045, sat.g - max(sat.r, sat.b));
  float luma = dot(sat, vec3(0.2126, 0.7152, 0.0722));
  vec3 straw = vec3(luma * 1.08, luma * 0.96, luma * 0.58);
  return mix(sat, straw, gMask * (1.0 - green) * 0.85);
}`;

const fallback = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
fallback.needsUpdate = true;

/** Shared shader uniforms consumed by grass.ts on every GROUND material. */
export const satUniforms = {
  cfSatMap: { value: fallback as THREE.Texture },
  cfSatOn: { value: 0 },
  cfSatPaved: { value: SAT_PAVED_OPACITY },
  cfSatBounds: { value: new THREE.Vector4(0, 0, 1, 1) },
};

/** Manage lazy loading and disposal of the tiered satellite texture as quality level and Settings switch change. */
export function satelliteGround(st: Stage) {
  const loader = new THREE.TextureLoader();
  let enabled = true;
  let hasBounds = false;
  let activeUrl: string | null = null;
  let loadedTex: THREE.Texture | null = null;
  let reqId = 0;

  function drop() {
    satUniforms.cfSatOn.value = 0;
    satUniforms.cfSatMap.value = fallback;
    loadedTex?.dispose();
    loadedTex = null;
    activeUrl = null;
  }

  function sync() {
    const level = st.level();
    const url = hasBounds ? satelliteUrl(level, enabled) : null;
    if (!url) {
      reqId++;
      if (activeUrl || satUniforms.cfSatOn.value > 0) (drop(), st.redraw());
      return;
    }
    if (url === activeUrl && loadedTex) {
      satUniforms.cfSatOn.value = 1;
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
        tex.anisotropy = Math.min(level === "high" ? 8 : 4, st.renderer.capabilities.getMaxAnisotropy());
        tex.needsUpdate = true;
        loadedTex?.dispose();
        loadedTex = tex;
        satUniforms.cfSatMap.value = tex;
        satUniforms.cfSatOn.value = 1;
        st.redraw();
      },
      undefined,
      () => {
        // Offline without cached image or missing bake: stay on vector ground cleanly
        if (id === reqId) (drop(), st.redraw());
      },
    );
  }

  st.onLevel(sync);
  return {
    setBounds(t?: TerrainFile | null) {
      hasBounds = !!(t && t.nx >= 2 && t.nz >= 2);
      satUniforms.cfSatBounds.value.set(...terrainRect(t));
      sync();
    },
    setEnabled(on: boolean) {
      enabled = on;
      sync();
    },
  };
}
