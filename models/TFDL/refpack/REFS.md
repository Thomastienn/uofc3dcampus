# TFDL reference pack

Taylor Family Digital Library, University of Calgary (opened 2011). Architect: Kasian
Architecture Interior Design and Planning (design principal Bill Chomik). Stainless steel
woven mesh screen by Cambridge Architectural, installed by Flynn Canada. Contractor: CANA.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen. Check inferred items before building them.

Model frame everywhere: metres, +X east, +Y north, origin = vertex-mean centroid of OSM
way/539331376 (51.0774536, -114.1298882), equirectangular (metres per degree: 111320 cos lat0
east, 110540 north).

`TFDL_hq` below is an older build of this library, since deleted. To read it:
`git show 98ad6a8ec:models/_variants/TFDL_hq/build.py`.

## 2026 remodel (archkit, `../build.py`): what the model uses

Marks: [seen] photo/Street View, [plan] floor plan, [lidar] NRCan HRDEM 1 m (2020), [sat] Esri
World Imagery (post-2021: MacKimmie already reclad), [inferred] not seen.

Sources added in this pass (view only, see `../refs/SOURCES.md`): Google Street View panoramas by
UC Geospatial dated **Jun 2026** (W quad, SW plaza), **Jul 2026** (N plaza) and **Sep 2026** (E
laneway); Esri z19 tiles; HRDEM LiDAR. No renovation of TFDL since 2011 was found; the 2026 panoramas
match the 2011-2015 photos (only the surroundings changed: MacKimmie Tower/Block reclad 2021).
Street View worked for W, N, NW and E; there is no coverage S or SW (Craigie Hall side).

Heights [lidar]: datum 1108.34 m asl; model z = 0 = datum + 1.0 (W plaza; ground E +0.6, SE 0.0,
so walls start at z = -0.6). LiDAR has crane jibs over the roof (MacKimmie works in 2020): ignored.

| Part | Outline | z (model) | Mark |
|---|---|---|---|
| Podium (NW wing, SW strip, S lip) | OSM ring split at the tower faces | roof 11.0, parapet 11.6 | [lidar 12.1] |
| Podium storeys F01/F02 | | F02 at 5.5 | [inferred] |
| Tower F03-F06 | plan rectangle 33.8 x 104.8 m | F03 11.0, 15.6, 20.15, 24.7, roof 29.3, coping 29.6 | [lidar 30.3, plan] |
| Penthouse (P1 main block) | P1 polygon 26 x 24 m | 29.3-33.7 | [plan, lidar 34.7] |
| SE stair/elevator core | P1 polygon | to 34.2 | [plan, lidar 35] |
| N mechanical box | P1 polygon 3 x 18 m | to 31.7 | [plan, lidar 32.5] |
| Twin white ducts N and S of the penthouse, W side | traced from the satellite | 29.9-31.2 | [sat], position +-2 m |
| Level-02 pedway to MacKimmie Block | plan F02 | 5.1-9.8 | [plan, seen sv_E5] |

### Facade pass, 2026-12-21 (newest photos win)

