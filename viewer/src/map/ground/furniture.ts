// Street furniture from the streetscape survey (local/streetscape/, refs by filename in models/_props/refpack/REFS.md),
// placed on the Esri aerial; Apple Look Around and Esri were viewed only. Kinds: models/_props/props_*.py.
// Positions are approximate (a few metres) where noted. dir = compass bearing the front faces.

type Item = { kind: string; at: number[]; dir: number | null };

/** n items evenly spaced from a to b, both ends included (a lone item sits at a). */
export function row(kind: string, a: number[], b: number[], n: number, dir: number): Item[] {
  return Array.from({ length: n }, (_, i) => {
    const t = n > 1 ? i / (n - 1) : 0;
    return { kind, at: [+(a[0] + (b[0] - a[0]) * t).toFixed(7), +(a[1] + (b[1] - a[1]) * t).toFixed(7)], dir };
  });
}

/** OSM props drawn as another kind, by "lat,lon" of data/osm_ground.json. */
export const RESTYLE: Record<string, string> = {
  // EEEL shared street: the west run of "bollards" are brown stone kerb blocks; the four by the doors stay steel
  "51.0807241,-114.1296285": "stone_block",
  "51.0807259,-114.1298525": "stone_block",
  "51.0807263,-114.1299251": "stone_block",
  "51.0807257,-114.1299904": "stone_block",
  "51.0807247,-114.1300591": "stone_block",
  "51.0807243,-114.1301254": "stone_block",
  "51.080636,-114.1299143": "lamp_arc_red", // EEEL: slim arc pole with a red banner
  "51.0808309,-114.1299998": "seat_arch", // EEEL: the mapped backless bench is the pair of stone arch seats
};

export const FURNITURE: Item[] = [
  // EEEL shared street
  { kind: "stone_block", at: [51.08073, -114.1303], dir: 180 }, // west end of the kerb run, 3.5 m W of the survey pin onto the block in Esri
  { kind: "boulder", at: [51.08084, -114.13003], dir: 180 }, // nudged 1 m N into the bed
  { kind: "waste_basket", at: [51.08087, -114.12998], dir: 180 },
  { kind: "grit_box", at: [51.08088, -114.12965], dir: 180 },
  // Engineering NE corner: campaign banner arc lamp on its Esri pole shadow, arm over the corner
  { kind: "lamp_arc_campaign", at: [51.08084, -114.13073], dir: 135 },
  // Swann Mall post-top banner lamps, banners facing along the mall
  { kind: "lamp_banner_om", at: [51.077809, -114.12826], dir: 329 },
  { kind: "lamp_banner_oy", at: [51.077956, -114.128399], dir: 329 },
  { kind: "lamp_banner_rr", at: [51.078782, -114.1268895], dir: 200 }, // Social Sciences south walk: nudged 4 m WSW from under the link bridge
  // MacKimmie east, along Swann Mall
  { kind: "bench_backless", at: [51.077965, -114.128473], dir: 157 },
  { kind: "bench_backless", at: [51.077938, -114.128553], dir: 157 },
  // Science B court
  ...row("bench_grey", [51.07915, -114.1291029], [51.07915, -114.1290771], 2, 0),
  { kind: "waste_basket", at: [51.07912, -114.12911], dir: 0 },
  { kind: "grit_box", at: [51.07914, -114.12906], dir: 0 },
  { kind: "boulder_plaque", at: [51.079176, -114.12903], dir: 180 }, // under the overhang: nudged 1.5 m S out of the footprint
  // ICT east
  { kind: "waste_basket", at: [51.08041, -114.13009], dir: 250 },
  { kind: "boulder", at: [51.08044, -114.1301], dir: 250 },
  // MSC west round planters (the second from the aerial only)
  { kind: "planter_round", at: [51.078521, -114.13235], dir: 0 },
  { kind: "planter_round", at: [51.0785, -114.13249], dir: 0 },
  // Engineering south court: red adirondack chairs
  { kind: "chair_adirondack", at: [51.079946, -114.132067], dir: 180 },
  { kind: "chair_adirondack", at: [51.079944, -114.132008], dir: 180 },
  { kind: "chair_adirondack", at: [51.079946, -114.131966], dir: 180 },
  { kind: "chair_adirondack", at: [51.079944, -114.131866], dir: 180 },
  // Taylor Institute north
  ...row("bench_block", [51.079344, -114.130823], [51.07931, -114.130786], 3, 56),
  { kind: "bin_single", at: [51.079298, -114.130773], dir: 56 },
  // Administration west
  { kind: "bench_block", at: [51.07804, -114.12776], dir: 90 },
  { kind: "bench_block", at: [51.07812, -114.12778], dir: 90 },
  { kind: "ash_post", at: [51.07833, -114.12768], dir: 90 },
  // Kinesiology west
  { kind: "bench_block", at: [51.07745, -114.13225], dir: 180 },
  // Craigie Hall north: both nudged ~4 m E off the road
  { kind: "waste_basket", at: [51.0772, -114.130323], dir: 0 },
  { kind: "ash_post", at: [51.0772, -114.130343], dir: 0 },
  // Yamnuska Hall
  { kind: "bin_twin", at: [51.07552, -114.13719], dir: 90 },
  // Student Activity lawn: five pale boulders (cluster layout approximate)
  { kind: "boulder_pale", at: [51.07886, -114.12763], dir: 20 },
  { kind: "boulder_pale", at: [51.0788672, -114.1276498], dir: 110 },
  { kind: "boulder_pale", at: [51.0788473, -114.1276373], dir: 250 },
  { kind: "boulder_pale", at: [51.0788791, -114.1275997], dir: 330 },
  { kind: "boulder_pale", at: [51.0788789, -114.127578], dir: 75 },
  // Social Sciences SW patio (tower shadow on the aerial: layout approximate)
  ...row("seat_block", [51.0791223, -114.1273572], [51.0789977, -114.1272428], 7, 240),
  { kind: "table_red", at: [51.0791025, -114.1273814], dir: 240 },
  { kind: "table_red", at: [51.0790775, -114.1273586], dir: 240 },
  ...row("bench_grey_long", [51.0791206, -114.1274344], [51.0790396, -114.12736], 5, 60),
  { kind: "waste_basket", at: [51.0791556, -114.1273443], dir: 240 },
  { kind: "waste_basket", at: [51.0791244, -114.1273157], dir: 240 },
];
