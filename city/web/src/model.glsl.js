// The app's building models, lit like the rest of the city. Same output as BUILDING: alpha = share of the light that is ambient.
import { HEAD, LIGHT, PHOTO } from "./light.glsl.js";
import { ROOM } from "./surface.glsl.js";

export const MODEL_VERT = /* glsl */ `
precision highp float;
in vec3 position, normal, color; in vec2 uv; in float aB; uniform mat4 viewMatrix, projectionMatrix; uniform sampler2D tLook, tStand; // a texel per building: tint, shown (three quarters: cut open); where its ground floor stands
out vec3 vP, vN, vC; out vec2 vUv; flat out vec3 vTint; flat out float vCut; flat out vec4 vStand;
void main() { vStand = vec4(texelFetch(tStand, ivec2(int(aB), 0), 0).xyz, mod(aB, 97.)); vec4 look = texelFetch(tLook, ivec2(int(aB), 0), 0); if (look.a < .5) { gl_Position = vec4(0, 0, -1, 1); return; } vTint = look.rgb; vCut = look.a < .9 ? 1. : 0.; vP = position; vN = normal; vC = color; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1); }`;

/** For the shadow maps: position only, hidden buildings left out. */
export const MODEL_DEPTH_VERT = `precision highp float; in vec3 position; in float aB; uniform mat4 viewMatrix, projectionMatrix; uniform sampler2D tLook;
void main() { gl_Position = texelFetch(tLook, ivec2(int(aB), 0), 0).a < .5 ? vec4(0, 0, -1, 1) : projectionMatrix * viewMatrix * vec4(position, 1); }`;

