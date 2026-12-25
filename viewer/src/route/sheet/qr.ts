// A QR code (ISO/IEC 18004) of a short link: bytes, error level M (15% may be lost, as paper folds and stains), versions 1 to 6. Pure.
// shortcut: 106 bytes at most, add versions 7 and up (a version field, blocks of two sizes) once a link is longer

/** Per version: code words of data and of error correction in each block, and the blocks. */
const SIZES = [[16, 10, 1], [28, 16, 1], [44, 26, 1], [32, 18, 2], [43, 24, 2], [27, 16, 4]];

const EXP: number[] = [], LOG: number[] = [];
for (let i = 0, x = 1; i < 255; i++, x = (x << 1) ^ (x > 127 ? 0x11d : 0)) (EXP[i] = x), (LOG[x] = i);
const times = (a: number, b: number) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

/** The n Reed-Solomon code words of data. */
function correction(data: number[], n: number): number[] {
  let gen = [1]; // the product of (x - 2^i), highest power first
  for (let i = 0; i < n; i++) gen = [...gen, 0].map((g, k) => g ^ times(gen[k - 1] ?? 0, EXP[i]));
  const rest = [...data, ...Array<number>(n).fill(0)];
  data.forEach((_, i) => { const lead = rest[i]; gen.forEach((g, k) => (rest[i + k] ^= times(g, lead))); });
  return rest.slice(data.length);
}

/** Every code word in the order drawn: the blocks' data dealt out in turn, then their correction. */
function words(bytes: Uint8Array, [size, extra, blocks]: number[]): number[] {
  const bits = [4, bytes.length, ...bytes].map((n, i) => n.toString(2).padStart(i ? 8 : 4, "0")).join("") + "0000"; // 4: bytes follow
  const all = bits.match(/.{8}/g)!.map((b) => parseInt(b, 2));
  for (let k = 0; all.length < size * blocks; k++) all.push(k % 2 ? 0x11 : 0xec);
  const data = Array.from({ length: blocks }, (_, b) => all.slice(b * size, (b + 1) * size)), ecc = data.map((d) => correction(d, extra));
  const deal = (xs: number[][]) => xs[0].flatMap((_, i) => xs.map((x) => x[i]));
  return [...deal(data), ...deal(ecc)];
}

const MASKS: ((y: number, x: number) => boolean)[] = [
  (y, x) => (y + x) % 2 === 0, (y) => y % 2 === 0, (_, x) => x % 3 === 0, (y, x) => (y + x) % 3 === 0, (y, x) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0,
  (y, x) => ((y * x) % 2) + ((y * x) % 3) === 0, (y, x) => (((y * x) % 2) + ((y * x) % 3)) % 2 === 0, (y, x) => (((y + x) % 2) + ((y * x) % 3)) % 2 === 0,
];

/** The marks every code of the version has: true dark, false light, undefined where data goes. */
function marks(version: number, mask: number): (boolean | undefined)[][] {
  const n = 17 + 4 * version, m: (boolean | undefined)[][] = Array.from({ length: n }, () => Array(n).fill(undefined));
  /** Squares within squares about (y, x), dark but for the rings in `light`. */
  const target = (y: number, x: number, r: number, light: number[]) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (m[y + dy] && x + dx >= 0 && x + dx < n) m[y + dy][x + dx] = !light.includes(Math.max(Math.abs(dy), Math.abs(dx)));
  };
  for (let i = 8; i < n - 8; i++) m[6][i] = m[i][6] = i % 2 === 0;
  for (const [y, x] of [[3, 3], [3, n - 4], [n - 4, 3]]) target(y, x, 4, [2, 4]);
  if (version > 1) target(n - 7, n - 7, 2, [1]);
  let rest = mask << 10; // level M is 00
  for (let i = 14; i > 9; i--) if (rest & (1 << i)) rest ^= 0x537 << (i - 10);
  const format = ((mask << 10) | rest) ^ 0x5412;
  for (let i = 0; i < 15; i++) {
    const on = !!(format & (1 << i));
    m[i < 6 ? i : i < 8 ? i + 1 : n - 15 + i][8] = on;
    m[8][i < 8 ? n - 1 - i : i < 9 ? 7 : 14 - i] = on;
  }
  m[n - 8][8] = true;
  return m;
}

/** How hard a code is to read, by the standard's four rules: long runs, 2x2 blocks, what looks like a corner, and too much of one shade. */
function penalty(m: boolean[][]): number {
  const n = m.length, lines = [...m, ...m.map((_, x) => m.map((r) => r[x]))].map((r) => r.map(Number).join(""));
  let p = 0;
  for (const l of lines) {
    for (const [run] of l.matchAll(/0{5,}|1{5,}/g)) p += run.length - 2;
    p += 40 * [...l.matchAll(/(?=10111010000|00001011101)/g)].length;
  }
  for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) if (m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) p += 3;
  return p + 10 * Math.floor(Math.abs((20 * m.flat().filter(Boolean).length) / (n * n) - 10));
}

/** The code's squares by row, dark ones true, with no margin round it (it needs 4 squares of white); null for a text too long. */
export function qr(text: string, mask?: number): boolean[][] | null {
  const bytes = new TextEncoder().encode(text), v = SIZES.findIndex(([size, , blocks]) => bytes.length + 2 <= size * blocks) + 1;
  if (!v) return null;
  if (mask === undefined) return MASKS.map((_, k) => qr(text, k)!).reduce((a, b) => (penalty(b) < penalty(a) ? b : a));
  const m = marks(v, mask), n = m.length, bits = words(bytes, SIZES[v - 1]).flatMap((w) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => !!(w & (1 << i))));
  let k = 0;
  // two columns at a time from the right, up then down, past the dotted column
  for (let right = n - 1, up = true; right > 0; right -= right === 8 ? 3 : 2, up = !up)
    for (let i = 0; i < n; i++) for (const x of [right, right - 1]) {
      const y = up ? n - 1 - i : i;
      if (m[y][x] === undefined) m[y][x] = (bits[k++] ?? false) !== MASKS[mask](y, x);
    }
  return m as boolean[][];
}
