// Looks of the food, drink, lounge and retail outlets: per-outlet colours and gear, from models/_interior/build_food.py
// and boxes tinted at runtime ("paint"). Pure, called by placeProps.ts. Layouts are illustrative; text only, no logos.
import type { Point } from "../../../schema/floorplan";
import type { Place } from "../map/places.ts";
import type { Frame } from "./placeProps.ts";

interface Opts { turn?: number; y?: number; w?: number; h?: number; d?: number; c?: string }
/** What placeProps.ts lends: put a model in a frame, hang the name header, and test a spot is clear of doors (and inside poly). */
export interface Kit {
  put(model: string, f: Frame, a: number, c: number, poly: Point[] | null, o?: Opts): boolean;
  header(p: Place, f: Frame, a: number, c: number, w: number): void;
  clear(f: Frame, a: number, c: number, poly?: Point[]): boolean;
}

/** Footprint [across, deep] of the build_food.py models, m. */
export const FOOD_SIZE: Record<string, [number, number]> = {
  sandwich: [0.7, 0.4], sushi: [0.7, 0.4], bakes: [0.7, 0.4], softserve: [0.7, 0.4],
  oven: [1.8, 0.65], drinks: [1.8, 0.65], juice: [1.8, 0.65], urns: [1.8, 0.65], wok: [1.8, 0.65], gyro: [1.8, 0.65], bar: [1.8, 0.65],
  booth: [1.9, 1.3], vending: [1, 0.8], pharmacy: [1.2, 0.55], atm_bank: [0.7, 0.65],
};

/** main: sign, counter front and backdrop; trim: stripes; back: back-line models, in turn; top: display on the counter. */
interface Style { main: string; trim: string; back?: string[]; top?: string }
const s = (main: string, trim: string, back?: string[], top?: string): Style => ({ main, trim, back, top });
/** First match on the place's name wins. */
const STYLES: [RegExp, Style][] = [
  [/carl/i, s("#b3122a", "#ffc72c", ["kitchen", "drinks"])],
  [/^a&w/i, s("#c75b12", "#5a3418", ["kitchen", "drinks"])],
  [/tim hortons/i, s("#a20a29", "#eadfca", ["urns", "coffee"], "bakes")],
  [/starbucks/i, s("#00704a", "#e8e2d4", ["coffee"], "pastry")],
  [/good earth/i, s("#4f5b2a", "#c9a36a", ["coffee"], "pastry")],
  [/subway/i, s("#00703c", "#f2b900", ["oven", "drinks"], "sandwich")],
  [/dairy queen/i, s("#c8102e", "#0063a6", ["drinks", "kitchen"], "softserve")],
  [/domino/i, s("#006491", "#e31837", ["oven", "drinks"], "bakes")],
  [/pizza|\bd\.o\.p|exchange/i, s("#8f2318", "#2e6b3a", ["oven", "drinks"], "bakes")],
  [/^opa/i, s("#1c5aa6", "#f4f4f2", ["gyro", "kitchen"], "sandwich")],
  [/sushi/i, s("#24262b", "#c8372d", ["wok", "drinks"], "sushi")],
  [/poke/i, s("#1f7a78", "#f08a5d", ["drinks", "kitchen"], "sushi")],
  [/true eats/i, s("#5c7f35", "#e9e3c9", ["kitchen", "drinks"], "sandwich")],
  [/jugo/i, s("#4a7f24", "#f28c28", ["juice"])],
  [/blendz|bubble|boba/i, s("#6a3d7c", "#f2b8c6", ["juice", "coffee"], "bakes")],
  [/chai/i, s("#14504c", "#e0a526", ["urns", "juice"], "bakes")],
  [/pretzel/i, s("#1f4e8c", "#d9a441", ["oven", "drinks"], "bakes")],
  [/cinnzeo|bake/i, s("#6b3f22", "#e8c07d", ["oven", "urns"], "bakes")],
  [/kobe/i, s("#5b1a1a", "#d9b145", ["wok", "kitchen"], "sandwich")],
  [/korean/i, s("#2b2b2e", "#d4492f", ["wok", "kitchen"], "sandwich")],
  [/dim sum/i, s("#8f1d1d", "#e6b84a", ["wok"], "sandwich")],
  [/noodle/i, s("#c2571a", "#2f2f2f", ["wok", "kitchen"], "sandwich")],
  [/lounge|the den/i, s("#2c2a29", "#b8863b", ["bar"])],
  [/book/i, s("#a6192e", "#ffcd00")],
  [/drug|pharm/i, s("#00796b", "#f4f4f2")],
  [/copied/i, s("#2b4c7e", "#d9dde2")],
  [/^stör/i, s("#c2451e", "#2f2f2f")],
  [/swim|sport/i, s("#0a6f96", "#d9eef5")],
  [/dopamine/i, s("#6f3fa0", "#f2d15c")],
  [/^bmo/i, s("#0075be", "#e31837")],
  [/^rbc/i, s("#005daa", "#ffd200")],
  [/^cibc/i, s("#8b1d41", "#d9b145")],
  [/^scotia/i, s("#c4122f", "#f4f4f2")],
  [/^td /i, s("#2a7a2a", "#f4f4f2")],
];
const styleFor = (name: string) => STYLES.find(([r]) => r.test(name))?.[1];
/** The outlet's main colour, if its name is listed (also the ground of its name sign). */
export const brandColour = (name: string) => styleFor(name)?.main;

