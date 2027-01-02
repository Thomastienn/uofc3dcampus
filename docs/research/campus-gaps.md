# Visible gaps on the 3D map (main campus)

Research note for campusfinder (UCalgary main campus only), 2026-12-02.
Question: which visible things on the main campus does the 3D map lack? Food, shop and ATM data are
covered elsewhere.

## Method

- OpenStreetMap through Overpass, everything inside way/4814074, cut to the core campus with
  `in_core()` from `scripts/fetch_osm.py`. Compared with `models/*/meta.json`, `data/campus.json`,
  `data/osm_ground.json` (main checkout, generated) and `viewer/src/map/`.
- UCalgary main campus map PDF (dated 2023-07-24) and UCalgary web pages (see "Sources").
- Esri World Imagery, viewed only. Nothing from it is stored here except positions marked "aerial".
- Google Street View did not load in the headless browser, so nothing was checked at street level.
- The running viewer was not opened. "Not on the map" is read from the data and the code.
- `models/_structures/INVENTORY.md` (2026-11-29) listed many of the small items. Its "not modelled"
  rows are partly stale; the rows below were rechecked against the `models/` folders.

Coordinates are the centre of the OSM element's bounding box unless marked "aerial" (about 3 m).
Effort: S = one small model or a few lines, M = one building or a viewer/data change, L = several days.

## Gap list, most valuable first

Building codes in rows 1-9 are the ones on the UCalgary map. `CD` (Cascade Hall) is not `CDC`
(Child Development Centre). None of these has a floor plan in `data/`, so `extract_plans.py` cannot
run: build from the OSM footprint. A folder with `name` and `centroid_latlon` in `meta.json` also
becomes a search place, as the `ART_` models do. Heights and levels are OSM tags.

