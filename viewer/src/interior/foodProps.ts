// Looks of the food, drink, lounge and retail outlets: per-outlet colours and gear, from models/_interior/build_food.py
// and boxes tinted at runtime ("paint"). Pure, called by placeProps.ts. Only what certainly exists at an outlet is placed
// (positions approximate); evidence: docs/research/indoor-accuracy-food.md. Text only, no logos.
import type { Point } from "../../../schema/floorplan";
import type { Place } from "../map/places.ts";
import { bookstore } from "./bookstoreProps.ts";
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
  fridge: [0.75, 0.7], pharmacy: [1.2, 0.55], atm_bank: [0.7, 0.65], steam: [1.4, 0.6], bake_rack: [1.8, 0.5], bar_stool: [0.45, 0.45],
};

/** main: sign, counter front and backdrop; trim: stripes; back: back-line models, one each; top: display on the counter;
 * face: counter front, where it differs from main. */
interface Style { main: string; trim: string; back: string[]; top?: string; face?: string; curve?: boolean }
const s = (main: string, trim: string, back: string[] = [], top?: string, face?: string): Style => ({ main, trim, back, top, face });
/** Neutral greys, where no photo or brand colour backs another. */
const plain = (back?: string[], top?: string) => s("#54585a", "#c9ccce", back, top);
/** First match on "<name> @<building>" wins (brandColour: on the name alone). */
const STYLES: [RegExp, Style][] = [
  [/carl/i, s("#1e1e1e", "#ffc72c", ["kitchen", "drinks"])], // black fascia (MacHall photos)
  [/^a&w/i, s("#c75b12", "#5a3418", ["kitchen", "drinks"])],
  [/tim hortons/i, s("#a20a29", "#eadfca", ["urns", "coffee"], "bakes")],
  [/starbucks/i, s("#00704a", "#e8e2d4", ["coffee"], "pastry")],
  [/good earth.*@TFDL$/i, s("#c94a38", "#2b2b2b", ["coffee"], "pastry", "#c8955a")], // light wood counter (photo 2022)
  [/good earth.*@ICT$/i, { ...s("#c94a38", "#2b2b2b", ["coffee"], "pastry", "#4a2a1f"), curve: true }], // curved dark wood counter
  [/good earth/i, s("#c94a38", "#2b2b2b", ["coffee"], "pastry")],
  [/subway/i, s("#00703c", "#f2b900", ["drinks"], "sandwich")],
  [/dairy queen/i, s("#0063a6", "#c8102e", ["juice"], "softserve")], // blue (MacHall photos)
  [/domino/i, s("#006491", "#e31837", ["oven"])],
  [/pizza/i, plain(["oven"])],
  [/exchange/i, s("#2a8fb0", "#c9a878", [], undefined, "#b89466")], // blue tile wall, wood counter
  [/the market/i, s("#8a6a45", "#e8e4dc", ["coffee", "juice"], "pastry")],
  [/quick eats/i, s("#1f7478", "#d9c3a0")],
  [/korean/i, plain([], "steam")], // steam-table buffet, no griddle (MacHall photos)
  [/hot seat|noodle/i, plain(["kitchen"])],
  [/just chicken/i, plain(["kitchen", "drinks"])],
  [/^opa/i, plain(["gyro"])],
  [/sushi/i, plain([], "sushi")],
  [/jugo/i, s("#2f2f2f", "#f3ece0", ["juice"])],
  [/blendz/i, plain(["coffee", "juice"])],
  [/pretzel/i, plain(["oven"], "bakes")],
  [/cinnzeo/i, s("#ec9a1e", "#f4f1ea", ["coffee"], "pastry", "#9a4a22")], // yellow fascia and tile, wood counter, glass case (photo 2021)
  [/dim sum/i, plain(["wok"])],
  [/bake chef/i, plain(["bake_rack", "bake_rack"])], // two bakery cases (MacHall photos)
  [/kobe|poke|true eats/i, plain()], // equipment unconfirmed: counter and name only
  [/lounge|the den/i, s("#2c2a29", "#b8863b", ["bar"])],
  [/ucalgary book|medical book/i, s("#a6192e", "#ffcd00")],
  [/copied/i, s("#3f6491", "#d9b878", [], undefined, "#c9a66b")], // blue walls, tan counter
  [/dopamine/i, s("#2f2f2f", "#e8e8e8")],
  [/drug|pharm|^stör|swim|sport/i, plain()],
  [/^bmo/i, s("#0075be", "#e31837")],
  [/^rbc/i, s("#005daa", "#ffd200")],
  [/^cibc/i, s("#c41f3e", "#d9b145")], // red ATM topper and panels (MacHall photo 2025)
  [/^scotia/i, s("#c4122f", "#f4f4f2")],
  [/^td /i, s("#2a7a2a", "#f4f4f2")],
];
const styleFor = (name: string) => STYLES.find(([r]) => r.test(name))?.[1];
/** The outlet's main colour, if its name is listed (also the ground of its name sign). */
export const brandColour = (name: string) => styleFor(name)?.main;

