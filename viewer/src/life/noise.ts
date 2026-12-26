// Tiling value noise for the life/ shaders (snow patches, cloud shadows, bare crowns), made once on the CPU. No three.js.

/** Repeatable 0..1 random from an integer seed (mulberry32). */
export function rand(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** n x n fractal value noise, 0..1, that tiles: octaves of smooth lattice noise at 4, 8, 16 and 32 cells across, halving in weight. */
export function fbm(n: number, seed = 1) {
  const r = rand(seed), out = new Float32Array(n * n);
  let total = 0;
  for (let f = 4, w = 1; f <= 32; f *= 2, w /= 2) {
    const lat = Float32Array.from({ length: f * f }, r);
    const at = (i: number, j: number) => lat[(j % f) * f + (i % f)]; // wraps, so the tile repeats seamlessly
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x * f) / n, v = (y * f) / n, i = Math.floor(u), j = Math.floor(v);
        const s = (u - i) ** 2 * (3 - 2 * (u - i)), t = (v - j) ** 2 * (3 - 2 * (v - j));
        const a = at(i, j) + (at(i + 1, j) - at(i, j)) * s, b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * s;
        out[y * n + x] += w * (a + (b - a) * t);
      }
    total += w;
  }
  return out.map((v) => v / total);
}

/** The value a share q (0..1) of the samples lie under. */
export function quantile(a: ArrayLike<number>, q: number) {
  const s = Float32Array.from(a).sort();
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
}