| What | Now | Source, date |
|---|---|---|
| Tower pattern | Traced cell by cell (`PATTERN`, 0.75 m cells, N 0.845 m) from rectified photos. Two tones: opaque pale green glass panels and one dark glass, thin flush joints, two level joints per storey, a white fin at one edge of each dark strip | W F04-F06: sv_W_main, Jul 2026 (N 72 m; behind trees beyond [inferred: same rhythm]). N: ref1, 2013, the same pattern in sv_N, Jul 2026. E: aerial, Sep 2026, all six storeys, and models/MT/refs/view_only/sv_S_door.png, Sep 2026; E F01-F02 N of the pedway lie in shade [inferred] |
| F03 | Greenish vision-glass band on W and most of N; E keeps the panel pattern on F03 | sv_W2, Jul 2026; sv_N, Jul 2026; sv_S_door, Sep 2026 |
| S face | N end mirrored, E rows wrapped on the part to grade [inferred]. No photo from 2020 or later; Street View has no pano S of it (tried 51.07683,-114.12948 and 51.07692,-114.12925 on 2026-12-21) | - |
| Wing veil | See-through net of 6.5 cm strips at 0.2 m, lower edge bent out 0.45 m on struts, light posts at 6 m; lo uses one solid sheet of the mixed colour | sv_W2, sv_W_main, Jul 2026 |
| Wing glazing | Thin silver grid at 2.6, 8.1, 10.2 m; the F02 slab is only a darker stripe at 4.9-6.0 m | sv_N, Jul 2026; ref1 for the levels |
| SW strip | Smooth grey-cream panels 1.3 m wide, joints at 2.6, 5.1, 6.2, 8.8, 10.8 m; one full-height green glass strip 4.75-6.45 m S of the entrance corner, next to Craigie Hall, with a flush door-like panel; wall lamp (the "slanted slit" is the shadow of the lamp). The two slots on the N face are gone: they were this strip, read in the wrong wall | sv_W_main_zoom, Jul 2026 |
| Taupe board wall with the brown door | Craigie Hall G (models/CHG), not TFDL | sv_W_main, Jul 2026 |
| Roof | Brownish grey sheet with seams across the building, light grey podium roofs, four pairs of fat ducts round the plant yards, pale penthouse walls, two antenna groups | aerial, Sep 2026 (local/remodel/aerial_2026/TFDL.jpg); sv_W_main, Jul 2026 |
| Pedway | Dark glass band below, vision band, grey band above, light roof, one pair of concrete piers at 0.68 of its length | MT sv_S_zoom, Sep 2026; sv_N, Jul 2026; aerial |

Where the list below differs, the table wins.

Faces as modelled:
- **Tower, all faces**: see the table.
- **Tower to grade**: whole E face, the E 6.6 m of the N face, the E 13 m of the S face [plan, seen
  ref1, sv_E]: the same pattern on F01-F02. Loading dock on the E laneway: not seen, not modelled.
- **Entrance** (W face between wing and SW strip) [seen sv_W, sv14_W2, sv 2026-07 sv_W_main_zoom]: 2-storey glazed atrium, flat light-grey [seen sv 2026-07]
  canopy at 4.2 m projecting 2.6 m with a 0.4 m fascia, one white column at the S end, dark
  hanger rods to the atrium glass, two door pairs in a 0.5 m deep storefront, opener post [seen sv14; not visible sv 2026-07]. Level plaza, no steps/ramp [seen sv 2026-07]. Cream pier E of it: glass
  slot to grade [seen sv 2026-07] = model slot; taupe board-formed wall beyond is not modelled [seen, inferred skip]. Wing S/W faces: no doors [seen sv_W2].
  Wall/trim/roof colours and window rhythm of W, SW, N faces re-checked vs sv 2026-07: match. E entrance, E service pair, wing exit: no photo, still [inferred].
- **E entrance** (E face, OSM node 12215142006) [seen la_E1, la_E2]: two door pairs under a dark
  2-row transom, white piers each side, 5 steps with 3 handrails down to the E road (~0.8 m),
  ramp along the face to the S, opener post [seen]. Real layout is 1+2+1 leaves; modelled as 2 pairs.
- **E service door** (E face, S of the main door) [inferred]: opaque white pair, flush.
- **N wing exit** (NE face, OSM node 12251409190) [bay inferred]: single glass door in the curtain wall.
- **NW wing NW/NE faces** [seen ref1, sv_N]: 2-storey clear curtain wall, mullions 1.5 m, F02 slab band.
- **NW wing W face + W 20 m of S face** [seen sv_W2, sv_NW2]: glass behind a stainless woven-mesh
  screen 1.1 m proud, 4.5 m to 12.1 m, 6 m bays with dark joints and outriggers. See the table.
- **SW strip**: see the table. The lower stone block with vertical fins S of it in sv_W2 is
  **Craigie Hall**, not TFDL (LiDAR: ~9.5 m mass W of the OSM edge). Red banners/signage skipped.
- **S lip and SW face** [inferred]: blank cream precast (no photo; abuts Craigie Hall G).
- **Roofs** [sat]: grey membrane, metal copings.

## Photos

