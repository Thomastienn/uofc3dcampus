// Street furniture from the streetscape survey (local/streetscape/, refs by filename in models/_props/refpack/REFS.md),
// placed on the Esri aerial; Apple Look Around and Esri were viewed only. Kinds: models/_props/props_*.py.
// Positions are approximate (a few metres) where noted. dir = compass bearing the front faces.

export type Item = { kind: string; at: number[]; dir: number | null };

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
  "51.0808309,-114.1295331": "bench_slab", // EEEL: weathered boards on precast ends (Street View Jul 2026)
  "51.080636,-114.1299143": "lamp_arc_red", // EEEL: arc pole with a red banner
  "51.0806375,-114.1301989": "lamp_arc_campaign", // the next one west, amber (Street View Jul 2026)
  "51.0806366,-114.1296359": "lamp_arc_red", // the last one east: as tall and with an arm on the aerial of Sep 2026; its banner's colour approximate
  "51.0791932,-114.1259819": "lamp_banner_om", // Social Sciences east, across the drive (Street View Jul 2026)
  // Dining Centre: OSM names the east pair; the university's flag on the west pair (news photo Sep 2022), the other pole bare (Look Around)
  "51.0767512,-114.1315686": "flag_alberta",
  "51.0767689,-114.1315164": "flag_canada",
  "51.0765812,-114.1320422": "flag_ucalgary",
  "51.0808309,-114.1299998": "seat_arch", // EEEL: the mapped backless bench is the pair of stone arch seats
  // Southeast (City aerial Sep 2026): a path light with two banners, two path lights taken for road lights, an arc pole with banners
  "51.0760891,-114.1274759": "lamp_banner_oy",
  "51.074907,-114.1283919": "lamp",
  "51.0746938,-114.1277803": "lamp",
  "51.0755077,-114.1274317": "lamp_arc_campaign",
};

/** OSM props, bus stops and surveyed lamps mapped metres off, by "lat,lon" of data/osm_ground.json and lamps.json: where an aerial shows their foot. */
export const MOVED: Record<string, number[]> = {
  "51.0767512,-114.1315686": [51.0767464, -114.131518], // Alberta flag by Dining Centre: 3.6 m E, off the walk
  "51.0810198,-114.132493": [51.0810271, -114.1325709], // engineering yard's double light: on the island's tip, 5 m W
  // two of the three picnic tables on the Oval's terrace (City aerial, Sep 2026)
  "51.0774479,-114.1352775": [51.077447, -114.1353], "51.0773586,-114.1351921": [51.0774352, -114.1352632],
  "51.0754429,-114.1317661": [51.0754594, -114.1318165], // Lot 3 south walk light: 3.9 m W (City aerial 2026)
  "51.0745446,-114.1331112": [51.074543, -114.1331349], // Rundle drive light: 1.7 m W (City aerial 2026)
  "51.0761234,-114.1269156": [51.0760080, -114.1271013], // bus loop stop: its glass shelter stands 18 m SW (City aerial Sep 2026)
  // Street lights of the southeast: the foot of their shadow in the City aerial of Sep 2026; those in the car parks were 9 m off
  "51.0744781,-114.1309815": [51.0744837, -114.1309991],
  "51.0758237,-114.1290839": [51.0758191, -114.1291182],
  "51.074705,-114.1290423": [51.0747121, -114.1290595],
  "51.0755431,-114.1288948": [51.0755395, -114.1288591],
  "51.074907,-114.1283919": [51.0749063, -114.1284197],
  "51.0747929,-114.1282886": [51.0747993, -114.1283066],
  "51.074746,-114.1282082": [51.0747427, -114.1281692],
  "51.0756451,-114.1278823": [51.0756429, -114.1279029],
  "51.0746938,-114.1277803": [51.0746905, -114.1278070],
  "51.0745207,-114.1276218": [51.0745250, -114.1276381],
  "51.0747494,-114.1274692": [51.0747472, -114.1274978],
  "51.0759965,-114.1274518": [51.0759945, -114.1274964],
  "51.0760891,-114.1274759": [51.0760853, -114.1275064],
  "51.0761161,-114.1272479": [51.0761123, -114.1272803],
  "51.0746053,-114.1271746": [51.0746132, -114.1271901],
  "51.0747327,-114.1267146": [51.0747400, -114.1267306],
  "51.0748462,-114.1262851": [51.0748524, -114.1263012],
  "51.0753856,-114.1259283": [51.0753749, -114.1259018],
  "51.0749534,-114.1258166": [51.0749594, -114.1258331],
  "51.0755566,-114.1255447": [51.0755512, -114.1254237],
  "51.0750512,-114.1253408": [51.0750583, -114.1253550],
  "51.0759324,-114.1252215": [51.0759316, -114.1251946],
  "51.0757344,-114.1250673": [51.0757400, -114.1249155],
  "51.0751188,-114.1248572": [51.0751231, -114.1248726],
  "51.0758987,-114.1245939": [51.0759046, -114.1244575],
  "51.0751552,-114.1243668": [51.0751617, -114.1243830],
};

