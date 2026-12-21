// The colour that tells one building's inside from the next: signs, door heads and the you-are-here line share it. Illustrative, not the real paint.
const HUES = ["#b82a38", "#1f6f8b", "#2f7d4f", "#8a4fa3", "#b8651b", "#2b5fa8", "#a3324f", "#4d7a1f"];

/** The accent of a building ("MS"), dark enough for white text on it. */
export function accent(building: string) {
  let n = 0;
  for (const c of building) n = (n * 31 + c.charCodeAt(0)) % 997;
  return HUES[n % HUES.length];
}