const CAFE = s("#4a3326", "#d8c3a0", ["coffee"], "pastry");
const FOOD = s("#7a432b", "#e0c9a6", ["kitchen", "drinks"]);
const SHOP = s("#2f4858", "#c9d3d9");
const look = (p: Place) => styleFor(p.name) ?? (p.kind === "cafe" ? CAFE : p.kind === "food" ? FOOD : SHOP);

/** A box w x h x d, bottom at y, centred at (a, c) of the frame. */
const paint = (k: Kit, f: Frame, a: number, c: number, y: number, w: number, h: number, d: number, colour: string) =>
  void k.put("paint", f, a, c, null, { y, w, h, d, c: colour });

/** Brand panel and stripe on the front of a counter at (a, front). */
function counterFront(k: Kit, st: Style, f: Frame, a: number, front: number, w: number) {
  paint(k, f, a, front + 0.32, 0.1, w, 0.88, 0.02, st.main);
  paint(k, f, a, front + 0.335, 0.74, w, 0.08, 0.015, st.trim);
}

/** Put a model at the first depth from `from` toward `to` where it fits inside poly (rooms are not rectangles). */
function slide(k: Kit, model: string, f: Frame, a: number, from: number, to: number, poly: Point[] | null, o?: Opts) {
  const step = to > from ? 0.4 : -0.4;
  for (let c = from; (to - c) * step >= 0; c += step) if (k.put(model, f, a, c, poly, o)) return c;
  return null;
}

/** Counter outlet: back line at `back` (or as near as it fits), counter at `front`, both centred on a. */
export function outlet(k: Kit, p: Place, f: Frame, a: number, back: number, front: number, w: number, poly: Point[] | null) {
  const st = look(p), line = st.back ?? FOOD.back!, n = Math.max(1, Math.floor(w / 1.8));
  let at: number | null = null, placed = 0;
  for (let i = 0; i < n; i++) { // the outlet's main piece takes the first slot that fits
    const c = slide(k, line[placed % line.length], f, a + (i - (n - 1) / 2) * 1.8, back, front - 1.2, poly);
    if (c !== null) (at ??= c), placed++;
  }
  if (at === null) k.put(line[0], f, a, (at = back), null); // too tight a room: the main piece goes in regardless
  paint(k, f, a, at - 0.34, 0, w, 2.45, 0.02, st.main); // backdrop
  paint(k, f, a, at - 0.325, 1.72, w, 0.1, 0.015, st.trim);
  k.put("counter", f, a, front, null, { w });
  counterFront(k, st, f, a, front, w);
  k.put("register", f, a - w / 4, front, null, { y: 1.05, turn: Math.PI }); // screen toward the staff
  if (st.top) for (const u of w >= 3.6 ? [0.05 * w, 0.31 * w] : [Math.max(0.28, w / 4)]) k.put(st.top, f, a + u, front, null, { y: 1.05 });
  paint(k, f, a, front, 2.4, w, 0.05, 0.12, st.trim); // lip under the name fascia
  k.header(p, f, a, front, w);
}

/** Depth of the back line in a hall w wide at a, d deep: from the back wall inward, the first where back line and counter
 *  (`gap` apart) both stand inside the room and clear of doors. */
export function backDepth(k: Kit, f: Frame, a: number, w: number, d: number, gap: number, poly: Point[]) {
  for (let b = -d / 2 + 0.5; b <= 0; b += 0.4)
    if ([-1, 0, 1].every((s) => [b - 0.2, b + gap + 0.3].every((c) => k.clear(f, a + s * (w / 2 - 0.3), c, poly)))) return b;
  return -d / 2 + 0.5;
}