| # | Item | What it is | Lat, lon (OSM id) | Why it matters | Effort | Model folder | Sources |
|---|---|---|---|---|---|---|---|
| 1 | Crowsnest Hall | residence, 11 levels, 35 m | 51.07916, -114.13491 (way/265524575) | tall landmark north of Kinesiology; the whole building is missing | M | `CR` | OSM, UCalgary map, aerial |
| 2 | Yamnuska Hall | residence, H-shaped, 7 levels, 18 m | 51.07515, -114.13727 (way/165680964) | large block on 24 Ave; blank ground today | M | `YA` | OSM, UCalgary map, aerial |
| 3 | Kananaskis Hall | residence, three wings, 7 levels, 25 m | 51.07533, -114.13483 (way/25619423) | first-year residence, seen from the Dining Centre | S | `KA` | OSM, UCalgary map, aerial |
| 4 | Rundle Hall | residence, 7 levels, 25 m | 51.07505, -114.13275 (way/25619424) | marks the University Gate entrance; same era as Kananaskis, so reuse its parts | S | `RU` | OSM, UCalgary map, aerial |
| 5 | Cascade Hall | residence, 5 levels, 20 m | 51.07603, -114.13744 (way/25619413) | closes the west end of residence area, next to the courts | M | `CD` | OSM, UCalgary map, aerial |
| 6 | Aurora Hall | residence, triangular, 9 levels, 26 m | 51.07490, -114.13404 (way/392876765) | distinctive shape on 24 Ave | S | `AU` | OSM, UCalgary map, aerial |
| 7 | International House | residence, bent slab, 23 m | 51.07615, -114.13281 (way/273190755) | beside the Dining Centre and Rozsa; also the Residence Services address | M | `IH` | OSM, UCalgary map, aerial |
| 8 | Glacier Hall | residence, 3 levels, 11.5 m, pitched dark roofs | 51.07564, -114.13592 (way/25619419) | fills the middle of the residence area | M | `GL` | OSM, UCalgary map, aerial |
| 9 | Olympus Hall | residence, 4 levels, 13 m, pitched dark roofs | 51.07501, -114.13579 (way/25619421) | pair with Glacier | M | `OL` | OSM, UCalgary map, aerial |
| 10 | Education Tower to Scurfield Hall bridge | enclosed level-2 skybridge | 51.07721, -114.12565 (way/106778987) | indoor route between two buildings that looks disconnected | S | `BR_EDT_SH` | OSM, aerial |
| 11 | Transit shelters not drawn | 9 of 12 OSM `shelter_type=public_transport` ways have no shelter at their position | e.g. 51.07658, -114.12301 (way/1353419647); 51.07719, -114.12277 (way/1353419636); 51.07835, -114.13601 (way/272968617); also way/1353419555, 1353419622, 1353419624, 1353419626, 1353419627, 1353419628 | the viewer only draws shelters on bus stop nodes with `shelter=yes`; some of these ways are over 150 m from any stop | S | none: emit the ways in `fetch_osm.py ground`, reuse the shelter mesh in `map/ground/dressing.ts` | OSM, `data/osm_ground.json` |
| 12 | Outdoor stairs | 95 `highway=steps` ways in scope (some indoor), 65 with `step_count`; drawn like flat paths | e.g. 51.08048, -114.13399 (way/270494998, stairs and ramp by CCIT); 51.07995, -114.13172 (way/492187652, 25 steps); 51.07819, -114.13091 (way/1319985101, 18 steps by MSC); 51.08214, -114.13135 (way/265521104) | step-free routing and orientation; the wide terraced stairs by Swann Mall are a landmark | M | none: a `steps` line kind in the ground bake; skip `indoor=yes` ways | OSM, `line_kind()`, aerial |
| 13 | Main entrance sign | sign at 2500 University Dr NW | 51.07492, -114.12823 (node/5517415709) | first thing seen at the south entrance, next to the Arch | S | `ART_SIGN_MAIN` | OSM; needs photos |
| 14 | Numbered entrance signs | wayfinding signs 1-3 | 51.07540, -114.12317 (node/5517415707); 51.07488, -114.12702 (node/5517415708); 51.07453, -114.13114 (node/5517415710) | drivers and visitors are directed by entrance | S | `ART_SIGN_GATES` | OSM; needs photos |
| 15 | Cenovus Spo'pi Solar House | small building with floor plan, no exterior | 51.07977, -114.13367 (way/270496858) | searchable building that has no shell in Lot 13 | S | `CSSH` | OSM, `data/CSSH.json`, UCalgary map |
| 16 | Octagonal gazebo | pavilion with pyramid roof, Rozsa / KNA side | 51.07667, -114.13145 (no OSM element; aerial) | easy meeting point at the Rozsa entrance | S | `STR_GAZEBO_RC` | aerial, INVENTORY.md |
| 17 | Outdoor patios and seating areas | MSC patio, seating northeast of Scurfield Hall, Dining Centre garden seating; none is drawn | 51.07858, -114.13154 (way/1321861540); 51.07767, -114.12423 (way/1354271927); 51.07592, -114.13425 (way/1327647048); nodes 12259750117, 12282857785 | liveliness; places people arrange to meet | S | none: hand-place `_props` picnic tables and benches | OSM, aerial |
| 18 | Red Adirondack chairs | more than 200 movable chairs, added spring 2026 | no OSM element; positions not published | the most visible new colour on the lawns | S | `_props/adirondack.glb`; place only where seen in photos or on site | UCalgary news 2026-04-29 |
| 19 | MSC Parkade entrance | underground parkade; only a text marker exists | 51.07829, -114.13170 (way/1320493283, area); marker node/301299721; OSM maps no entrance | drivers need the ramp, not the centre of the lot | S | `STR_MSC_RAMP` | OSM, UCalgary map, parking page; ramp position needs a survey |
| 20 | Plaza between MFH and PF | circular planter, curved benches and a memorial | 51.07715, -114.12790 (node/2762720947) | clear meeting spot on the Swann Mall route | S | `ART_PLAZA_MFH` | OSM, aerial; identify the memorial first and drop it if sensitive |
| 21 | Vent structures between EDC and PF | two large ventilation shafts | 51.07709, -114.12677 (way/1353551623); 51.07717, -114.12685 (way/1353551745) | large solid objects beside a walkway | S | `STR_VENT_EDC_PF` | OSM, aerial |
| 22 | Field 1 | grass pitch with goals; flat colour only | 51.07821, -114.13808 (way/189431061) | the one large field without a model | S | `SPT_FIELD_1` | OSM, UCalgary map, aerial |
| 23 | Taylor Institute entrance canopy | two-storey roof over the entrance walk | 51.07928, -114.13094 (way/1354271929) | shows where the entrance is | S | `STR_TI_CANOPY` | OSM, aerial |
| 24 | EEEL north canopy | free-standing roof, 24 x 6 m | 51.08127, -114.13010 (way/1041852407) | cover on the 32 Ave side | S | `STR_EEEL_CANOPY` | OSM, aerial |
| 25 | Painted rock by the Dining Centre | OSM `artwork_type=stone` | 51.07607, -114.13413 (node/12259750121) | the other two rocks are modelled | S | `ART_ROCK_DC` | OSM; confirm by photo |
| 26 | Swann Mall reedbeds | two managed wetland beds; not drawn | 51.07824, -114.12959 (way/1328298176); 51.07838, -114.12912 (way/1328298175) | `area_kind()` drops `natural=wetland` | S | none: one line in `osm_kinds.py` | OSM, aerial |
| 27 | Swann Mall and TFDL striped paving | wide banded stone paving | 51.07780, -114.13149 (relation/18112239, one plaza area) and unmapped parts (aerial) | the look of the central campus; done 2027-01-02 (`viewer/src/life/nature/ground/bands.ts`) | M | none: ground material | aerial, `data/osm_ground.json` |
| 28 | Artwork east of Administration | unnamed installation | 51.07866, -114.12752 (node/2762619929) | local landmark | S | `ART_AD_E` | OSM; identify first |
| 29 | Untitled (1974), John Crate and Bog Spaetgens | artwork "near the Earth Sciences building" | no OSM element found | on UCalgary's art page; no `ART_` folder names these artists | S | `ART_UNTITLED_ES` | UCalgary art page; position and indoor/outdoor unconfirmed |
| 30 | Second artwork node south of EEEL | unnamed, beside "Nature is an Eternal Mystery" | 51.08077, -114.12994 (node/10139147845) | check whether it is a second piece | S | extend `ART_NATURE_MYSTERY` | OSM; confirm by photo |
| 31 | Grounds Building | building with floor plan, no exterior | 51.07951, -114.14070 (way/271935828) | west edge of the fields | S | `GR` | OSM, `data/GR.json`, UCalgary map |
| 32 | Trailer B, Math Sciences | building with floor plan, no exterior | 51.08031, -114.12816 (way/119876217) | east of MS; this is INVENTORY.md's unnamed `STR_SERVICE_MS_E` | S | `TRB` | OSM, `data/TRB.json`, UCalgary map |
| 33 | General Services Building and Materials Handling | two service buildings with floor plans, no exterior; west of the `in_core` cut but on the UCalgary map | 51.07623, -114.14403 (way/271935037); 51.07644, -114.14334 (way/652311075) | rarely visited | S | `GS`, `MF` | OSM, `data/`, UCalgary map |
| 34 | ICT to Engineering A link | enclosed bridge, levels 1-3 | 51.08036, -114.13121 (way/1328267241) | check the ICT and ENA models for overlap first | S | `BR_ICT_ENA` | OSM |
| 35 | Footbridge west of TFDL | small open deck over a sunken area | 51.07730, -114.13097 (way/1323347175) | on a busy walking line | S | `BR_TFDL_W` | OSM |
| 36 | Field 3 | small grass pitch | 51.07656, -114.13801 (way/189431068) | minor | S | `SPT_FIELD_3` | OSM, aerial |
| 37 | Smaller vent shafts | along MFH, west of PF, between MTH and SH, five around MSC | 51.07676, -114.12819 (way/1353551704); way/1329761821; way/1303983256; way/1327648500-502, 1328256897-898 | minor obstacles | S | `STR_VENT_SMALL` | OSM |
| 38 | Kiosk beside the gazebo | small pyramid-roof booth | 51.07651, -114.13190 (no OSM element; aerial) | minor | S | `STR_KIOSK_RC` | aerial |
| 39 | Unidentified kiosk and hut | round white roof north of KNB; small hut north of ST | 51.07976, -114.13366 and 51.08017, -114.12790 (no OSM element; aerial, INVENTORY.md) | minor; may be temporary | S | `STR_KIOSK_LOT10E`, `STR_HUT_ST_N` | INVENTORY.md |
| 40 | Playgrounds by the Child Care Centre | two playgrounds, drawn as grass | 51.07814, -114.12439 (way/1552357218); 51.07852, -114.12421 (way/1552357219) | probably private | S | `SPT_PLAYGROUND_CC` | OSM |
| 41 | Community garden | long strip of beds, drawn as grass | 51.07602, -114.14026 (way/608719671) | liveliness | S | `STR_GARDEN_BEDS` | OSM |
| 42 | Geomatics Monument | survey monument with plaque | 51.07993, -114.13197 (node/12247594857) | tiny | S | `ART_GEOMATICS` | OSM |
| 43 | Field 6 sideline huts, Field 3/4 light poles | scorer hut, shed, benches; about 8 poles | 51.07753, -114.14012 (no OSM element; aerial) | minor | S | extend `SPT_FIELD_6`, `SPT_FIELD_4` | `_structures/FOLLOWUPS.md` |