Committable (free licence). ref1-ref4 already live in `../refs/` and are not copied here.

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| ../refs/ref1_daderot.jpg | https://commons.wikimedia.org/wiki/File:Taylor_Family_Digital_Library_-_University_of_Calgary_-_DSC00189.JPG | Daderot | CC0 | N short face of tower plus NE glass corner of podium; from N, ground, ~90 m | Tower panel pattern (traced into NORTH_ROWS), 2-storey glass curtain-wall block in front, tower clad down to ground at left (E) |
| ../refs/ref2_quad.jpg | https://commons.wikimedia.org/wiki/File:TFDL_Quad_UofC.jpg | Shahroze | CC BY-SA 4.0 | W long face, far; from W across the quad, ~150 m | Rooftop penthouse, panel band, steel arch sculpture on the quad |
| ../refs/ref3_jgcab.jpg | https://commons.wikimedia.org/wiki/File:UCalgaryTFDL.jpg | Jgcab | CC BY-SA 4.0 | A long face in low sun, one short end at left; elevated terrace, ~120 m. Which face is not certain (E or W) | Full slab length, penthouse, light-coloured lower block at right |
| ../refs/ref4_oclc.jpg | https://www.flickr.com/photos/oclcpar/4352164244 | OCLC Research (Günter Waibel) | CC BY 2.0 | Long face under construction, plus the architect's rendering on the hoarding | Panel pattern, rendering of the whole building |
| photos/p_oclc_4352174654.jpg | https://www.flickr.com/photos/27546513@N04/4352174654 | OCLC Research | CC BY 2.0 | Construction (Feb 2010). Long 2-storey glass podium with the tower behind. Probably the NW wing's NW face, seen from the N [inferred] | Curtain-wall grid of the podium, 4 tower storeys above the podium roof, no mesh yet |

View only (`view_only/`, gitignored). These photos are not free. Use them for looking and
measuring only. Never bake them into textures.

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| vo_cana_aerial.jpg | https://cana.ca/project-details/Taylor-Family-Digital-Library (galleries/TFDL_1.jpg) | CANA (contractor) | All rights reserved | **Aerial, W face plus roof.** From W, ~150 m up, looking E | White roof membrane, large penthouse, NW wing (mesh box) at left, the quad with diagonal paths, sunken pool, Craigie Hall G's curved roof at right, MacKimmie Tower behind |
| vo_cambridge_2.jpg | https://designandbuildwithmetal.com/featured-projects/taylor-family-digital-library (taylor_family_2_large.jpg) | Cambridge Architectural | All rights reserved | W face, full width; from WSW on the quad lawn, ~110 m | Mesh box (NW wing), glazed entrance atrium, cream precast podium block, lower dark-grey block, tower pattern |
| vo_cambridge_3.jpg | same page, taylor_family_3_large.jpg | Cambridge Architectural | All rights reserved | NW wing, W face, frontal; from W, ~60 m | Mesh bays, clear ground-storey glazing under the mesh |
| vo_cambridge_4.jpg | same page, taylor_family_4_large.jpg | Cambridge Architectural | All rights reserved | Mesh box corner, looking up | Mesh panel edge and corner detail |
| vo_ucalgary_6775.jpg | https://ucalgary.ca/facilities/buildings-grounds/buildings/taylor-family-digital-library | University of Calgary | All rights reserved | W face plus N end; from WNW, ground, ~70 m | NNW short face at left, mesh box, entrance, cream block with 3 red vertical banners, rooftop masts |
| vo_artychan_front.jpg | https://www.flickr.com/photos/36616827@N04/20253850958 | Arty-chan | CC BY-NC-ND 2.0 | W main entrance; from SW at the sunken pool, ~50 m | Pool railing, entrance doors and canopy, glazed atrium, cream block with red banners, low grey block, dark slatted screen, penthouse masts |
| vo_filarwilliams.jpg | https://www.flickr.com/photos/41459546@N00/29268016724 | filarwilliams | CC BY-NC-SA 2.0 | W entrance at dusk; from SW, ~80 m | Same as above, lit glazing |
| vo_kasian_1.jpg | https://kasian.com/project/taylor-family-digital-library (Taylor-family-library-1.jpg) | Kasian | All rights reserved | W side at night; from the pool, looking NE | Glass podium with stair, tower lit, pool, solid cream wall with a door at right |
| vo_kasian_3.jpg | same page, -3.jpg | Kasian | All rights reserved | Mesh box base, close; from W, ~10 m | Mesh hung on diagonal steel outriggers, about 4.5 m tall ground-storey curtain wall |
| vo_kasian_4.jpg | same page, -4.jpg | Kasian | All rights reserved | NW wing S face toward the entrance; from SW, ~15 m | Outrigger struts, cream precast block with vertical slot windows beyond |
| vo_artychan_outside.jpg | https://www.flickr.com/photos/36616827@N04/20253766790 | Arty-chan | CC BY-NC-ND 2.0 | NW wing, W corner; from NW, ~30 m | Mesh face (right) meets the glass curtain wall (left), tower NW corner above |
| vo_mdv_5461380941.jpg | https://www.flickr.com/photos/31044643@N00/5461380941 | MDV | CC BY-NC-ND 2.0 | NW wing NW face, raking view; from NE end, ground | About 46 m of 2-storey glass curtain wall ending in the mesh frame at the W corner |
| vo_mdv_5400911467.jpg | https://www.flickr.com/photos/31044643@N00/5400911467 | MDV | CC BY-NC-ND 2.0 | N face; from N, ~70 m | Tower N face, glass podium block in front, MacKimmie Tower and Block at left (E) |
| vo_nicepix_window.jpg | https://www.flickr.com/photos/24343741@N06/5712546859 | nicepix25216 | CC BY-NC-ND 2.0 | Roof: view from an upper floor looking W/SW onto a podium roof and the quad | Podium roof edge, metal parapet coping, roof vent |
| ../refs/view_only/vo1_mdv.jpg | https://www.flickr.com/photos/m_d_v_c_a/5401511282 | MDV | CC BY-NC-ND 2.0 | (existing, in models/TFDL) | Fins on a long face |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| W | 2 (ref2, ref3?) | 9 |
| N | 2 (ref1, p_oclc) | 4 |
| E | 0 (ref3 if it is the E face) | 0 |
| S | 0 | 0 |
| Roof | 0 | 2 (aerial, nicepix_window) |

