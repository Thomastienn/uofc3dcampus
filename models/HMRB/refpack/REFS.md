# HMRB reference pack

Heritage Medical Research Building, University of Calgary Foothills campus, 3310 Hospital
Drive NW (completed December 1987). Architect: Cohos Evamy Partnership; contractor: Pigott
Project Management (UCalgary facilities page). Brown-grey precast lab block, five storeys
above grade plus a solid mechanical attic, with a skylit atrium along its SW and SE sides
that joins it to the Health Sciences Centre (HSC). The HRIC atrium touches its W end.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/487856207
(51.0667871, -114.1342854). `build.py` works in an axis frame (u along the long axis,
bearing ~115 deg, i.e. -25.4 deg from +X; v across it, toward NNE) and maps with `M(u, v)`.

## Photos

No committable photo exists (see "Searched"). View only (`../refs/view_only/`, gitignored):

| File | Face / viewpoint | Features |
|---|---|---|
| vo_uc_hric_hero.jpg | **NW end + NE face**, from NNW at ground, ~60 m (HMRB at left) | Five window rows (G1-04), solid attic storey above with rounded corners, flush with the NW wall; NE part lower at the top (attic set back). Grey-brown precast, horizontal groups of 4-5 window panes, rounded pilasters |
| vo_uc_hero.jpg | **NE face, SE end**, from N under the pedway, looking up | Tall glazed atrium end with a quarter-round top, high side against HMRB; glass pedway at level 01 running N to the parkade; projecting precast bays with recessed band; entrance at the glass base |
| vo_uc_011A3969.jpg | HRIC atrium interior | HMRB brown precast W wall with punched windows inside the HRIC atrium |
| vo_esri_sat.jpg | Roof, vertical | Main flat roof; raised attic over the NW two thirds (shadow on its SE edge); lower roof at the SE third; glass atrium strip ~6.5 m wide along the SW side and ~10 m wide round the SE end; pedway N from the atrium's NE end |
| vo_cumming_pano.jpg | Campus aerial from W | HMRB hidden behind HRIC; not used |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| NE (Hospital Dr / parkade side) | 0 | 2 (hric_hero oblique, uc_hero SE end) |
| NW end | 0 | 1 (hric_hero) |
| SW, SE | 0 (abut the atrium / HSC) | 0 (sat only) |
| Roof | 0 | 1 (sat) |

Searched: Wikimedia Commons (full-text search, categories Foothills Medical Centre /
University of Calgary, geosearch 600 m round the centroid: only hospital and distant city
photos), Flickr (web search pages are script shells; web search found no HMRB photo),
UCalgary facilities, Foothills campus and Cumming HMRC pages, web search for architect and
press pages. UCalgary Digital Collections (1987 construction photos, archive rights) not used.
Other agents' HRIC/HSC/HNSC sources: only the HRIC hero shows HMRB.

## Plans (`plans/`)

`python3 -I models/_tools/extract_plans.py HMRB`. Levels B1, G1, 01-04, P1, all polygons.
Plan footprint/OSM IoU 0.78 (outline/OSM 0.65-0.73 for G1-P1, 0.85 for B1). This is **not** a
placement error: the plans G1-P1 omit the ~6.5 m atrium strip along the SW side and the ~10 m
arm round the SE end, which OSM includes (the satellite shows glass there); B1 runs under it and
matches OSM. The plan NE wall lies ~1 m inside the OSM NE edge. Centroid offset (-0.36, +2.1) m
is the atrium effect. No offset was applied.

## Massing

- **Main block** [plan]: floor 04 outline (40 vertices), G1-04, z 0-24.5. Storey 4.9 m
  [lidar main roof 24.5 m / 5 storeys; the first pack guessed 4.2 m / 21.0 from photo proportions]. Ground level on all sides [seen NW, NE];
  B1 below grade [plan].
- **NE bays** [plan]: two projecting bays, u -19.2..-7.4 and 1.2..13.1, ~3.5 m deep, on plans
  G1-03 but not on 04/P1, so they stop at z 19.6 (+0.6 parapet) with their own parapet. [seen] bays in uc_hero.
- **Parapet** [inferred]: 0.9 m, brown precast, gravel roof [sat].
- **P1 attic** [seen NW photo, sat]: solid precast storey z 24.5-29.1 [lidar HRDEM 2020 29.1 m], u -30.9..28.3, v -12..9.2
  (flush with the NW end wall, ~3 m in from the NE wall, ~12 m in from the SW wall). The SE third
  is the lower roof [sat]. The P1 plan outline equals 04 (it plots the roof, not the attic).