## Wrong things seen along the way

| What | Evidence | Fix |
|---|---|---|
| OSM way/1323366094 is tagged `building=university`, but it covers the open circular plaza between MFH and PF | aerial overlay | do not extrude it |
| `STR_HUT_LOT_NW` has no OSM id in `meta.json`; OSM way/122800126 (51.08102, -114.13464) sits on it | position match | add the id |
| CHC sits 3-4 m off the OSM Craigie Hall end | `_structures/FOLLOWUPS.md`; `fix/alignment` does not change `CHC/build.py` or `CHC.glb` | re-register CHC |
| EEEL north wing, SB west podium bump, MS north vestibule were logged as wrong | `_structures/FOLLOWUPS.md`; unmerged `fix/alignment` changes `SB` and `MS` builds and `EEEL.glb` | recheck after that merge (not checked here) |
| The 2023 UCalgary map still shows Varsity Courts | UCalgary pages give 2026-07-31 as the final move-out; the land goes to University District | do not model it; demolition state not confirmed |
| Zipper: outdoor or indoor? | the UCalgary landmarks page says outside Science Theatres, the art page says the lobby; node/12254026413 lies inside the ST footprint | confirm on site before modelling |

## Not checked, or left out on purpose

- Checked 2026-12-02 and modelled: `GS`, `MF` (row 33), way/605381836 (`STR_HUT_OVAL_W`),
  way/1323546557 (loading-dock canopy, part of `ENC`), way/35961873 (`STR_LINK_KNB`).