const CAFE = plain(["coffee"]);
const OTHER = plain();
const look = (p: Place) => styleFor(`${p.name} @${p.b}`) ?? (p.kind === "cafe" ? CAFE : OTHER);

/** A box w x h x d, bottom at y, centred at (a, c) of the frame. */
const paint = (k: Kit, f: Frame, a: number, c: number, y: number, w: number, h: number, d: number, colour: string) =>
  void k.put("paint", f, a, c, null, { y, w, h, d, c: colour });

/** Brand panel and stripe on the front of a counter at (a, front). */
function counterFront(k: Kit, st: Style, f: Frame, a: number, front: number, w: number) {
  paint(k, f, a, front + 0.32, 0.1, w, 0.88, 0.02, st.face ?? st.main);
  paint(k, f, a, front + 0.335, 0.74, w, 0.08, 0.015, st.trim);
}

/** Counter w wide bowed out at (a, front): a middle third and two wings swept back 0.5 rad. */
function curvedCounter(k: Kit, st: Style, f: Frame, a: number, front: number, w: number) {
  const sw = w / 3, t = 0.5;
  for (const s of [-1, 0, 1]) {
    const u = a + s * (sw / 2) * (1 + Math.cos(t)), c = front - Math.abs(s) * (sw / 2) * Math.sin(t), r = Math.atan2(f.ux, f.uz) + s * t;
    const g: Frame = { x: f.x + u * f.uz + c * f.ux, z: f.z - u * f.ux + c * f.uz, ux: Math.sin(r), uz: Math.cos(r) };
    k.put("counter", g, 0, 0, null, { w: sw });
    counterFront(k, st, g, 0, 0, sw);
  }
}

/** Put a model at the first depth from `from` toward `to` where it fits inside poly (rooms are not rectangles). */
function slide(k: Kit, model: string, f: Frame, a: number, from: number, to: number, poly: Point[] | null, o?: Opts) {
  const step = to > from ? 0.4 : -0.4;
  for (let c = from; (to - c) * step >= 0; c += step) if (k.put(model, f, a, c, poly, o)) return c;
  return null;
}

/** Counter outlet: back line at `back` (or as near as it fits), counter at `front`, both centred on a. */
export function outlet(k: Kit, p: Place, f: Frame, a: number, back: number, front: number, w: number, poly: Point[] | null) {
  const st = look(p), line = st.back, n = Math.min(line.length, Math.max(1, Math.floor(w / 1.8))); // one of each: a count would be a guess
  let at: number | null = null, placed = 0;
  for (let i = 0; i < n; i++) { // the outlet's main piece takes the first slot that fits
    const c = slide(k, line[placed], f, a + (i - (n - 1) / 2) * 1.8, back, front - 1.2, poly);
    if (c !== null) (at ??= c), placed++;
  }
  if (n && at === null) k.put(line[0], f, a, back, null); // too tight a room: the main piece goes in regardless
  at ??= back;
  paint(k, f, a, at - 0.34, 0, w, 2.45, 0.02, st.main); // backdrop
  paint(k, f, a, at - 0.325, 1.72, w, 0.1, 0.015, st.trim);
  if (st.curve) curvedCounter(k, st, f, a, front, w);
  else k.put("counter", f, a, front, null, { w }), counterFront(k, st, f, a, front, w);
  k.put("register", f, a - w / 4, front, null, { y: 1.05, turn: Math.PI }); // screen toward the staff
  if (st.top) k.put(st.top, f, a + Math.max(0.28, w / 4), front, null, { y: 1.05 });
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

/** The Landing, a buffet dining hall: two serving stations (taupe counter, pans under sneeze guards) backed onto wall frame f.
 *  Its kitchen line and other stations are not placed: where they stand is unknown. Returns the stations' world spots. */
export function servery(k: Kit, f: Frame, poly: Point[]): Point[] {
  const m = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2].find((m) => [-1.25, 1.25].every((u) => k.clear(f, m + u * 1.9, 0.45, poly))) ?? 0;
  return [m - 1.25, m + 1.25].map((u) => {
    k.put("counter", f, u, 0.45, null, { w: 2.4 });
    paint(k, f, u, 0.77, 0.1, 2.4, 0.88, 0.02, "#7a6e5d");
    for (const v of [-0.8, 0, 0.8]) k.put("sandwich", f, u + v, 0.45, null, { y: 1.05 });
    return [f.x + u * f.uz + 0.45 * f.ux, f.z - u * f.ux + 0.45 * f.uz];
  });
}