- **Atrium, SE arm** [seen uc_hero, sat]: u 48-60.5, full depth v -30.9..11.7. Quarter-round
  glass vault, 17.5 m against HMRB curving down to 11 m on the HSC side [heights inferred].
  NE gable: glass, storefront entrance at the base [seen].
- **Atrium, SW arm** [sat]: glass lean-to u -24.6..48, 17.5 m at the HMRB wall to 13 m at HSC
  [heights inferred]. Its NW end (glass) faces the HRIC atrium [inferred].
- Walls on the SW and SE atrium sides are not built: they coincide with HSC's N/NE walls (OSM).
- **Pedway** [seen uc_hero, sat]: glass bridge at level 01 from the atrium gable N toward the
  parkade, ~34 m; only the 17 m half nearest HMRB is modelled (4 m wide, z 4.9-8.7).

## Materials

- Walls G1-04: `ribbon_window` tinted grey-brown (0.5, 0.45, 0.42) [seen colour]. The real
  windows are groups of 4-5 panes between solid pilasters; the continuous ribbon is a
  simplification. Rounded corners and pilasters not modelled.
- Attic and parapets: `neutral` tinted to the same brown [seen].
- Atrium: `glass_pale` vault, `curtain_clear` gable and lean-to.
- SW and SE faces of the main block above the atrium [inferred]: same ribbon storeys.

## Remodel (archkit, `build.py`)

- Colour: first pack tinted the walls grey-brown (0.5, 0.45, 0.42) [seen hric_hero]; the HMRB hero (`vo_uc_hero.jpg`,
  NE face from the NW end, pedway at right) shows light tan precast with very wide pilasters and tall dark
  recessed window bays [seen]. Now `cf_precast_cream` tinted (0.88, 0.84, 0.78), dark glass, bronze frames.
- Facade [seen colour, inferred layout]: groups of recessed windows 5 m wide at 7.5 m pitch between 1.2 m piers
  (0.3 m proud, no rounded corners); storey rows sill 1.1 / head 3.5 [inferred]. Bays: 4 rows, own parapet.
- Attic: three thin horizontal bands on the NE attic wall [inferred from the dark panel bands in uc_hero].
- Atrium: lean-to and quarter-round vault in `cf_glass_clear`, glazing bars every 4 m (lean-to) and per
  vault segment [inferred]; NE gable glass curtain with arched top [seen uc_hero].
- Pedway: glass curtain on 3 sides, concrete floor slab, grey roof; uc_hero shows a steel truss pedway with
  a sloped glass side [seen]; truss not modelled.
- Not modelled: rooftop units (none seen), signage, rounded corners, SW/SE walls (abut HSC).

## Entrances

| Door | OSM position (model frame) | Look |
|---|---|---|
| NE gable of the SE atrium arm | (53.4, -12.2) level 1, plus duplicate node (53.2, -12.1) [OSM; no node ids] | 3 single glazed leaves, silver frames, arched transom glazing, grid curtain wall either side, two white columns of the pedway in front [seen sv 2024-06 (sv_gpu_NE_h205*, pano x3_hZCCN4GnUREsBrVqgrQ)]. Model: 3 x 1.05 m leaves, flat transom to 3.6 m (arch not modelled), 0.4 m recess, 1.3 m curtain grid. Leaf size, recess, door height [inferred]; no opener post (removed: not seen) |
| (20.0, 36.2) bicycle parking, customers only, level 0 | 25 m off the footprint | not modelled |

Eye-level camera: `ent_NE` (rendered by `build.py`); before/after in `renders/cmp_entrance_before_after.jpg`.

## Street View 2024-06 (view only, `refs/view_only/sv_gpu_*`) [seen sv 2024-06]

Pano at model (60.5, 0.2) looks SSW (h205) at the NE gable of the SE atrium arm (verified: bearing to the OSM door 210 deg, 14 m).
- Walls: tan/buff precast, colour ~(0.72, 0.65, 0.57) in the model, not cream. Windows: individual ~1.5 m squarish
  pairs with pale (white/silver) frames, blue-grey glass; wide piers between pairs. Model: pairs 3.4 m wide at 5.2 m pitch.
- Pedway soffit: ribbed metal deck at level 01, two white columns (rusty feet) 4 m apart in front of the doors.
- Not modelled / [inferred]: arched transom top, door hardware, bench, signs, bollards; atrium vault top (not visible);
  tan block left of the gable (HSC side, outside the footprint). The pano camera is ~7 m behind the URL point
  (the render matches with the camera at model (63.4, 6.5)).
- Tower window rhythm on faces other than NE and the NW end, parapet and roof colours: still [inferred] (no photo).