export const isLounge = (p: Place) => /lounge|the den/i.test(p.name);

/** A lounge: bar with stools on the back wall, vending machines beside it, booths along the sides, tables between. */
export function lounge(k: Kit, p: Place, f: Frame, a: number, w: number, d: number, poly: Point[]) {
  const bw = Math.min(5.4, w * 0.5), back = backDepth(k, f, a, bw, d, 1.5, poly), front = back + 1.5;
  outlet(k, p, f, a, back, front, bw, poly);
  for (let u = -bw / 2 + 0.45; u <= bw / 2 - 0.4; u += 0.8) {
    paint(k, f, a + u, front + 0.75, 0, 0.07, 0.72, 0.07, "#8e9295");
    paint(k, f, a + u, front + 0.75, 0.72, 0.36, 0.08, 0.36, look(p).trim);
  }
  for (const [side, colour] of [[-1, "#d8606a"], [1, "#6a9ad0"]] as const) slide(k, "vending", f, a + side * (bw / 2 + 0.9), back, front, poly, { c: colour });
  for (const side of [-1, 1])
    for (let c = front + 2.2; c <= d / 2 - 1.2; c += 2.3)
      for (let u = w / 2 - 0.8; u >= w / 2 - 3.2 && u > 2; u -= 0.8) // the outermost spot that fits
        if (k.clear(f, a + side * u, c) && k.put("booth", f, a + side * u, c, poly, { turn: Math.PI / 2, c: "#a0604a" })) break;
  let n = 0;
  for (let c = front + 2.4; c <= d / 2 - 1.5 && n < 12; c += 2.8)
    for (let u = -w / 2 + 3.4; u <= w / 2 - 3.4 && n < 12; u += 2.8) if (k.clear(f, a + u, c) && k.put("table", f, a + u, c, poly)) n++;
}

/** A shop in its slot of a room (w across, d deep): stock by trade, a counter in the shop's colour at the front. */
export function shop(k: Kit, p: Place, f: Frame, a: number, w: number, d: number, poly: Point[]) {
  const st = look(p), books = /book/i.test(p.name), copy = /copied/i.test(p.name);
  const stock = /swim|sport/i.test(p.name) ? ["rack"] : books ? ["bookshelf", "rack"] : /drug|pharm/i.test(p.name) ? ["pharmacy"] : ["shelf"];
  const rows = Math.max(1, Math.floor((w - 0.8) / 2));
  for (let r = 0; r < rows; r++) {
    const u = a + (r - (rows - 1) / 2) * 2;
    for (let c = -d / 2 + 1, i = 0; c <= d / 2 - (books ? 4 : 2.4); c += 1.35, i++) {
      if (!copy) k.put(stock[r % stock.length], f, u, c, poly, { turn: Math.PI / 2 });
      else if (i % 2 === 0 && k.clear(f, u, c, poly)) { // copier: body, scanner lid, paper tray
        paint(k, f, u, c, 0, 0.7, 0.95, 0.65, "#d9dde2");
        paint(k, f, u, c - 0.05, 0.95, 0.72, 0.16, 0.55, "#3a3d40");
        paint(k, f, u + 0.45, c, 0.65, 0.22, 0.05, 0.42, "#f4f4f2");
      }
    }
    if (books && k.clear(f, u, d / 2 - 2.6, poly)) { // display table with stacked books
      paint(k, f, u, d / 2 - 2.6, 0, 1.1, 0.75, 0.7, "#b98a5a");
      ["#a6192e", "#3f6c99", "#d9b145"].forEach((colour, i) => paint(k, f, u + (i - 1) * 0.34, d / 2 - 2.6, 0.75, 0.24, 0.1 + 0.05 * i, 0.32, colour));
    }
  }
  if (/^stör/i.test(p.name)) // drink fridges on the back wall
    for (const u of [-1.05, 0, 1.05]) k.put("vending", f, a + u, -d / 2 + 0.45, poly, { c: st.main });
  const cw = Math.min(1.8, w - 0.4);
  for (const u of [0, -2, 2, -4, 4].filter((u) => Math.abs(u) <= (w - cw) / 2)) {
    const front = slide(k, "counter", f, a + u, d / 2 - 1.1, 0, poly, { w: cw });
    if (front === null) continue;
    counterFront(k, st, f, a + u, front, cw);
    k.put("register", f, a + u, front, null, { y: 1.05, turn: Math.PI });
    break;
  }
  k.header(p, f, a, d / 2 - 0.5, Math.min(3, w - 0.3));
}