export const isLounge = (p: Place) => /lounge|the den/i.test(p.name);

/** A lounge: bar on the back wall, tables in front; bar stools only at Last Defence Lounge (photos). Booths and machines are not
 * confirmed, so none. */
export function lounge(k: Kit, p: Place, f: Frame, a: number, w: number, d: number, poly: Point[]) {
  const bw = Math.min(5.4, w * 0.5), back = backDepth(k, f, a, bw, d, 1.5, poly), front = back + 1.5;
  outlet(k, p, f, a, back, front, bw, poly);
  if (/last defence/i.test(p.name)) // about ten stools along the bar, backs to the room
    for (let u = -bw / 2 + 0.45; u <= bw / 2 - 0.45; u += 0.55) k.put("bar_stool", f, a + u, front + 0.65, poly, { turn: Math.PI });
  let n = 0;
  for (let c = front + 2.4; c <= d / 2 - 1.5 && n < 12; c += 2.8)
    for (let u = -w / 2 + 1.6; u <= w / 2 - 1.6 && n < 12; u += 2.8) if (k.clear(f, a + u, c) && k.put("table", f, a + u, c, poly)) n++;
}

export const isSelfServe = (p: Place) => /quick eats/i.test(p.name);

/** Quick Eats, a staffless store: coffee station, two black drink fridges and snack shelves; no counter or till. */
export function selfServe(k: Kit, p: Place, f: Frame, a: number, back: number, front: number, w: number, poly: Point[]) {
  const st = look(p);
  paint(k, f, a, back - 0.34, 0, w, 2.45, 0.02, st.main);
  slide(k, "coffee", f, a - 1, back, front, poly);
  for (const u of [0.35, 1.15]) slide(k, "fridge", f, a + u, back, front, poly);
  slide(k, "shelf", f, a + w / 2 - 0.3, back + 1.3, front, poly, { turn: -Math.PI / 2 });
  k.header(p, f, a, front, w);
}

/** A shop in its slot of a room (w across, d deep): stock by trade, a counter in the shop's colour at the front. */
export function shop(k: Kit, p: Place, f: Frame, a: number, w: number, d: number, poly: Point[]) {
  if (/ucalgary book/i.test(p.name)) return bookstore(k, p, poly);
  const st = look(p), books = /book|copied/i.test(p.name), copy = /copied/i.test(p.name);
  const stock = /swim|sport/i.test(p.name) ? ["rack"]
    : books ? ["bookshelf"] : /drug|pharm/i.test(p.name) ? ["pharmacy"] : /^stör/i.test(p.name) ? ["shelf"] : []; // else goods unconfirmed
  const rows = stock.length ? Math.max(1, Math.floor((w - 0.8) / 2)) : 0;
  for (let r = 0; r < rows; r++) {
    const u = a + (r - (rows - 1) / 2) * 2;
    for (let c = -d / 2 + 1, i = 0; c <= d / 2 - (books ? 4 : 2.4); c += 1.35, i++) {
      if (!copy || r > 0) k.put(stock[r % stock.length], f, u, c, poly, { turn: Math.PI / 2 });
      else if (i % 2 === 0 && i < 6 && k.clear(f, u, c, poly)) { // self-serve copiers: body, scanner lid, paper tray
        paint(k, f, u, c, 0, 0.7, 0.95, 0.65, "#d9dde2");
        paint(k, f, u, c - 0.05, 0.95, 0.72, 0.16, 0.55, "#3a3d40");
        paint(k, f, u + 0.45, c, 0.65, 0.22, 0.05, 0.42, "#f4f4f2");
      }
    }
  }
  if (/^stör/i.test(p.name)) // drink fridges on the back wall
    for (const u of [-0.8, 0, 0.8]) k.put("fridge", f, a + u, -d / 2 + 0.45, poly);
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