export const MODEL = HEAD + LIGHT + PHOTO + ROOM + /* glsl */ `
in vec3 vP, vN, vC; in vec2 vUv; flat in vec3 vTint; flat in float vCut; flat in vec4 vStand; out vec4 o;
uniform sampler2D tMap, tNrm, tMr; uniform vec2 uPlain; uniform vec3 uCol, uMat; // uMat: roughness, metalness, kind (1 glass, 2 the trim sheet, 3 a roof)
uniform sampler2D tLean; uniform vec4 uLean; // the app's scripts/fit_roof_lean.py: how far a roof lies from its place in the photo, per metre above the ground; uLean: scale, offset from city metres to its uv
vec3 roofPhoto(vec3 px, vec3 py) {
  vec2 k = (texture(tLean, vP.xy * uLean.xy + uLean.zw).rg - .5) * 1.28;
  return photo(vP.xy + (vP.z - texture(tHI, mapUv(vP.xy, uVI.y)).r) * vec2(k.x, -k.y), px.xy, py.xy);
}
// the app's open buildings (viewer/src/campus/plan/cut.ts), same formula: each column ends just over the topmost floor shown there
uniform sampler2D tCut; uniform vec4 uCutRect; uniform float uCutAll; uniform mat4 uCutTo; // world y of those floors, their map's place in the app's metres, where a building ends off its plan, city metres to the app's
float cutTop(vec2 xz) { return texture(tCut, (xz - uCutRect.xy) / uCutRect.zw).r; }
bool cutOff() {
  vec3 p = (uCutTo * vec4(vP, 1)).xyz; float here = cutTop(p.xz), top = here; bool on = here > -999.;
  if (!on || abs(vN.z) < .5) for (int i = 0; i < (on ? 8 : 16); i++) { float a = float(i) * .785398; top = max(top, cutTop(p.xz + (i < 8 ? .7 : 2.) * vec2(cos(a), sin(a)))); }
  return p.y > (on && top < here + 1. ? here - .25 : top > -999. ? top + 1.2 : uCutAll);
}
void main() {
  if (vCut > .5 && cutOff()) discard;
  vec3 px = dFdx(vP), py = dFdy(vP), V = uCam - vP, Ng = normalize(vN); float d = length(V); V /= d; if (dot(Ng, V) < 0.) Ng = -Ng;
  vec2 dx = dFdx(vUv), dy = dFdy(vUv); vec3 base = texture(tMap, vUv).rgb * uCol * vC, N = Ng, inside = vec3(0), lamp = vec3(0);
  float rough = uMat.x, metal = uMat.y, glass = uMat.z == 1. ? 1. : 0.; bool roof = uMat.z == 3. && Ng.z > .5;
  if (uMat.z == 2.) {
    vec4 mr = texture(tMr, vUv); rough *= mr.g; metal *= mr.b; glass = smoothstep(.32, .14, rough);
    bool mem = vUv.y > .3828 && vUv.y < .4141, grv = vUv.y > .9844; // roof rows of the sheet are stretched over the whole roof: plain colour instead, as in the app
    if (Ng.z > .9 && (mem || grv)) { base = (mem ? vec3(.631, .644, .644) : vec3(.287, .27, .238)) * (.8 + .4 * fbm(vP * .8)) * vC; rough = .9; metal = 0.; glass = 0.; roof = true; }
  }
  if (uPlain.x > 0.) { base = vec3(.8); rough = 1.; metal = glass = 0.; }
  vec3 n = texture(tNrm, vUv).xyz * 2. - 1., T = cross(py, Ng) * dx.x + cross(Ng, px) * dy.x, B = cross(py, Ng) * dx.y + cross(Ng, px) * dy.y;
  float k = max(dot(T, T), dot(B, B)); if (k > 0.) N = normalize((T * n.x + B * n.y) / sqrt(k) * .8 + Ng * max(n.z, .2)); if (dot(N, V) < 0.) N = Ng;
  if (glass < .5) base *= .84 + .30 * fbm(vP * .12 * vec3(1, 1, .6)); // weathering
  if (roof && uPlain.x == 0.) base = roofPhoto(px, py);
  float white = snowAt(vP, Ng.z, 1.); if (white > 0.) { base = mix(base, SNOW, white); rough = mix(rough, .9, white); metal *= 1. - white; glass *= 1. - white; }
  base *= vTint;
  float sv, op; vec3 amb = ambient(vP, Ng, sv, op); float f0 = .04;
  if (glass > 0.) {
    vec3 S = normalize(cross(vec3(0, 0, 1), Ng) + 1e-5); f0 = mix(.04, .09, glass); metal *= 1. - glass; rough = mix(rough, .06, glass); base *= mix(1., .6, glass); base = mix(base, vec3(lum(base)), .6 * glass); // the pane is nearly neutral: the blue comes from the sky it mirrors
    float near = smoothstep(900., 350., d) * step(abs(Ng.z), .5) * glass; lamp = lamplit(vP - vStand.xyz, Ng, V, vStand.w) * glass;
    if (near > 0.) { // rooms behind the pane, on a world grid: the models do not say where their rooms are
      vec2 q = vec2(dot(vP, S) / 6., vP.z / 4.); float s = hash13(vec3(floor(q), floor(dot(vP, Ng) * .2)));
      inside = room(q, vec2(6., 4.), vec3(dot(-V, S), -V.z, max(dot(V, Ng), .05)), s, .55) * mix(vec3(.5), uCol / max(lum(uCol), .02) * .5, .3) * near * .6;
    }
  }
  float nl = max(dot(N, SUN), 0.), sh = dot(Ng, SUN) > 0. ? sunShadow(vP, Ng, 1.) : 0., nv = max(dot(N, V), 0.), f = fresnel(f0, nv) * (1. - rough * .7);
  vec3 F = mix(vec3(f), base, metal), R = reflect(-V, N), A = base * (1. - metal) * amb + inside * (amb * .9 + SUNE / PI * sh * .10), D = base * (1. - metal) * SUNE / PI * nl * sh;
  if (glass > .01 && d < 4000.) A = A * (1. - f * glass) + F * glass * mirror(vP, R, 0., op);
  else A += F * mix(amb, sky(vec3(R.xy, abs(R.z)), 4.) * op, metal * .6 + .2) * .8;
  D += SUNE * sh * F * min(ggx(N, V, SUN, max(rough, .10)), 60.) + lamp + base * (1. - metal) * street(vP, N);
  vec3 t = A + D; o = vec4(haze(t, d), 4. + clamp(lum(A) / max(lum(t), 1e-5), 0., 1.) * (1. - glass)); // 4: a campus building, for the app's map modes (post.js)
}`;