Searched: Commons (category, full-text search), Openverse (Flickr and Commons, all licences),
Kasian, Archpaper, Design and Build with Metal (Cambridge), CANA, UCalgary facilities and
sustainability pages, and web search. Archello and cambridgearchitectural.com return script
shells, so no images were pulled from them. Mapillary was not used (needs a token).

## Plans (`plans/`)

Source: `data/TFDL.json`, which holds the UCalgary ArcGIS wayfinding PDF (2020). These are
wayfinding maps, not architectural drawings, so they show no doors, glazing, wall thickness or
sections. Placement comes from main commit 0cc2726 `data/layout.json`. It is converted to
lat/lon and then to the model frame by `extract_plans.py`. Each plan's own footprint drawing
matches the OSM ring with IoU 0.97 and a centroid offset of (0.6, 0.4) m.

Reproduce:

    git -C <main repo> show 0cc2726:data/layout.json > /tmp/layout.json
    python3 -I models/TFDL/refpack/extract_plans.py <worktree root> /tmp/layout.json

The script needs `data/osm.json` (not committed, ODbL). Outputs:
- `plans/<level>.png` (768 px). Blue = floor outline from the plan, red dashed = OSM footprint, 10 m grid.
- `plans/outlines.json`, with per floor: `polygons` (exterior and holes, simplified to 0.3 m),
  `z_estimate`, area, and the area outside or inside OSM. Also `osm_footprint` and
  `tower_union_03_06` (oriented rectangle of floors 03-06).

| Level | Area m² | Outline [plan] | z (m, **estimate**) |
|---|---|---|---|
| B1 | 1096 | Under the SE half only: (1.3,-13.2) (23.0,-4.2) (41.8,-48.8) ... (18.8,-55.3) | -4.5 to 0 |
| 01 | 5111 | Matches OSM (25 m² outside). The SW wall (OSM edge 16) is drawn stepped or slightly bowed, up to 2 m inside OSM | 0 to 6.5 |
| 02 | 4401 | Like 01, but **without the SW strip** (west of the tower line, y < -3) and **with a level-02 pedway** going ENE to MacKimmie Block. Part of the NW wing is open to below | 6.5 to 13 |
| 03-06 | 3511-3533 | Tower rectangle: SW (10.9,-58.4), NW (-29.8,38.2), NE (1.4,51.3), SE (42.0,-45.3). 33.8 m × 104.8 m | 13 to 30.2 (4.3 m storeys) |
| P1 | 808 | Penthouse (see Roof) | about 30.65 to 35 |

No section or elevation data exists in the plan data. Storey heights are estimates taken from
TFDL_hq (podium 13.0 m for 2 storeys, 4.3 m upper storeys). Photos show 2 podium storeys and
4 tower storeys above the podium roof (F03-F06), plus the penthouse.

