# AB reference pack

Art Building and Parkade, University of Calgary, 2975 University Way NW (opened October 1987).
A five-storey open-deck parkade (about 1 260 stalls) with the Department of Art and Art History
built on its top deck. The Art Building entrance is on parkade level 6. Architect not found.

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from the floor plans in `plans/`.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4970205
(51.0754985, -114.1301478). z = 0 = parkade level 1.

## Photos

Committable (`../refs/`):

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| ../refs/ref1_aerial_qyd.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd | CC BY 2.5 | Aerial from the S, high, winter; SE face (long) and SW face (short) plus the whole roof | Cream deck spandrels with dark open bands, stair towers at the corners and SE mid face, raised Art Building roof, 2 clusters of skylight monitor bars, NE strip of open top deck |

View only (`../refs/view_only/`, gitignored):

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| vo_ucparking_aerial.jpg | https://ucalgary.ca/ancillary/parking/parking-permits/find-parking (find_parking_hero_0.jpg) | University of Calgary | All rights reserved | Aerial from the ESE, summer; SE face and NE face plus the roof | White deck bands, dark glazed stair tower at mid SE face, level 6 in the same cream/dark banding as the decks, brown level 7 box with sawtooth monitors on the SW-middle part, lower level 6 roof NE of it, narrow open deck strip at the NE end |
| vo_esri_sat.jpg | Esri World Imagery export (0.2 m/px, 900 px around the centroid) | Esri and partners | Proprietary | Roof, near-vertical | Level 7 box outline, 8 sawtooth monitors (4 long + 3 + 1 short), exhaust stacks at the box SW edge, open deck strips at the NE (~7 m) and SW ends, bridge root at the N tip |
| kv/kv_159695437.jpg (+16 other KartaView frames, 2017) | https://kartaview.org (photo ids in ../work/kvurls.txt) | KartaView contributors | CC BY-SA 4.0 (not committed: only 1 partial view) | From the N road, looking S, through trees | Cream precast deck spandrels over deep dark openings with round columns, top level stepped back [seen, partial] |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| SE (long, ~100 m) | 1 (ref1) | 1 |
| SW (short, ~70 m) | 1 (ref1, raking) | 1 (Esri, leaning) |
| NE (short) | 0 | 1 |
| NW (long) | 0 | 1 (KartaView, partial through trees) |
| Roof | 1 (ref1) | 2 (UCalgary aerial, Esri) |

No ground-level photo with a free licence was found. Searched: Wikimedia Commons (geosearch
400 m, full text "Art Parkade", "Arts Parkade", "University of Calgary parkade"), Openverse
(Flickr + Commons; later blocked by a bot check), web search for UCalgary news, facilities,
parking and Arch Magazine pages (only interior photos), UCalgary digital collections (403).
Second pass (2026-11): web search on the building name, "Art Parkade", "Arts Parkade", the address,
1987/architect, campus tours, reddit, Flickr: no exterior photo beyond the two aerials. The 2016
entrance-mural article and Arch Magazine images are interior only. KartaView frames on the roads
around the parkade are mostly blocked by trees.

## Levels and heights

City of Calgary "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
struct_id 1383018: ground 1102.92 m (W side) to 1106.53 m, rooftop 1131.19 m at model
(-26.5, -13.1), i.e. at the SW edge of the level 7 box next to the exhaust stacks. With z = 0 at
the low ground, the top is **28.3 m** [city]. The storey split under it is [inferred].

| Level | z (m) | Source |
|---|---|---|
| Parkade levels 1-5 | 0.0-16.0, 3.2 m each | 5 decks [seen] in both aerials; 3.2 m storey [inferred] |
| Level 6 deck parapet | 16.0-17.1 | [inferred] |
| Art Building level 6 | 16.0-21.0 | [plan] F06 outline; 5.0 m storey [inferred] |
| Art Building level 7 | 21.0-25.5 (+0.6 parapet) | box [seen, Esri]; 4.5 m storey [inferred] |
| Sawtooth monitors | 25.5-27.3 | [seen] Esri / UCalgary aerial; 1.8 m height [inferred] |
| Exhaust stacks | 25.5-28.2 | [seen] Esri; top = city rooftop [city] |

The ground rises about 3.6 m from the W side to the N (city ground points); the model sits on a
flat z = 0 [inferred].

## Massing

- **Parkade footprint**: OSM way/4970205 [plan] (F01-F05 plan footprints vs OSM IoU 0.96).
  Faces: per deck a 1.1 m cream spandrel over a 2.0 m dark open band [seen].
- **Stair towers**: 6 boxes about 6 x 3.2 m from F06 (corners S, E, W, N tip, mid SE, mid NW)
  [plan], aligned to the F05 stair notches. They rise 3.2 m above the deck [inferred]. Mid SE tower
  is dark glazed [seen, vo]; the E-end tower and the tower beside the main entrance are dark glazed
  with grid mullions [seen sv Jul 2026]. The other 3 stay cream [inferred, no photo; vo aerial said corner
  towers cream].
- **Esri lean**: the image shows the SW facade as a ~10 m strip for ~17 m of height, so roof
  features are displaced toward the NE by about 0.6 m per m of height. Positions read off the
  image are pulled back along the long axis by 0.6 x (height above the deck rim) in build.py.
  With that correction the box spans 10-70 % of the SE face, as in the UCalgary aerial (without it,
  75 %).