export const FURNITURE: Item[] = [
  // South entrance, behind the name wall, west to east (Look Around; feet from the City aerial of Sep 2026). The fourth, white and black, read as Treaty 7
  { kind: "flag_canada", at: [51.0749540, -114.1282966], dir: 180 },
  { kind: "flag_alberta", at: [51.0749540, -114.1282579], dir: 180 },
  { kind: "flag_ucalgary", at: [51.0749540, -114.1282207], dir: 180 },
  { kind: "flag_treaty7", at: [51.0749540, -114.1281835], dir: 180 },
  { kind: "signal_cabinet", at: [51.074324, -114.127913], dir: 315 }, // SE corner of University Drive and 24 Avenue (Look Around, +-4 m)
  // EEEL shared street
  { kind: "stone_block", at: [51.08073, -114.1303], dir: 180 }, // west end of the kerb run, 3.5 m W of the survey pin onto the block in Esri
  { kind: "boulder", at: [51.08084, -114.13003], dir: 180 }, // nudged 1 m N into the bed
  { kind: "waste_basket", at: [51.08087, -114.12998], dir: 180 },
  { kind: "grit_box", at: [51.08088, -114.12965], dir: 180 },
  // Engineering NE corner: campaign banner arc lamp on its Esri pole shadow, arm over the corner
  { kind: "lamp_arc_campaign", at: [51.08084, -114.13073], dir: 135 },
  // Swann Mall post-top banner lamps, banners facing along the mall
  { kind: "lamp_banner_om", at: [51.077809, -114.12826], dir: 149 },
  { kind: "lamp_banner_oy", at: [51.077956, -114.128399], dir: 149 },
  { kind: "lamp_banner_om", at: [51.078782, -114.1268895], dir: 270 }, // Social Sciences south walk: nudged 4 m WSW from under the link bridge
  { kind: "lamp_banner_rr", at: [51.0790194, -114.126221], dir: 268 }, // Social Sciences east, 4 m E of the Street View spot
  // MacKimmie east, along Swann Mall
  { kind: "bench_backless", at: [51.077965, -114.128473], dir: 157 },
  { kind: "bench_backless", at: [51.077938, -114.128553], dir: 157 },
  // Science B court
  ...row("bench_grey", [51.07915, -114.1291029], [51.07915, -114.1290771], 2, 0),
  { kind: "waste_basket", at: [51.07912, -114.12911], dir: 0 },
  { kind: "grit_box", at: [51.07914, -114.12903], dir: 0 },
  { kind: "boulder_plaque", at: [51.079176, -114.12903], dir: 180 }, // under the overhang: nudged 1.5 m S out of the footprint
  // ICT east
  { kind: "waste_basket", at: [51.08041, -114.13009], dir: 250 },
  { kind: "boulder", at: [51.08044, -114.1301], dir: 250 },
  // MSC west round planters (the second from the aerial only)
  { kind: "planter_round", at: [51.078514, -114.132339], dir: 0 },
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
  { kind: "bench_platform", at: [51.0780674, -114.1277369], dir: 90 }, // both moved 4 to 6 m onto the slabs on the Sep 2026 aerial
  { kind: "bench_platform", at: [51.0781358, -114.1276982], dir: 240 },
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

/** Traffic and crossing signal poles, each foot read off the Esri aerial (z20, viewed only) at the end of its shadow; placing.ts then
 *  moves one off a road or walk drawn wider than the real one, as a pole in the way looks wrong. One on a street light's pole has that
 *  light's own position (data/lamps.json), so the two draw as the one pole they are. A mast's arm reaches to the left of `dir` seen
 *  from the driver it faces. All signals of data/osm_ground.json are here but the crosswalk under the bridge by (-5, 221), hidden
 *  from above. */
export const SIGNALS: Item[] = [
  // 32 Avenue at Campus Drive and 31 Street
  { kind: "signal_mast", at: [51.0816491, -114.1308582], dir: 90 },
  { kind: "signal_mast", at: [51.0816351, -114.1304867], dir: 180 },
  { kind: "signal_mast", at: [51.0813608, -114.1307300], dir: 0 },
  { kind: "signal_mast", at: [51.0813841, -114.1303393], dir: 270 },
  { kind: "ped_signal", at: [51.0813347, -114.1304437], dir: 270 },
  { kind: "ped_signal", at: [51.0813760, -114.1304151], dir: 0 },
  { kind: "ped_signal", at: [51.0813832, -114.1307515], dir: 0 },
  { kind: "ped_signal", at: [51.0816135, -114.1305125], dir: 180 },
  // 32 Avenue at Charleswood Drive
  { kind: "signal_mast", at: [51.0835965, -114.1251932], dir: 130 },
  { kind: "signal_mast", at: [51.0834904, -114.1253979], dir: 44 },
  { kind: "signal_mast", at: [51.0833968, -114.1249756], dir: 233 },
  { kind: "signal_mast", at: [51.0832961, -114.1251145], dir: 309 },
  // University Drive at Unwin Road (the east pole under trees: from its arm)
  { kind: "signal_mast", at: [51.0723163, -114.1263069], dir: 151 },
  { kind: "signal_mast", at: [51.0722012, -114.1266604], dir: 61 },
  { kind: "signal_mast", at: [51.0720654, -114.1265144], dir: 331 },
  { kind: "signal_mast", at: [51.0721248, -114.1261396], dir: 239 },
  // Crowchild Trail at 24 Avenue
  { kind: "signal_mast", at: [51.0746249, -114.1181262], dir: 126 },
  { kind: "signal_mast", at: [51.0744414, -114.1187603], dir: 84 },
  { kind: "signal_mast", at: [51.0743820, -114.1181978], dir: 168 },
  { kind: "signal_mast", at: [51.0741284, -114.1185914], dir: 348 },
  { kind: "signal_mast", at: [51.0741572, -114.1180790], dir: 270 },
  { kind: "ped_signal", at: [51.0742300, -114.1187159], dir: 0 },
  { kind: "ped_signal", at: [51.0744387, -114.1182021], dir: 270 },
  { kind: "ped_signal", at: [51.0745286, -114.1180832], dir: 225 },
  // 32 Avenue at Collegiate Boulevard
  { kind: "signal_mast", at: [51.0816045, -114.1377441], dir: 90 },
  { kind: "signal_mast", at: [51.0813698, -114.1373519], dir: 270 },
  { kind: "ped_signal", at: [51.0815994, -114.1373625], dir: 180 },
  { kind: "ped_signal", at: [51.0813761, -114.1376978], dir: 90 },
  { kind: "ped_signal", at: [51.0813778, -114.1373862], dir: 270 },
  // University Drive at 24 Avenue
  { kind: "signal_mast", at: [51.0745455, -114.1287379], dir: 67 },
  { kind: "signal_mast", at: [51.0745918, -114.1282216], dir: 161 },
  { kind: "signal_mast", at: [51.0742716, -114.1285300], dir: 342 },
  { kind: "signal_mast", at: [51.0743348, -114.1279976], dir: 254 },
  { kind: "ped_signal", at: [51.0744099, -114.1286502], dir: 0 },
  // 32 Avenue, the junction east of Campus Drive
  { kind: "signal_mast", at: [51.0821872, -114.1273962], dir: 60 },
  { kind: "signal_mast", at: [51.0822826, -114.1271872], dir: 142 },
  { kind: "signal_mast", at: [51.0821125, -114.1269583], dir: 226 },
  { kind: "ped_signal", at: [51.0820074, -114.1271901], dir: 328 },
  { kind: "ped_signal", at: [51.0820038, -114.1270970], dir: 53 },
  { kind: "ped_signal", at: [51.0820901, -114.1272974], dir: 150 },
  // Collegiate Boulevard crosswalk
  { kind: "ped_signal", at: [51.0789749, -114.1337361], dir: 162 },
  { kind: "ped_signal", at: [51.0787626, -114.1336745], dir: 342 },
  // 24 Avenue crosswalk at Upton Place (the south pole under trees: a guess at the kerb)
  { kind: "ped_signal", at: [51.0745109, -114.1353965], dir: 180 },
  { kind: "ped_signal", at: [51.0743416, -114.1353293], dir: 0 },
  { kind: "ped_signal", at: [51.0742265, -114.1353722], dir: 0 },
  // 24 Avenue crosswalk east of it
  { kind: "ped_signal", at: [51.0745151, -114.1313942], dir: 180 },
  { kind: "ped_signal", at: [51.0743667, -114.1313914], dir: 180 },
  { kind: "ped_signal", at: [51.0742573, -114.1313812], dir: 0 },
];