OSM edge index (ring point i to i+1; outward facing as a compass bearing). Same numbering as
`EDGE_STYLE` in TFDL_hq:
0-1 NW wing NW face (330°, 46 m) · 2 N corner (46°, 13 m) · 3 (338°, 7 m) · 4-11 E face
(67°, 110 m) · 12-14 S faces (~155°, 40 m) · 15-17 SW face (240°, 64 m) · 18 notch facing NNW
(338°, 14 m) · 19-21 W entrance wall under the tower (247°, 10 m) · 22 NW wing S face (192°,
28 m) · 23 NW wing W face (247°, 24 m).

## Massing summary

- **Tower (F03-F06 plus roof):** a 33.8 × 104.8 m slab, long axis about 23° east of south
  (N end at NE (1.4,51.3) / NW (-29.8,38.2)). Its E face sits on the OSM E edge, so the E face
  runs straight down to the ground [plan]. Its W face line passes through the OSM notch
  (edges 19-21), so the main entrance wall is the tower W face carried down to grade [plan].
- **NW wing:** a 2-storey parallelogram W of the tower's N half, corners (-13.4,57.6),
  (-53.7,34.8), (-44.4,12.6), (-16.1,6.4). It extends about 11.5 m N past the tower's N end
  [plan]. Flat white roof [seen, aerial].
- **SW podium:** the strip between the tower W face and OSM edges 15-17, from y ≈ -3 to the S
  tip (6.4,-63.6). It is F01 only: F02 does not cover it [plan]. In photos it reads as a block
  about podium height (cream precast) [seen], so it is probably one tall storey with a
  double-height room 100 [inferred].
- **S podium lip:** F01/F02 extend about 3-5 m S of the tower's S face over its W part, to the
  OSM S edge 14 [plan].
- **Level-02 pedway:** about 4 m wide. It leaves the E face at (15.5,14.7)-(17.0,10.9) and runs
  ENE about 30 m to MacKimmie Block, ending near (44.5,23.6)-(42.6,27.2) [plan]. Its height
  and cladding are unseen.

## Faces

### West (main face, onto the quad), best documented
From N to S [seen, cambridge_2, ucalgary_6775, artychan_front, aerial]:
1. **NW wing, W face (edge 23) and its S face (edge 22):** the ground storey is a clear
   aluminium curtain wall, about 4.5 m tall, with mullions about 1.5 m apart. Above it, a
   **stainless steel woven mesh screen** runs from about 4.5 m to the parapet (about 12-13 m).
   It is light silver-grey and semi-transparent, so you can see the glass and floor edges
   through it. It hangs about 1-1.5 m out from the glass on diagonal steel outrigger struts
   (kasian_3/4). It is split into tall vertical bays about 6 m wide by thin vertical dark
   joints. There are no ribs. The mesh wraps the W corner onto the S face; the S face's E end
   near the entrance is plain glass curtain wall. *TFDL_hq has edge 22 as "cream" (wrong) and
   models the screen as a perforated sheet with horizontal ribs (wrong pattern).*
2. **Entrance (edges 19-21):** a glazed atrium at the tower W face. Glass double doors under a
   thin flat white canopy (about 4 m up) that projects about 2-3 m. Glass continues above,
   through both podium storeys, up to the F03 band [seen].
3. **Cream precast block** just S of the entrance (edge 18 side and the N part of edges 15-17):
   smooth light-beige precast panels, almost windowless, the height of the podium. Its W face
   carries **3 red vertical banners** near the N end [seen]. Vertical slot windows face the
   entrance [seen, kasian_4].
4. **Lower block** further S: grey precast, about 1.5 storeys, with a dark vertical-slat screen
   [seen, artychan_front]. 2026 pass: this is Craigie Hall, outside the TFDL footprint (LiDAR).
5. **Tower W face above the podium:** 4 storeys of a random vertical-strip pattern. Strips are
   white opaque panels and blue-tinted vision glass, in random widths (a 1.75 m module per
   TFDL_hq), staggered so no two storeys align. The lowest tower storey (F03) is mostly glass
   above the entrance [seen]. The coping is thin and the top storey has no deep parapet [seen].