- **Level 6 block**: F06 main outline [plan], placed by the layout stair ties. Its 6 stair boxes
  sit within 2 m of the F05 stair notches; the model shifts F06 by the mean residual (0.4, 0.55) m
  and each stair box onto its notch. After the shift the block is set back about
  14 m from the SW face [seen, Esri], 6 m from SE and 4 m from NW. Its NE end is moved 4.1 m
  toward the NE: the Esri roof ends 7 m inside the NE face (before the lean correction), not 14 m
  [seen]. The open strip at the NE end is the hatched deck in the Esri image [seen]. The
  bump at the N tip is the root of the pedestrian bridge [seen, Esri]. Walls: cream band over a dark
  window band, like the decks [seen, vo] (not brown).
- **Level 7 box**: F07 outline (51 x 56 m) with its small stair bump on the SW face [plan], moved
  so that it matches the Esri roof: 9 m NE along the long axis on the image (3.96 m after the lean
  correction) and 2.25 m SE so its SE wall stands 0.2 m proud of the level 6 SE wall [seen].
  The SW edge is 30-35 m and the NE edge 21-26 m from the end faces. Dark brown cladding [seen, vo].
- **Roof**: 8 north-light sawtooth monitors [seen, Esri + vo]: 4 x 16 m in the SW half, 3 x 12 m
  plus 1 x 7 m in the NE half, glazing facing NW [seen as the dark side]; 3.2 m wide, 1.8 m high
  [inferred]. Exhaust stacks (3 x 6 m) at the box SW edge [seen]. Other small rooftop units are omitted.

## Per face

- **SE**: deck bands, corner towers, dark mid tower [seen]; level 6 banded like the decks, brown
  level 7 box wall above it [seen, vo].
- **SW**: deck bands [seen, ref1 raking, Esri lean]; level 7 box face with stair bump [plan].
- **NE**: deck bands, level 6 roof lower than the level 7 box, narrow open deck strip [seen, vo + Esri].
- **NW**: cream deck spandrels over deep dark openings [seen, KartaView, partial]; NW mid stair
  tower [plan]. The pedestrian bridge leaving the N tip toward the NNW is not modelled (only its root).

## Entrances (archkit remodel)

OSM nodes not queried (Overpass blocked); positions from `osm_doors.py AB` (osm_paths.json), snapped to
the footprint edge index (ring as `mk.ring`). Door positions [seen: OSM tags]. Eye-level photos: Google
Street View Jul 2026 (view-only, refs/view_only/SHOTS.md, never committed); no free photo exists.
Main and bike looks are [seen sv Jul 2026]. The 3 stair doors have no photo (trees block every pano):
look [inferred] (open level-1 band, hole z 0-2.1, 2.0 m head, recessed storefront, dark leaves).

| Entrance | OSM tags | Edge, u | Model |
|---|---|---|---|
| Main, N tip (bridge root) | entrance=yes, level 1 and level 0 (two nodes 0.2 m apart) | 39 u 0.0 / 37 u 3.2 | [seen sv Jul 2026] ~2-storey (6.4 m) dark glazed lobby front over edges 37-40: pair of 0.95 m leaves with dark frames and glass (leaf width, handles [inferred]), 2.4 m door head with transom bars, glazed flanking panels, flush apron, no steps/canopy at ground; covered link above: concrete slab 0.7 m, cedar (dark slatted in the photo) soffit at z 6.4, projecting 2.6 m, 2 square 0.6 m concrete pillars at the front edge (the real link runs much further N [seen], not modelled); cam `ent_N`, view-only `sv_main_z` |
| Secured bicycle parking, E | entrance=secondary, level 0 | 18 u 1.2 | [seen sv Jul 2026] single glazed leaf (0.8 m [inferred]), dark frame, recessed in the dark ground band, no canopy, no steps, flush; signs, handle and bike racks inside seen but not modelled; cam `ent_E` |
| Stair, W | entrance=staircase, door=hinged, level 0 | 53 u 0.8 (modelled on edge 54: 0.83 m wall too short) | single leaf, cam `ent_W` |
| Stair, SW-mid | entrance=staircase, door=hinged, level 1 | 47 u 1.8 (modelled on edge 48) | single leaf, cam `ent_SWmid` |
| Stair, NE-mid | entrance=staircase, door=hinged, level 1 | 29 u 4.9 | single leaf, cam `ent_NEmid` |

The Art Building entrance proper is on parkade level 6, not on the OSM ring [inferred, no node].

## Facade build

Per deck: lo = flat cream spandrel + flat dark band; md = dark band recessed 0.5 m, spandrel box
0.06 m proud, level 6 window band as a dark curtain with 3 m bars; hi = round columns (r 0.28, one
per ~7.2 m of wall, behind the spandrels [seen KartaView, partial]). Level 7 box: darkened brown brick
tile with thin vertical joint piers [inferred]. Heights unchanged (city data); LiDAR not re-read.

## Trim tiles

No open-parking-deck tile in the kit: faked with `cf_trim_dark` (openings) and `cf_precast_cream`
(spandrels, tinted 0.97/0.95/0.90). No dark brown cladding tile: `cf_brick_brown` darkened. Monitor
glazing and tower glass = `cf_glass_dark`, monitor slopes `cf_concrete_grey`.
