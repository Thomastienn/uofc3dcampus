// What wet ground and water mirror on High besides the sky: the last frame's own picture, read along the mirrored ray (screen-space
// reflections: https://sugulee.wordpress.com/2021/01/16/performance-optimizations-for-screen-space-reflections-technique-part-1-linear-tracing-method/).
// That copy (screenMirror.ts) is half as wide and high, as light instead of screen colours, the distance from the eye in its alpha; its mips give the long
// soft streaks lamps draw on rough wet asphalt (https://seblagarde.wordpress.com/2012/12/10/observe-rainy-world/).
import * as THREE from "three";

/** Along a ray: a still pool's, and a rough film's, which is blurred after. */
const STEPS = { still: 18, rough: 9 };
/** m of a ray that counts, far enough to be a direction on screen. */
const LONG = 3000;

export const none = new THREE.DataTexture(new Uint8Array(4), 1, 1);
none.needsUpdate = true;
export const screenU = {
  cfScreen: { value: none as THREE.Texture },
  /** World to the last frame's clip space. */
  cfScreenAt: { value: new THREE.Matrix4() },
  /** 0: there is no last frame; else a number that turns the steps from frame to frame. */
  cfScreenOn: { value: 0 },
};

export const SCREEN_GLSL = `
uniform highp sampler2D cfScreen;
uniform highp mat4 cfScreenAt;
uniform float cfScreenOn;
/** The light that comes to p along r off the last frame, and how much of it is known (a); rough: 0 a still pool, 1 a wet road. */
vec4 cfScreenSeen(vec3 p, vec3 r, float rough) {
  if (cfScreenOn == 0.0) return vec4(0.0);
  vec4 a = cfScreenAt * vec4(p, 1.0), b = cfScreenAt * vec4(p + r * ${LONG.toFixed(1)}, 1.0);
  if (a.w < 0.05) return vec4(0.0);
  if (b.w < 0.1) b = mix(a, b, (a.w - 0.1) / (a.w - b.w)); // it comes past the eye
  vec2 from = a.xy / a.w * 0.5 + 0.5, way = b.xy / b.w * 0.5 + 0.5 - from, room = (step(0.0, way) - from) / (way + (1.0 - step(1e-6, abs(way))) * 1e-6);
  float end = clamp(min(room.x, room.y), 0.0, 1.0), at = end, was = 0.0, zWas = a.w;
  float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * cfScreenOn, vec2(0.06711056, 0.00583715))));
  vec2 size = vec2(textureSize(cfScreen, 0));
  float coarse = 1.5 / (max(cameraPosition.y - p.y, 0.5) * size.y); // m a texel of flat ground is long, over z squared: the ray must not hit the ground it left
  int steps = rough > 0.5 ? ${STEPS.rough} : ${STEPS.still};
  for (int i = 0; i < steps; i++) {
    float k = (float(i) + turn) / float(steps), s = end * k * sqrt(k), z = 1.0 / mix(1.0 / a.w, 1.0 / b.w, s), over = z - texelFetch(cfScreen, ivec2((from + way * s) * size), 0).a;
    float low = 0.004 * z + coarse * z * z;
    if (over > low && over < low + 0.6 + 0.05 * z + abs(z - zWas)) {
      for (int j = 0; j < 4; j++) { // back to where it went in
        float m = 0.5 * (was + s);
        if (1.0 / mix(1.0 / a.w, 1.0 / b.w, m) > texelFetch(cfScreen, ivec2((from + way * m) * size), 0).a) s = m; else was = m;
      }
      at = s;
      break;
    }
    was = s; zWas = z;
  }
  vec2 uv = from + way * at;
  // past the edge of the picture nothing is known: it fades out before
  float known = smoothstep(0.0, 0.06, min(uv.x, 1.0 - uv.x)) * smoothstep(1.0, 0.88, uv.y);
  if (known <= 0.0) return vec4(0.0);
  float lod = 3.6 * rough;
  vec3 c = textureLod(cfScreen, uv, lod).rgb;
  if (rough > 0.05) { // grains lean toward the eye and away: what stands over the ground is drawn out along the view
    float sum = 1.0;
    for (int i = 1; i < 4; i++) {
      float e = 1.7 * (float(i) - 0.5 + 0.5 * turn), w = exp(-0.11 * e * e);
      c += w * (textureLod(cfScreen, uv + vec2(0.0, 0.03 * rough * e), lod).rgb + textureLod(cfScreen, uv - vec2(0.0, 0.03 * rough * e), lod).rgb);
      sum += 2.0 * w;
    }
    c /= sum;
  }
  return vec4(c, known);
}`;
