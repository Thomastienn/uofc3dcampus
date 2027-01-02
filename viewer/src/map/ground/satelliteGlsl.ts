// How the ground and the roofs read the aerials of satellite.ts, in the shader: apart from it, as the start script needs none of this.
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
