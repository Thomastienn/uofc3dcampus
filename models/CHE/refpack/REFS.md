# CHE (Craigie Hall Block E) reference pack

Marks: [seen] in a photo or Street View, [plan] floor plans, [lidar] NRCan HRDEM 1 m (2020),
[sat] Esri World Imagery, [OSM], [inferred] deduced, not seen.

## Sources and dates
- Street View, UC Geospatial panoramas dated Jul 2026 (Google Maps, view only): pano 51.076371,
  -114.1304324 (SW lawn, model (-17.2, -7.4)): SW face and RT link (sv1, sv1b, sv1c, sv1d); pano
  51.0761539, -114.1301745 (under the bridge, model (0.9, -31.6)): S entrance, bridge soffit (sv3*);
  pano 51.0761107, -114.1300453 (model (9.9, -36.6)): bridge and SE end (sv6, sv6b). No pano in the
  NE (south) courtyard: probed ~16 points, none found.
- UCalgary news photo of the south courtyard (2022, view only): NE face, in shade.
- Qyd aerial (Wikimedia Commons, CC BY 2.5, undated, older): massing, penthouse (ref1).
- Esri World Imagery z20 (view only, date unknown, leans ~3 m NE): roofs.
- NRCan HRDEM LiDAR 2020 (`refs/view_only/lidar_heights.txt`): datum 1107.22 m asl; main roof
  10.3 m, penthouse 14.7 m, RT link roof 5.3 m, bridge roof 9.4 m over datum.

## Frame and footprint
- Origin: vertex-mean centroid of the CHE plan outlines (no per-block OSM ring), centroid_latlon
  51.0764383, -114.1301872. z = 0 = floor 01 = datum + 1.45 m (NE/SW lawn level) [lidar, seen sv1].
- The bar is drawn on its own grid: a along the long axis (bearing 151 deg), o across (+o = NE).
- Footprint: the F02 plan outline [plan] regularised: long walls at o = +-9.45 (flat bays), SE end
  a = 20.2, NW end a = -27.5 / -24.2 with the CHF jog at a = -28.37 (old model's 5 cm cut kept).
- Shared walls: CHD abuts the NE wall from a ~8.4 to the SE corner (party wall, plain stucco);
  CHF abuts the NW end (party walls, plain). RT link (OSM way/35961860) and the bridge to the Art
  Building (OSM way/1323994778): CHE halves modelled, same rings as the old model.

## Massing
| Part | z (m) | Mark |
|---|---|---|
| Main bar, 2 storeys | base -1.5, roof 8.85, parapet/fins 9.3 | [lidar] roof; storeys [seen sv1] |
| Penthouse, a -11.2..16.2, o -1.95..8.2 | 8.85 .. 12.9, parapet 13.25 | [lidar, aerial 2026-09] |
| RT link half | -0.3 .. 3.85, fascia to 4.2 | [OSM, lidar, seen sv1b] |
| Bridge half (landing + deck) | soffit 3.0, glass 4.9-6.9, roof 7.9 | [OSM, lidar]; bands [seen sv6]; deck on F02 |
| Ground | NE/SW lawn ~0, S end -0.9, SE -1.45, under bridge -1.3 | [lidar] |

## Faces
Remodelled 2026-12-21. Precast bay, shared with CHF: smooth cream ribs 0.24 m wide, 0.26 m proud, every 1.525 m; between
them exposed-aggregate strips. Camera pose, rib pitch, window and ledge heights fitted to `sv_SW.png` (+-0.1 m).
- SW [seen sv_SW, sv_S_close, RT sv_E_far, 2026-05]: windowless strips (one panel per storey, foot flaring out 0.1 m, so a
  ledge shows at z 4.45) alternate with window strips: 1.1 x 1.75 m, white frame, horizontal meeting rail, pale blinds, sills at
  1.38 and 5.65. 14 window strips; the plan's saw-tooth folds are these strips [plan]. Cream head band and foot. Walls and coping
  run straight [aerial 2026-09]. The upper window of the last strip is left out: the bridge landing covers it.
- SE end [seen sv_SE_b 2026-05, aerial 2026-09]: 11 windowless strips; the 6th and 7th are grey-green cast screens; plinth with
  sunk panels. The last 1.9 m towards CHD is plain [inferred].
- NE: ribs [seen in the aerial 2026-09]; 9 window strips and their position [inferred from SW and plan].
- NW end: party walls with CHF [inferred finish].
- Penthouse walls: plain [inferred]; roof door on the NW wall [inferred].
- Roof [aerial Sep 2026]: grey-beige gravel with raised light metal joints, a paler strip beside CHF behind a low wall. Penthouse
  a -11.2..16.2, o -1.95..8.2 [aerial, LiDAR 2020]; the P1 plan placement was about 3 m too far SE.
- RT link [seen RT sv_E_far 2026-05]: olive-brown ribbed fascia, dark glass, brown frames with a rail at 1 m, buff brick pier at CHE.
- Bridge [seen sv_S_a, sv_SE_b 2026-05]: tan aggregate fascias, the lower one in two bands; dark glass, brown ribbed soffit.
  Outline [OSM]: sv_S_close suggests the landing starts about 2 m nearer the S corner; trees hide it from the air and LiDAR.

## Entrances
- `ent_S`: S end under the bridge landing. Cream portal round an open recess 2.2 m wide, dark stone walls, steps up inside it to the door 3 m behind the face, no rails [seen sv_S_close, sv_S_under 2026-05]. Centre a = 17.85 [plan F01 stair 102Z, sv_S_close]; it was 1.15 m further NW before. Two leaves [count inferred]. No OSM node within 30 m.
- OSM `entrance=yes` nodes at (-25.8, 10.7) and (-22.0, 4.8) sit on the RT link's cut edge (RT side), (-11.3, 23.6) on the CHF party wall, (15.0, -2.1) beyond the NE wall in CHD: none modelled here [inferred to belong to RT/CHF/CHD].

## Known gaps
- NE face and penthouse walls: no photo. CHD abuts the NE face from a ~8.4.
- River-stone strip at the foot of the SW face not modelled.
