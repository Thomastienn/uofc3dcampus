// Surveyed paving patterns (local/streetscape/survey.json: Apple Look Around 2025 and Esri aerials, viewed only). osmGround.ts bakes
// each area as one fill in a key colour; the ground shader (look.ts) swaps the key for the pattern in world space, so a pattern costs
// no extra draw call and only its outline in triangles. Contrast is kept low and strips fade to their mean colour once thinner than
// a few pixels, so from above they read as paving, not as crosswalk paint.
// With the aerial on (medium, high) each area draws its mean tone instead, and the aerial shows the real paving over it.
import type { Color } from "../../../../schema/floorplan";

type LatLon = [number, number];
export interface Paving {
  name: string;
  /** outer ring then holes, or a centre line with its width (m) */
  rings?: LatLon[][];
  line?: LatLon[];
  width?: number;
  /** strips: units in random tones, broken into segments; bands: two tones alternating */
  look: "strips" | "bands";
  /** compass bearing of the stripes' long axis (degrees); "across" = at right angles to the line */
  bearing: number | "across" | "along";
  /** strips: strip width; bands: period (m) */
  unit: number;
  /** strips: mean segment length (m, 0 = unbroken); bands: light share of the period */
  seg: number;
  /** strips: share of the first (light) tone; the rest is split between the others */
  share?: number;
  /** sRGB hex sampled from the refs: light first */
  tones: number[];
}

const SWANN = [0xbebeab, 0x9a9b94]; // Swann Mall walk bands, light 1.2 m / dark 0.5 m (dark lifted from 0x888983 so it does not read as paint)
const ENG = [0xcbced0, 0xa4a7ab]; // Engineering NE walk, sunlit (dark lifted from 0x94979c)

export const PAVINGS: Paving[] = [
  { name: "MacEwan Hall south plaza", look: "strips", bearing: 67, unit: 0.75, seg: 6, share: 0.34, tones: [0xd6d6d4, 0xbdbfc2, 0xadafb3], // sunlit
    rings: [[[51.078278, -114.130361], [51.078433, -114.130249], [51.078477, -114.129524], [51.078438, -114.129431], [51.078233, -114.12984],
      [51.078105, -114.129673], [51.078187, -114.129286], [51.078128, -114.129286], [51.077941, -114.129673], [51.077999, -114.129933],
      [51.078058, -114.1301], [51.077964, -114.130417], [51.077894, -114.130714], [51.077999, -114.130714], [51.078081, -114.130435],
      [51.078163, -114.130268]],
    [[51.078269, -114.130045], [51.078374, -114.130026], [51.078438, -114.129877], [51.078421, -114.129728], [51.078315, -114.129728],
      [51.078257, -114.12984], [51.078239, -114.12997]]] },
  { name: "EEEL shared street", look: "strips", bearing: 90, unit: 0.6, seg: 8, share: 0.4, tones: [0xc3c4bd, 0xa5a79d, 0x8a887e],
    rings: [[[51.080829, -114.130319], [51.080829, -114.129207], [51.080737, -114.129207], [51.080725, -114.129464], [51.080719, -114.129584],
      [51.08065, -114.129584], [51.080644, -114.129464], [51.080546, -114.129464], [51.080546, -114.13042], [51.08065, -114.13042],
      [51.08065, -114.130227], [51.080719, -114.130227], [51.080731, -114.130319]]] },
  { name: "EEEL south forecourt", look: "bands", bearing: 30, unit: 2, seg: 0.5, tones: [0xc9c9ba, 0x8a8986],
    rings: [[[51.08088, -114.13025], [51.08088, -114.1294], [51.08083, -114.1294], [51.08083, -114.13025]]] },
  { name: "Engineering NE walk", look: "strips", bearing: 90, unit: 0.6, seg: 0, share: 0.5, tones: ENG,
    rings: [[[51.080942, -114.131514], [51.080942, -114.131048], [51.080888, -114.130762], [51.080852, -114.130762], [51.080816, -114.131048],
      [51.080816, -114.131514]]] },
  { name: "Engineering diagonal walk to EEEL", look: "bands", bearing: "across", unit: 1.3, seg: 0.8 / 1.3, tones: ENG, width: 6,
    line: [[51.080918, -114.131143], [51.081002, -114.131029], [51.08111, -114.130914]] },
  { name: "Engineering south court", look: "strips", bearing: 0, unit: 0.5, seg: 2.5, share: 0.75, tones: [0xd0caba, 0x948e80],
    rings: [[[51.079965, -114.132142], [51.079965, -114.1317], [51.079335, -114.1317], [51.079335, -114.13205], [51.079566, -114.132058],
      [51.079619, -114.132133]]] },
  { name: "Kinesiology approach walk", look: "bands", bearing: "along", unit: 1, seg: 0.5, tones: [0xefe6d2, 0xcdccc7], width: 4,
    line: [[51.07742, -114.13215], [51.0774, -114.1314]] },
  { name: "Swann Mall walk", look: "bands", bearing: "across", unit: 1.7, seg: 1.2 / 1.7, tones: SWANN, width: 6,
    line: [[51.077959, -114.128393], [51.077682, -114.128113], [51.077449, -114.127928], [51.077337, -114.127795]] },
  { name: "walk SW of Science A", look: "bands", bearing: "across", unit: 1.7, seg: 1.2 / 1.7, tones: SWANN, width: 4, // aerial only
    line: [[51.078807, -114.129201], [51.078653, -114.128911], [51.07847, -114.128621]] },
  { name: "walk N of MacKimmie", look: "bands", bearing: "across", unit: 1.7, seg: 1.2 / 1.7, tones: SWANN, width: 7, // aerial only
    line: [[51.07836, -114.128844], [51.078512, -114.128353], [51.078611, -114.128107], [51.078709, -114.127795]] },
];

