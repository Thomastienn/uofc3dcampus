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
| Penthouse, a -8.1..19.3, o -1.8..8.6 | 8.85 .. 12.9, parapet 13.25 | [plan P1, lidar, sat]; set back 0.85 m from the NE fins [inferred] |
| RT link half | -0.3 .. 3.85, fascia to 4.2 | [OSM, lidar, seen sv1b] |
| Bridge half (landing + deck) | soffit 3.0, glass 4.9-6.9, roof 7.9 | [OSM, lidar]; bands [seen sv6]; deck on F02 |
| Ground | NE/SW lawn ~0, S end -0.9, SE -1.45, under bridge -1.3 | [lidar] |

## Faces
- SW (Jul 2026) [seen sv1, sv1b, sv1c, sv1d]: sawtooth of 3.04 m bays [plan]: each bay a blank
  angled panel and a flat window panel, separated by white smooth fins; one window per storey per
  window bay (about 1.05 x 1.6 m, white frames, double-hung with a mid meeting rail, blinds) [seen sv 2026-07 sv_S_close, sv_SW]. Low plinth band ~0.7 m with recessed panels, river-stone strip at the foot: band modelled, stone strip not [seen sv_S_close]. Panels pale yellow-cream pebble-dash
  (cf_stucco, tinted). Thin light coping. 13 bays + plain NW stretch behind the RT link.
- NE [seen UCalgary 2022, shade only]: same fin rhythm, 9 bays; the S part is CHD's party wall.
  Bay count and windows [inferred] from the SW face.
- SE end [seen sv6, sv6b]: same sawtooth, blank (no windows), two dark mesh grilles in adjacent
  bays near the middle; 5 bays [count inferred, ~11 fins seen].
- S end under the bridge landing [seen sv3b]: recessed dark entrance with steps; door size [inferred].
- NW end: party walls with CHF [inferred finish].
- Penthouse: plain cream walls, white coping [inferred; not visible from any pano]; roof door on
  the NW wall [inferred].
- Roofs: tan membrane on the main roof and penthouse, a few small hatches [sat]; gravel on the
  link and bridge [sat].
- RT link [seen sv1b]: glazed corridor walls with black mullions, dark ribbed fascia.
- Bridge [seen sv6, sv3]: cream concrete lower and upper fascias, glass ribbon with dark mullions,
  brown ribbed soffit, square cream columns (positions [inferred] from sv3b and sv6).

## Entrances
- `ent_S`: S end under the bridge landing, 2 leaves, dark frames, 4 steps down 0.9 m, no handrails. Position, recess ~2 m wide, cream jambs, flat lintel, 4 steps, no rails, no outside ramp/canopy [seen sv 2026-07: sv_S_a, sv_S_close, sv_S_under]; leaf count/colour/transom [inferred: dark recess]. No OSM node within 30 m of it.
- OSM `entrance=yes` nodes at (-25.8, 10.7) and (-22.0, 4.8) sit on the RT link's cut edge (RT side), (-11.3, 23.6) on the CHF party wall, (15.0, -2.1) beyond the NE wall in CHD: none modelled here [inferred to belong to RT/CHF/CHD].

## Known gaps
- Window size and the window-bay/blank-bay assignment (flat vs angled) are estimated from oblique
  panos; the real sawtooth is a plan simplification.
- NE face and penthouse unseen: all [inferred]. SE-end bay count inferred. No other doors seen on SW/SE faces.
- Horizontal panel joints of the pebble-dash panels not modelled.
