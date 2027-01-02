// Photographed walls and roofs on High: the grain and relief of real concrete, pebbled panels and gravel under each material's own colour,
// and the stains a wall gets from the weather: rain runs down from its top edge, and dirt splashes up at its foot. The pictures are CC0
// scans (scans.webp, made by models/_shared/scans.py). Where a wall's top and foot are is read off the campus seen from above
// (lighting/around.ts), so the stains hang from the real roof edge. Which stretch of a wall is stained is made up.
import * as THREE from "three";

const url = new URL("./scans.webp", import.meta.url).href; // not an import: the tests run in Node, which cannot load a picture
const SIDE = 1024, LAYERS = 4;
/** Metres a side of each surface's picture, in the order of the layers; the last layer holds the stains. */
const TILE = [2.7, 2.1, 2.0];
const LAYER = { concrete: 0, pebbles: 1, gravel: 2, stains: 3 };

const flat = new THREE.DataArrayTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1);
flat.needsUpdate = true;
export const scanU = { cfScan: { value: flat }, cfScanned: { value: 0 } };

/** x: the layer of a material's walls, y: how much of it shows, z: how much the weather stains it, w: the layer of what lies flat in it. */
export function scanOf(name: string): [number, number, number, number] {
  const [side, much, stained] = wallOf(name);
  return [side, much, stained, /^(cf_roof_(?!white)|facade_trim)/.test(name) ? LAYER.gravel : side];
}
function wallOf(name: string): [number, number, number] {
  if (/^cf_(aggregate|sandstone|pavement|roof)/.test(name)) return [LAYER.pebbles, 1, 1];
  if (/^cf_brick/.test(name)) return [LAYER.pebbles, 0.5, 0.8]; // it has its courses already: the clay's grain only
  if (/^(cf_(precast|concrete|stucco)|facade_trim)/.test(name)) return [LAYER.concrete, 1, 1];
  if (name === "cf_trim_white") return [LAYER.concrete, 0.5, 0.7];
  return [LAYER.concrete, 0, /^cf_(metal|ribbed)/.test(name) ? 0.5 : 0];
}

export const SCAN_GLSL = `
precision highp sampler2DArray;
uniform sampler2DArray cfScan;
uniform float cfScanned;
uniform vec4 cfScanKind; // scanOf()
/** The scan of this layer at p, m on the face: its slope (xy) and brightness (z) less the mean. Two copies, one over the other in patches, as a tile of 2 m shows its repeat. */
vec3 cfGrain(vec2 p, float layer, float tile) {
  vec2 uv = vec2(p.x, -p.y) / tile;
  vec3 a = texture(cfScan, vec3(uv, layer)).rgb, b = texture(cfScan, vec3(uv.yx * vec2(1.0, -1.0) * 0.83 + 0.37, layer)).rgb; // turned, its slope turns too
  return mix(a, vec3(b.y, 1.0 - b.x, b.z), smoothstep(0.44, 0.56, lifeN(p / 9.7 + 0.13).g)) - 0.5;
}
/** How stained a wall is at w, its face looking along n, p on the face: x rain runs, y dirt at the foot. */
vec2 cfStains(vec3 w, vec3 n, vec2 p, float px) {
  float top = cfTall(w.xz - 2.6 * n.xz) - w.y, foot = w.y - cfTall(w.xz + 2.6 * n.xz), lod = log2(max(px * ${(SIDE / 4.6).toFixed(1)}, 1.0));
  vec2 o = vec2(0.0);
  if (top > -0.6 && top < 5.2) {
    float q = p.x / 4.6 + 0.8 * lifeN(vec2(p.x / 37.0, 0.7)).g, bay = floor(q), x = fract(q), h = lifeTileHash(vec2(bay, floor(w.x / 40.0) + 7.0));
    vec3 s = textureLod(cfScan, vec3((h > 0.5 ? x : 1.0 - x) + h * 17.0, clamp(top / 5.0, 0.02, 0.98), ${LAYER.stains}.0), lod).rgb;
    o.x = (fract(h * 7.0) < 0.5 ? s.r : s.g) * smoothstep(0.15, 0.9, fract(h * 13.0)) * smoothstep(0.0, 0.15, x) * smoothstep(1.0, 0.85, x);
  }
  if (foot > -0.4 && foot < 1.3) o.y = textureLod(cfScan, vec3(p.x / 3.9 + 2.3 * lifeN(vec2(p.x / 31.0, 0.9)).r, 1.0 - clamp(foot / 1.4, 0.01, 0.99), ${LAYER.stains}.0), lod).b * smoothstep(0.35, 0.65, lifeN(vec2(p.x / 29.0, 0.4)).r);
  return o;
}`;

/** In wear.ts's WEAR, after its tone: p on the face, px m a pixel, roof, cfFace and cfSlope are there. */
export const SCAN = `
if (cfScanned > 0.5) {
  float k = cfScanKind.y * (roof ? 0.75 * step(0.97, cfFace.y) : 1.0) * smoothstep(0.35, 0.7, roughnessFactor); // none on the glass and metal of the trim sheet
  if (k > 0.0 && px < 0.12) {
    float lay = roof ? cfScanKind.w : cfScanKind.x;
    vec3 s = cfGrain(p, lay, lay < 0.5 ? ${TILE[0].toFixed(1)} : lay < 1.5 ? ${TILE[1].toFixed(1)} : ${TILE[2].toFixed(1)});
    diffuseColor.rgb *= max(1.0 + 2.0 * k * s.z, 0.25);
    cfSlope += 1.6 * k * s.xy;
  }
  if (!roof && abs(cfFace.y) < 0.3 && cfScanKind.z > 0.0 && cfFront > 0.0) {
    vec2 s = cfStains(vLifeW, cfFace, p, px) * cfScanKind.z * min(1.0, 6.0 * cfFront); // whole until the sun is so low that the map of heights gives way to the lamps
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.5, 0.5, 0.46), 0.8 * s.x) * mix(vec3(1.0), vec3(0.6, 0.54, 0.46), 0.85 * s.y);
  }
}`;

let asked = false;
/** Fetch the pictures, once, when High first draws. */
export function loadScans(redraw: () => void) {
  if (asked) return;
  asked = true;
  void new THREE.ImageLoader().loadAsync(url).then((img) => {
    const c = Object.assign(document.createElement("canvas"), { width: SIDE, height: LAYERS * SIDE }), g = c.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(img, 0, 0);
    const t = new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, c.width, c.height).data.buffer), SIDE, SIDE, LAYERS);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = t.needsUpdate = true;
    t.anisotropy = 8;
    t.onUpdate = () => void ((t.image as { data: unknown }).data = null); // 16 MB, on the card now
    scanU.cfScan.value = t;
    scanU.cfScanned.value = 1;
    redraw();
  }, () => void (asked = false)); // offline: asked again when High is next picked
}