const RAD = Math.PI / 180;
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const linearHex = (hex: number) => [hex >> 16, (hex >> 8) & 255, hex & 255].map((v) => toLinear(v / 255));

/** Fill colour (sRGB, as Batch.fill takes it) of area i: linear bytes (1, 2, i + 1), a near-black no map fill uses. */
export const pavingKey = (i: number): Color => [1, 2, i + 1].map((v) => toSrgb(v / 255)) as Color;

/** Compass bearing of the stripes' long axis: as given, or along / across the centre line from its first to last point. */
export function stripeBearing(p: Paving): number {
  if (typeof p.bearing === "number") return p.bearing;
  const [a, b] = [p.line![0], p.line![p.line!.length - 1]];
  const walk = Math.atan2((b[1] - a[1]) * Math.cos(a[0] * RAD), b[0] - a[0]) / RAD;
  return p.bearing === "along" ? walk : walk + 90;
}

/** Shader uniform: 4 vec4 per area: (stripe axis x, z in world space, unit, seg), (tone 0, look), (tone 1, share), (tone 2, 0). */
export const PAVING_UNIFORM = PAVINGS.flatMap((p) => {
  const b = stripeBearing(p) * RAD, [t0, t1, t2 = t1] = p.tones.map(linearHex);
  return [Math.sin(b), -Math.cos(b), p.unit, p.seg, ...t0, p.look === "bands" ? 1 : 0, ...t1, p.share ?? 1, ...t2, 0];
});

/** GLSL for the ground's fragment shader: declarations, and the swap after <color_fragment> (needs vXZ, the world x, z). */
export const PAVING_GLSL = {
  decl: `uniform vec4 pav[${PAVINGS.length * 4}];
    uniform float pavPlain; // 1: mean tone only
    float pavHash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }`,
  body: `#ifdef USE_COLOR
    {
      vec3 k = vColor.rgb * 255.0; // vec4 when the batch carries alpha
      int i = int(k.b + 0.5) - 1;
      if (abs(k.r - 1.0) < 0.4 && abs(k.g - 2.0) < 0.4 && i >= 0 && i < ${PAVINGS.length}) {
        vec4 a = pav[i * 4], t0 = pav[i * 4 + 1], t1 = pav[i * 4 + 2], t2 = pav[i * 4 + 3];
        float u = dot(vXZ, a.xy), v = dot(vXZ, vec2(-a.y, a.x)); // along and across the stripes
        vec3 c, mean;
        if (t0.w < 0.5) { // strips: tone per segment, segment length varies per strip
          float s = floor(v / a.z);
          float seg = a.w > 0.0 ? floor(u / (a.w * (0.5 + pavHash(vec2(s, 7.0)))) + pavHash(vec2(s, 3.0))) : 0.0;
          float h = pavHash(vec2(s, seg));
          c = h < t1.w ? t0.rgb : h < 0.5 + 0.5 * t1.w ? t1.rgb : t2.rgb;
          mean = t0.rgb * t1.w + (t1.rgb + t2.rgb) * 0.5 * (1.0 - t1.w);
        } else { // bands
          c = fract(v / a.z) < a.w ? t0.rgb : t1.rgb;
          mean = mix(t1.rgb, t0.rgb, a.w);
        }
        diffuseColor.rgb = mix(c, mean, max(pavPlain, smoothstep(0.15, 0.4, length(fwidth(vXZ)) / a.z)));
      }
    }
    #endif`,
};