- Checked and not modelled: way/1325584702 (`level=-1`, gravel roof at grade beside the Olympic Oval),
  way/1326192796 (open steel frame north of ST, use unconfirmed), way/1303614746 (small shed east of MF),
  fenced equipment pad east of way/605381836, generator enclosures by the ENC dock.
- Not listed: religious and ceremonial sites, political or advertising items, commercial kiosks,
  indoor art, University District (west of the cut), McMahon Stadium and other land off campus.
- A third-party tender listing (March 2026) mentions two new residence buildings. No UCalgary
  announcement was found, so they are not listed.

## Sources

- OpenStreetMap, (c) OpenStreetMap contributors, ODbL: <https://www.openstreetmap.org/way/4814074>
- UCalgary main campus map: <https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/teams/157/UCalgary-Main_Campus_Map-20230724.pdf>
- Parking lots and parkades: <https://www.ucalgary.ca/ancillary/parking/parking-permits/find-parking>
- Residences opening news: <https://ucalgary.ca/news/two-new-residence-buildings-open-campus>
- Art at UCalgary: <https://discover.ucalgary.ca/portal/exploreartatucalgary>
- Landmarks: <https://discover.ucalgary.ca/portal/landmarks>
- Red Adirondack chairs: <https://ucalgary.ca/news/take-seat-red-adirondack-chair-main-campus>
- Varsity Courts decommissioning: <https://ucalgary.ca/ancillary/residence/current-residents/varsity-courts/varsity-decommissioning>
- Tender listing (unconfirmed): <https://projects.constructconnect.com/details/7452448-ipd-structural-engineering-partner-new-student-residence-buildings>
- Esri World Imagery (viewed only, not stored)