6. **Site:** a **sunken reflecting pool** with a cable-rail steel railing and reeds sits W of
   the entrance, S of the NW wing [seen]. Its rough position is about x -45..-25, y -12..0
   [inferred from aerial, unmeasured]. Beyond it, a paved forecourt and the quad with diagonal
   paths.

### North
[seen, ref1, mdv_5400911467, mdv_5461380941, artychan_outside, p_oclc]
- **Tower N short face:** the same strip pattern (traced in TFDL_hq `NORTH_ROWS`). The E part
  is clad down to the ground [seen, ref1].
- **In front of it:** the 2-storey **glass curtain-wall** podium (edges 2-3) continues along
  the whole **NW wing NW face (edges 0-1, 46 m)**. It is clear and blue-reflective glass on a
  mullion grid about 1.5 m apart, with 2-3 transoms per storey. The flat roof has a thin metal
  coping. At the W corner it meets the mesh frame. The glass has no mesh. This matches TFDL_hq
  edges 0-2 = glass.

### East (unseen)
- [plan] The tower E face runs straight from (1.4,51.3) to (42.0,-45.3), clad to the ground
  along edges 4-11. The level-02 pedway leaves it at y ≈ 11-15.
- [inferred from UCalgary news] A service laneway runs along this side, linking Craigie Hall,
  TFDL, Murray Fraser Hall and MacKimmie Link. TFDL's **loading docks** are on it. Expect
  overhead doors at grade, probably towards the S half. Not seen.
- Assume the same strip pattern as the W face on F01-F06, but this is unverified.

### South (unseen)
- [plan] Tower S short face from (10.9,-58.4) to (42.0,-45.3). The podium projects 3-5 m
  beyond it to the W, out to OSM edge 14. Craigie Hall Block C is to the SE and Block G (with a
  curved roof) to the SW.
- Treat as the N face pattern mirrored, with podium in front [inferred].

### Roof
[seen, aerial] White membrane on the tower and on both podium roofs, with thin light-metal
copings [seen, nicepix_window].

[plan P1] A **large penthouse**, about 26 × 24 m, aligned with the tower, corners (-1.4,-19.5),
(-10.6,2.3), (13.7,12.3), (22.8,-9.4). P1 has occupiable rooms (701-752), so it is a full
storey, about 4-5 m tall [inferred]. Further roof structures from P1:
- a stair/elevator core at the SE, (24.1,-41.2) to (18.8,-28.6), about 7 × 13 m;
- a narrow box N of centre, (-8.3,29.6) to (1.4,14.6), about 3 × 18 m;
- small boxes at (3..7, 14..20) and (14..21, -18..-23).

The penthouse is light grey with louvres [seen, ref2, aerial]. Several masts/antennas stand on
it [seen, artychan_front, ucalgary_6775]. *TFDL_hq's rooftop box is 12 × 24 m, axis-aligned
and 2.8 m tall. It should be about 26 × 24 m, rotated with the tower, and taller.*

## Findings that change the model (vs TFDL_hq)
1. **The tower is about 4 m too wide on the W side.** The plans put the W face at NW
   (-29.8,38.2) / SW (10.9,-58.4). TFDL_hq `TOWER_XY` has (-33.1,36.3) / (7.3,-60.3). The
   E corners agree within 0.5 m. Width is 33.8 m, not 38 m. The plan also agrees with the OSM
   notch (edges 19-21), which lies on the plan's W face line.
2. **NW wing S face (edge 22) is mesh and glass, not cream.** The screen is woven stainless
   mesh in about 6 m vertical bays on outriggers, starting above a clear ground storey. It is
   not a ribbed perforated sheet.
3. **The SW podium is F01 only** (no F02). Its photographed height matches the podium height,
   but confirm the roof height there. The cream precast with red banners sits here, next to
   the entrance.
4. **A level-02 pedway to MacKimmie Block** comes off the E face and is missing from TFDL_hq.
5. **The penthouse is much larger** (see Roof), and it has a separate stair core near the
   tower's SE end.
6. Storey count above the podium is 4 (F03-F06). This agrees with TFDL_hq (band plus 3).

## Gaps
- The E and S faces have no photos. Also unseen: the loading dock, the pedway exterior, and the
  SW podium's S end next to Craigie Hall G.
- No measured floor heights exist. Every z value is an estimate.
- The pool position and the extent of the cream and grey blocks along edges 15-17 are
  approximate.
- ref3's face is ambiguous.
