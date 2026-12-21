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

## Remodel of 2026-12-21: what changed and why

| Item | Now | Source |
|---|---|---|
| Deck faces | five cream spandrels about 1.9 m tall with a joint at mid height; gaps about 1.2 m on the middle decks, 1.8 m under the top deck, 2.2 m at the ground (were 1.1 m spandrels, 2.1 m gaps) | [seen sv_bike, sv_bike_z, sv_main_z; BR_AB_CHE sv_W_mid, Jul 2026]; SE: top deck seen on sv_SE, Jul 2026, the rest and SW [inferred: only seen from above, ref1 and aerial Sep 2026] |
| Columns | square cream, 0.7 m wide, about 10 m apart, behind the spandrel line, seen only in the gaps (were round and poked through) | [seen sv_bike, sv_W_mid, Jul 2026] |
| N tower | closed 9.5 m square tower, 21.2 m high, 8 m over the bridge roof: brown glass grid on NW and NE, blank jointed cream concrete on SW (was open deck bands with a box on top) | [seen BR_AB_CHE sv_W_zoom, sv_W_mid, sv_E_near2, Jul 2026; lidar roof 20.7-21.0]; concrete joints 0.92 m apart measured on sv_W_zoom |
| Main entrance | tall glazed lobby in that tower behind a concrete frame (2 pillars, beam) that carries the end of the bridge (was a separate slab at z 6.4) | [seen sv_main_z, sv_W_zoom, Jul 2026] |
| Stair towers | one glazed front each, brown glass in a bronze grid with a dark cap row; other sides and tops cream | E: short E end, 2 lights by 13 rows [seen sv_bike, Jul 2026]; N: [seen sv_main_z]; S and SE-mid: dark SE front [seen sv_SE, Jul 2026; ref1]; W and NW-mid: [inferred] from the others |
| Stair doors | moved from the footprint line onto the glazed fronts of the W, NW-mid and N stair towers: they were buried inside the towers | position [seen: OSM], look [inferred] |
| Level 6 and 7 walls | brown horizontal siding (were cream bands and brown brick) | [seen BR_AB_CHE sv_W_mid, NW face; sv_SE, SE face, both Jul 2026]; level 7 has a darker upper band and one window group over the SE-mid tower [seen sv_SE]; windows on the NW faces: one pair seen, 7 m rhythm [inferred] |
| Roofs | grey-tan gravel 155,150,133; brown ribbed monitor roofs, glazing to the NW | [seen aerial Sep 2026] |

Aerial Sep 2026 = data/ref/pictometry_2026 (S third of the building only; git-ignored).

## Levels and heights

NRCan HRDEM LiDAR 2020 (`lidar_heights.py AB`, datum 1103.65 m = the low ground = z 0) [lidar]:

| Level | z (m) | Source |
|---|---|---|
| Top deck (level 6 floor) | 16.2 | [lidar], rim 17.1 |
| Stair towers | 19.2 | [lidar] 18.4-19.7 |
| Level 6 roof, N tower roof | 20.7 (parapet 21.2) | [lidar] |
| Level 7 roof | 25.2 (parapet 25.6) | [lidar] |
| Monitors | 26.8-27.4 | [lidar] 26.2-27.7 |
| Lower decks | tops of the spandrels at 4.1, 7.2, 10.3, 13.4 | measured on sv_bike against the 19.2 m tower |

The City of Calgary high point (1131.19 m, 27.5 m over this datum) is a monitor ridge, not an exhaust stack: the
stack box of the older model is gone. The real ground rises about 3 m to the N entrance [lidar]; the viewer's
terrain is flat under the building, so the model stands on z = 0 all round.

## Massing

- **Parkade footprint**: OSM way/4970205 [plan] (F01-F05 plan footprints vs OSM IoU 0.96). LiDAR puts the top deck
  edge about 2 m inside it on the SW face; not modelled.
- **Stair towers**: 6 boxes about 6 x 3.2 m from F06 [plan], on the F05 stair notches.
- **Level 6 block**: F06 main outline [plan], shifted (0.4, 0.55) m onto the stair notches; its NE and SE edges are
  moved to the LiDAR roof edge. Its N neck runs into the N tower.
- **Level 7 box**: 55.7 x 59.5 m rectangle with the stair bump on the SW face [lidar].
- **Roof**: 8 north-light monitors, 5 larger rooftop units, at their LiDAR places; types from the aerial [lidar, seen].

## Entrances (archkit remodel)

OSM nodes not queried (Overpass blocked); positions from `osm_doors.py AB` (osm_paths.json), snapped to
the footprint edge index (ring as `mk.ring`). Door positions [seen: OSM tags]. Eye-level photos: Google
Street View Jul 2026 (view-only, refs/view_only/SHOTS.md, never committed); no free photo exists.
Main and bike looks are [seen sv Jul 2026]. The 3 stair doors have no photo (trees block every pano):
look [inferred].

| Entrance | OSM tags | Edge, u | Model |
|---|---|---|---|
| Main, N tower | entrance=yes, level 1 and level 0 (two nodes 0.2 m apart) | NW wall of the N tower, u 3.6-6.0 | [seen sv_main_z, Jul 2026] pair of 0.95 m leaves with dark frames and glass (leaf width, handles [inferred]), 2.4 m door head, 7.5 m dark glazed lobby front, flush apron, no steps; concrete frame 1.9 m in front under the bridge soffit (z 8.0); cam `ent_N`, view-only `sv_main_z` |
| Secured bicycle parking, E | entrance=secondary, level 0 | 18 u 1.2 | [seen sv Jul 2026] single glazed leaf (0.8 m [inferred]), dark frame, recessed in the dark ground band, no canopy, no steps, flush; signs, handle and bike racks inside seen but not modelled; cam `ent_E` |
| Stair, W | entrance=staircase, door=hinged, level 0 | 53 u 0.8; modelled on the front of the W stair tower | single leaf, cam `ent_W` |
| Stair, SW-mid | entrance=staircase, door=hinged, level 1 | 47 u 1.8; modelled on the front of the NW-mid stair tower | single leaf, cam `ent_SWmid` |
| Stair, NE-mid | entrance=staircase, door=hinged, level 1 | 29 u 4.9; modelled on the front of the N stair tower | single leaf, cam `ent_NEmid` |

The Art Building entrance proper is on parkade level 6, not on the OSM ring [inferred, no node].

## Facade build

lo = flat bands, dark gaps and column strips; md = dark deck wall 0.5 m behind the spandrels, spandrel top and bottom
faces, mid joint, columns with depth, bars on the glass; hi = rooftop units, joints of the N tower wall, door leaves.
No parking-deck tile in the kit: the gaps are `cf_trim_dark` darkened. Siding = `cf_concrete_board` (0.15 m horizontal
boards) tinted brown. Tower glass = `cf_glass_clear` tinted brown.
