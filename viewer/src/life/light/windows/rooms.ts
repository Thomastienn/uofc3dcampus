// The room behind a pane, on High, drawn in the shader: the eye's ray goes on into a box as wide as the room and as high as the storey
// (spaces.ts), and what it meets there shows, so desks, ceiling lights and the back wall shift as the eye moves. Dark by day, lit at night.

/** At dusk the rooms light up one by one, from when the sun is about 2 degrees up to when it is 5 under; by dawn they go out the same way. */
export const SWITCH = `
/** How lit a room is, 0..1, by its own number h, 0..1. */
float cfSwitched(float h, float night) { return smoothstep(-0.01, 0.01, night - mix(0.3, 0.95, h)); }
/** The share of all rooms that are lit. */
float cfAwake(float night) { return clamp((night - 0.3) / 0.65, 0.0, 1.0); }`;

export const ROOM = `${SWITCH}
float cfH(vec2 c) { return lifeTileHash(c + 0.5); }
float cfRoomLit(vec2 id, float night) { return cfSwitched(cfH(id * 255.0 + 151.0), night); }
/** How much of a pixel px wide is inside an edge at distance d (positive: inside). */
float cfAA(float d, float px) { return clamp(d / max(px, 1e-4) + 0.5, 0.0, 1.0); }
/** What shows behind the glass: glow, the light that comes back out by itself, and sunny, the colour the sun lights as it does the glass.
 *  f, S: the place on the room's front and its size, m; r: the eye's ray, right, up and in; s: toward the sun, the same way;
 *  id: the room's and the storey's number, 0..1; px: a pixel's size at the glass, m; sky: skylight coming in; night: 0..1. */
void cfRoom(vec2 f, vec2 S, vec3 r, vec3 s, vec2 id, float px, vec3 sky, float night, out vec3 glow, out vec3 sunny) {
  float a = cfH(id * 255.0), b = cfH(id.yx * 255.0 + 41.0), c = cfH(id * 255.0 + 97.0);
  float deep = 4.5 + 4.0 * a, top = S.y - 0.45;
  // most of a storey goes together at night; by day half the lights are on, and hardly show
  float busy = smoothstep(0.25, 0.75, id.y), on = a < mix(0.45, 0.95, busy) ? mix(0.62, 0.85, busy) + 0.15 * b : a > 0.96 ? 0.08 : 0.3;
  vec3 lamp = mix(vec3(1.0, 0.6, 0.26), vec3(1.0, 0.76, 0.46), 0.3 + 0.7 * b) * on * 1.9 * cfRoomLit(id, night) + vec3(1.0, 0.93, 0.8) * step(0.45, c) * 0.16 * (1.0 - night);
  r.z = max(r.z, 0.04);
  vec3 inv = 1.0 / max(abs(r), 1e-4);
  vec3 far = vec3(r.x > 0.0 ? S.x - f.x : f.x, r.y > 0.0 ? max(top - f.y, 0.0) : max(f.y - 0.1, 0.0), deep) * inv;
  float t = min(far.x, min(far.y, far.z));
  vec3 h = vec3(f, 0.0) + r * t, col;
  float w = px * (1.0 + t * 0.12) * 1.5, lum = 0.55, shine = 0.0, sunk = 0.2;
  vec3 paint = mix(vec3(0.62, 0.6, 0.56), c < 0.25 ? vec3(0.3, 0.4, 0.46) : c < 0.4 ? vec3(0.55, 0.36, 0.22) : vec3(0.66, 0.65, 0.62), 0.8);
  if (t == far.y) {
    if (r.y > 0.0) { // the ceiling and its light panels
      vec2 q = vec2(mod(h.x - 0.5 * S.x + 1.2, 2.4) - 1.2, mod(h.z + 0.4, 2.0) - 1.0);
      shine = cfAA(0.6 - abs(q.x), w) * cfAA(0.16 - abs(q.y), w);
      col = vec3(0.7);
      lum = 0.7;
    } else col = mix(vec3(0.1, 0.1, 0.11), vec3(0.24, 0.17, 0.11), step(0.6, b)), lum = 0.7;
  } else if (t == far.x) col = vec3(0.6, 0.59, 0.56), lum = 0.5;
  else { // the back wall: a door, a board or shelves
    col = paint;
    float door = abs(h.x - S.x * (0.2 + 0.6 * b)), board = abs(h.x - S.x * (0.75 - 0.5 * b));
    col = mix(col, vec3(0.16, 0.1, 0.06), cfAA(0.48 - door, w) * cfAA(2.15 - h.y, w));
    col = mix(col, a < 0.5 ? vec3(0.85) : vec3(0.08, 0.1, 0.12), cfAA(0.9 - board, w) * cfAA(0.55 - abs(h.y - 1.6), w) * step(1.6, S.x * 0.3));
  }
  // desks, screens, chair backs and shelves stand in two rows
  for (int i = 0; i < 2; i++) {
    float z = i == 0 ? 0.7 + 0.9 * b : 2.9 + 1.2 * a, tz = z * inv.z;
    if (tz > t) break;
    vec2 q = f + r.xy * tz;
    if (q.y > 2.2 || q.x < 0.0 || q.x > S.x) continue;
    float cell = floor(q.x / 1.5), k = cfH(vec2(cell + float(i) * 31.0, id.x * 255.0)), x = q.x - (cell + 0.5) * 1.5, m = px * (1.0 + tz * 0.12) * 1.5;
    float desk = cfAA(0.74 - q.y, m) * max(cfAA(q.y - 0.7, m), max(cfAA(0.03 - abs(abs(x) - 0.62), m), 0.75 * cfAA(q.y - 0.3, m))) * step(0.22, k); // its top, legs and front
    float screen = cfAA(0.27 - abs(x - 0.25 * (k - 0.5)), m) * cfAA(0.17 - abs(q.y - 1.0), m) * step(0.4, k);
    float chair = cfAA(0.23 - abs(x + 0.3 * (k - 0.4)), m) * cfAA(0.95 - q.y, m) * cfAA(q.y - 0.42, m) * step(0.5, fract(k * 7.0));
    float shelf = cfAA(0.55 - abs(x), m) * cfAA(1.1 + 0.9 * fract(k * 13.0) - q.y, m) * step(0.88, k) * float(i);
    float hit = max(max(desk, screen), max(chair, shelf));
    if (hit > 0.01) {
      vec3 thing = shelf > 0.5 ? vec3(0.2, 0.14, 0.09) : screen > 0.5 ? vec3(0.03, 0.035, 0.045) : chair > 0.5 ? vec3(0.07, 0.08, 0.1) : q.y > 0.69 ? vec3(0.26, 0.21, 0.15) : vec3(0.1, 0.09, 0.08);
      col = mix(col, thing, hit), shine *= 1.0 - hit;
      if (hit > 0.5) { h = vec3(q, z); lum = 0.5, sunk = 0.12; break; }
    }
  }
  float dim = 1.0 - 0.45 * h.z / deep; // corners and the far end take less light
  dim *= 0.6 + 0.4 * smoothstep(0.0, 0.5, min(min(h.x, S.x - h.x), top - h.y));
  glow = col * (sky * (0.36 * exp(-h.z / 1.8) + 0.04) + lamp * lum * dim) + lamp * shine * 1.7;
  // the sun reaches as far in as the head of the window lets it
  float back = h.z / max(s.z, 0.05);
  vec2 from = h.xy + s.xy * back;
  sunny = s.z > 0.05 ? col * sunk * cfAA(top - 0.4 - from.y, 0.1) * cfAA(from.y - 0.4, 0.1) * cfAA(min(from.x, S.x - from.x) - 0.1, 0.1) : vec3(0.0);
  // from afar a room is one even light, and a wall of them their mean, so nothing shimmers
  float afar = smoothstep(0.15, 0.6, px);
  glow = mix(glow, sky * 0.07 + mix(lamp * 0.42, vec3(1.0, 0.7, 0.38) * 0.55 * cfAwake(night), smoothstep(1.2, 4.0, px)), afar), sunny = mix(sunny, vec3(0.05), afar);
  // over the ceiling: the slab's edge
  float slab = cfAA(f.y - top, px);
  glow = mix(glow, sky * 0.05 + lamp * 0.05, slab), sunny *= 1.0 - slab;
}
/** How far down the blind of this pane hangs, m from the room's top; 0: it has none. Most of a room's hang alike. */
float cfBlind(vec2 id, float pane, float H) {
  float k = cfH(id * 255.0 + 13.0);
  if (k < 0.62 || pane < 0.12) return 0.0; // now and then one is up
  return 0.35 + H * (0.08 + 0.5 * fract(k * 29.0)) + (pane > 0.75 ? H * 0.8 * (pane - 0.7) : 0.0);
}`;
/** Frame colours by the bars the building has (cut.ts FRAMES): black, silver, bronze, white. */
export const FRAMES_GLSL = "vec3 cfFrames[4] = vec3[4](vec3(0.022, 0.023, 0.025), vec3(0.42, 0.43, 0.44), vec3(0.075, 0.055, 0.04), vec3(0.62, 0.62, 0.6));";
