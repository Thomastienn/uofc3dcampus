// Contrast spot by spot, for High's last pass (post.ts): each pixel against the brightness around it, so shade keeps its detail and
// pale paving, water and clouds do not burn out, as a curve over the whole picture would do.

/** How strong. */
export const POWER = 0.36;

/** vec3 spotContrast(c, map, uv, power): c, the colour at uv, set off from map around it, whose mip levels must be there. */
export const CONTRAST = `
const vec3 cfLuma = vec3(0.2126, 0.7152, 0.0722);
/** Stops from the brightness at uv to l, fading out where l is far brighter: sky beside a tree, or paving beside a car, would glow. */
float cfStops(float l, sampler2D map, vec2 uv, float level) {
  float d = log2((l + 0.02) / (dot(textureLod(map, uv, level).rgb, cfLuma) + 0.02));
  return d * exp(-d * d * (d > 0.0 ? 0.8 : 0.12));
}
vec3 spotContrast(vec3 c, sampler2D map, vec2 uv, float power) {
  vec2 size = vec2(textureSize(map, 0));
  float level = max(0.0, log2(size.y / 28.0)); // copies 28 pixels high, whatever the picture's size
  float l = dot(c, cfLuma), sum = cfStops(l, map, uv, level);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7854;
    vec2 at = vec2(cos(a) * size.y / size.x, sin(a)) * (i % 2 == 0 ? 0.045 : 0.09); // of the picture's height
    sum += cfStops(l, map, uv + at, level);
  }
  if (sum > 0.0) sum *= 1.0 - smoothstep(0.5, 0.85, l); // snow is near white already: lifted, it had a pale band along a dark trunk
  return min(c * exp2(clamp(sum / 9.0, -1.15, 0.85) * power), 1.0);
}`;
