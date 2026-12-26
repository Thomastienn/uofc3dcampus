// How each kind of models/_trees grows near the eye. Its height, spread and colours come from the model (crown.ts); this says how its
// branches fill them and what stands on its twigs.

/** Rows of bark.webp (models/_trees/bark.py). */
export const BARK = { furrowed: 0, scaly: 1, smooth: 2 };
/** Cells of the spray sheet (sheet.ts). */
export const CELL = { compound: 0, round: 1, oval: 2, lobed: 3, spruce: 4, pine: 5, larch: 6, berries: 7 };

export interface Habit {
  /** Its picture on the sheet, m across a card, and how many cards on a tree. */
  leaf: keyof typeof CELL; card: number; cards: number;
  bark: keyof typeof BARK;
  /** Height the trunk's first limb leaves it at, and that its leader ends at, as shares of the crown's bottom and height. */
  fork: number; leader: number;
  /** Pull on a growing branch: up, onward along itself, and at random. */
  up: number; on: number; crook: number;
  /** m between branches, over what the crown's size gives (1). */
  open?: number;
  stems?: number;
  /** A whorled conifer: m between whorls, boughs in one, how far they hang (0..1), and the cards' width over their length. */
  whorl?: { gap: number; boughs: number; hang: number; wide: number };
  berries?: boolean;
  /** Dead stubs on the bare trunk below the crown. */
  stubs?: number;
  /** Faces of the model kept as they are, inside a ball x, y, z, r (m): an egg's nest or hole (models/_trees/eggs.py). */
  keep?: [number, number, number, number];
}

const BROAD = { leaf: "oval", card: 0.52, cards: 1800, bark: "furrowed", fork: 0.8, leader: 0.6, up: 0.3, on: 0.55, crook: 0.18 } satisfies Habit;
const SPRUCE = { ...BROAD, leaf: "spruce", bark: "scaly", whorl: { gap: 0.36, boughs: 6, hang: 0.5, wide: 0.62 } } satisfies Habit;
export const HABITS: Record<string, Habit> = {
  green_ash: { ...BROAD, leaf: "compound", card: 0.62, fork: 0.72, leader: 0.55 },
  american_elm: { ...BROAD, card: 0.62, cards: 2300, fork: 0.45, leader: 0.05, up: 0.42, on: 0.7 },
  trembling_aspen: { ...BROAD, leaf: "round", card: 0.52, cards: 2300, bark: "smooth", fork: 0.95, leader: 0.93, up: 0.4, on: 0.4 },
  balsam_poplar: { ...BROAD, leaf: "round", card: 0.76, cards: 2700, fork: 0.7, leader: 0.85, up: 0.6 },
  columnar_aspen: { ...BROAD, leaf: "round", card: 0.42, cards: 2100, bark: "smooth", fork: 0.9, leader: 0.94, up: 0.9 },
  bur_oak: { ...BROAD, leaf: "lobed", card: 0.64, cards: 2000, fork: 0.7, leader: 0.25, up: 0.12, on: 0.35, crook: 0.5 },
  amur_maple: { ...BROAD, leaf: "lobed", card: 0.38, cards: 1800, bark: "smooth", fork: 0.5, leader: 0.4, stems: 4 },
  littleleaf_linden: { ...BROAD, card: 0.48, cards: 2800, fork: 0.7, leader: 0.9, up: 0.2 },
  schubert_chokecherry: { ...BROAD, card: 0.38, cards: 1900, bark: "smooth", fork: 0.7, leader: 0.6, up: 0.4 },
  crabapple: { ...BROAD, card: 0.38, cards: 1900, bark: "smooth", fork: 0.75, leader: 0.2, up: 0.15, crook: 0.35, berries: true },
  mountain_ash: { ...BROAD, leaf: "compound", card: 0.46, cards: 1900, bark: "smooth", fork: 0.7, leader: 0.6, up: 0.45, berries: true },
  plains_cottonwood: { ...BROAD, leaf: "round", card: 0.95, cards: 3000, fork: 0.65, leader: 0.3, up: 0.25, crook: 0.35 },
  lodgepole_pine: { ...BROAD, leaf: "pine", card: 0.62, cards: 2000, bark: "scaly", fork: 0.97, leader: 0.96, up: 0.3, on: 0.3, open: 1.25, stubs: 9 },
  scots_pine: { ...BROAD, leaf: "pine", card: 0.62, cards: 2400, bark: "scaly", fork: 0.93, leader: 0.7, up: 0.15, on: 0.3, crook: 0.4, open: 1.2, stubs: 5 },
  white_spruce: { ...SPRUCE, whorl: { gap: 0.38, boughs: 6, hang: 0.75, wide: 0.6 } },
  blue_spruce: SPRUCE,
  magpie_spruce: { ...SPRUCE, whorl: { gap: 0.38, boughs: 6, hang: 0.75, wide: 0.6 }, keep: [1, 11.3, -0.2, 0.95] },
  siberian_larch: { ...SPRUCE, leaf: "larch", whorl: { gap: 0.52, boughs: 5, hang: 0.45, wide: 0.6 } },
  snag: { ...BROAD, cards: 0, stubs: 9, keep: [0.2, 6, 0, 0.16] },
};
