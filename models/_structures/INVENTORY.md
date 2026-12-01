# Campus structures inventory (core main campus)

Master list of non-building structures to model. Scope as in `BRIEF.md`: inside OSM `way/4814074`
and east of longitude -114.1405 (see "Scope notes" at the end).

Sources, 2026-11-29:
- `osm_inventory.json` (Overpass dump), campus polygon `way/4814074` and way geometry fetched from
  Overpass on 2026-11-29. Data (c) OpenStreetMap contributors, ODbL.
- Esri World Imagery, zoom 18-19, viewed at 0.3-0.5 m/px. Used for the [gap] rows and sizes.
- UCalgary pages ("Explore art at UCalgary", "Landmarks", Swann Mall news) and The Gauntlet,
  for artwork names.
- Already modelled (2026-11-29): five ART_ folders were being built in parallel
  (ART_CATHEDRAL_EVENING, ART_GARDEN_OF_LEARNING, ART_MAGYAR_GATEWAY, ART_PRAIRIE_CHICKEN,
  ART_UCALGARY_ARCH). Their rows say "folder exists". Also checked: `models/*/meta.json`
  (`osm`, `osm_ways`, `osm_link`, `osm_bridge`) and a grep of `models/*/build.py`.

Columns:
- Code: proposed folder name (prefixes from `BRIEF.md`). `PROP_*` names a street-furniture prop,
  because `BRIEF.md` has no prefix for it; where `models/_props/` already has a matching .glb it is
  named in brackets. `-` means no new model.
- OSM: element id, or [gap] when OSM does not map it.
- Lat/lon: OSM centre, or a point read off the aerial for [gap] rows (about 3 m accuracy).
- Size: rough footprint in metres. For OSM ways it is the bounding box, so diagonal items read
  large.
- Nav: high = seen from main paths, distinctive, or a meeting point. med = seen locally. low = hardly
  noticed.
- Wave: 1 = bridges, artwork, signs. E = street-furniture props. C = canopies, shelters, sheds, vents.
  D = sports. `-` = already modelled or no model.
- Status: what exists in `models/` now.

## 1. Bridges and skybridges (BR_)

| Code | Name | Kind | OSM | Lat, lon | Size (m) | Nav | Wave | Status |
|---|---|---|---|---|---|---|---|---|
| BR_HNSC_TFDL | Hunter Student Commons to Taylor Family Digital Library skybridge | enclosed skybridge, level 2, underside 8 m, top 12 m | way/95030944 | 51.07763, -114.12945 | 28 x 16 | high | 1 | not modelled (only in the unused `models/_variants/TFDL_v3` variant) |
| BR_BI_ST | Biological Sciences to Science Theatres skybridge | enclosed skybridge, level 2, underside 8 m | way/35961877 | 51.07954, -114.12636 | 54 x 27 | high | 1 | not modelled |
| BR_EDT_SH | Education Tower to Scurfield Hall skybridge | enclosed skybridge, level 2, underside 3.7 m | way/106778987 (+ centre line way/1353551690) | 51.07721, -114.12565 | 46 x 18 | med | 1 | not modelled |
| BR_MS_ES | Mathematical Sciences to Earth Sciences skybridge | enclosed skybridge, level 2 | way/4973044 (+ centre line way/1316801141) | 51.08010, -114.12857 | 27 x 5 | med | 1 | not modelled |
| BR_ICT_ENA | ICT to Engineering Block A link | enclosed bridge, levels 1-3 (building:part=bridge) | way/1328267241 | 51.08036, -114.13121 | 9 x 6 | low | 1 | not modelled; check the ICT and ENA models for overlap first |
| BR_AB_CHE | Art Parkade to Craigie Hall E bridge | enclosed bridge, level 1, over the service road | way/1323994778 (+ way/25619432) | 51.07611, -114.13016 | 26 x 41 | high | 1 | half done: CHE models its half; the AB half is missing |
| BR_MFH_CHC | Murray Fraser Hall to Craigie Hall C pedway | enclosed pedway, level 2 | way/35961865 | 51.07686, -114.12882 | 14 x 10 | med | 1 | half done: MFH models its half; the CHC end (about 7 m) is missing |
| BR_TFDL_W | Small footbridge west of TFDL | open deck on paving stones, over a sunken area | way/1323347175 (+ footway way/1323347174) | 51.07730, -114.13097 | 8 x 14 | low | 1 | not modelled; check what it spans on site |
| - | Education Block to Professional Faculties pedway | enclosed pedway, level 2 | way/27442423 (+ way/544252877) | 51.07715, -114.12668 | 13 x 18 | med | - | modelled in PF ("Level-02 pedway S to EDC") |
| - | Administration to Social Sciences bridge | enclosed glazed bridge, level 1 (OSM: building=university, bridge=yes) | way/95030941 (+ way/1583801598, way/1324241054) | 51.07867, -114.12692 | 22 x 44 | high | - | modelled in AD (`BRIDGE` ring); check the SS end |
| - | University CTrain station bridge, spiral ramp and approach | open footbridge over Crowchild Trail | way/1329935728, way/1329935727, way/197609432 | 51.07993, -114.12354 | 12 x 11 (ramp) | high | - | modelled in STN_UNIVERSITY (way/197609432 is only in its refpack: confirm it is covered) |

Gap scan: the aerial shows no enclosed skybridge that OSM lacks. The other joins between buildings
are ground-level building wings, already in the building footprints.

## 2. Covered footways and steps (no new model unless noted)

OSM `covered=yes|partial` ways. Almost all are passages under a bridge, overhang or canopy listed
elsewhere. They only show where a roof must be.

| OSM | Lat, lon | Covered by | Action |
|---|---|---|---|
| way/605057326, way/1354271907 | 51.07928, -114.13094 | TI entrance canopy | part of STR_TI_CANOPY |
| way/1316801139 | 51.07928, -114.13004 | SB north canopy | check the SB model |
| way/1323997669, way/1323994786 (building passage), way/1352430066 (crossing), way/1352430067, way/1328918928, way/1328918934 (service road) | 51.0756-51.0762, -114.1302 to -114.1308 | AB and BR_AB_CHE | none (BR_AB_CHE covers it) |
| way/1324241054 | 51.07885, -114.12689 | AD to SS bridge landing | none |
| way/1324241060 | 51.07944, -114.12664 | BR_BI_ST | none |
| way/1323366080 | 51.07756, -114.12866 | MT / HNSC overhang | none |
| way/1329938940 | 51.07810, -114.12842 | HNSC overhang | none |
| way/1324428464 (steps, partial) | 51.07760, -114.12960 | TFDL overhang | none |
| way/1321860591 | 51.07830, -114.13115 | MSC overhang | none |
| way/1303967831, way/1353551627, way/1353551727 | 51.0764, -114.1247 | MTH overhang | none |
| way/1323906285, -286, -290, -291, -294 (steps), -295, -297, -299 | 51.07621, -114.13310 | wing between DC and RC (indoor or under the building) | none |
| way/1317722754 "DC-KNA Tunnel" | 51.07639, -114.13324 | underground | none |
| way/1319361096, way/1319361098 | 51.07479, -114.13714 | corridor inside the building east of HP | none |

Outdoor open steps: OSM has 57 uncovered `highway=steps` ways in scope. The longest is 28 m
(way/265521104, 51.08214, -114.13135). They belong to the ground and terrain, not structures, so
they are not listed one by one. The wide terraced stairs south of HNSC and TFDL show on the aerial
but are not structures either.

## 3. Artwork, memorials and landmark signs (ART_)

| Code | Name | Kind | OSM | Lat, lon | Size (m) | Nav | Wave | Status / notes |
|---|---|---|---|---|---|---|---|---|
| ART_SPIRE | "Spire" ("the Paperclip"), Charles R. Boyce | red steel sculpture | node/2762720973 | 51.07790, -114.13525 | ~3 x 3, ~8 tall (shadow) | high | 1 | not modelled |
| ART_PRAIRIE_CHICKEN | "Prairie Chicken", George A. Norris | stainless steel sculpture, Swann Mall (re-installed 2022) | node/2762619626 | 51.07834, -114.12814 | ~3 | high | 1 | folder exists (in progress) |
| ART_UCALGARY_ARCH | University of Calgary Arch | red arch over the south entrance road | node/2762720954 | 51.07509, -114.12872 | ~15 span (aerial) | high | 1 | folder exists (in progress) |
| ART_ROCK_MH | The Rock (painted rock), likely [inferred] | boulder painted by students, meeting point | node/2762619752 (artwork_type=stone) | 51.07800, -114.13069 | ~3 | high | 1 | not modelled; UCalgary says there are 3 painted rocks |
| ART_SIGN_MAIN | Main campus sign, 2500 University Dr NW | entrance sign | node/5517415709 (information=sign) | 51.07492, -114.12823 | ~6 (inferred) | high | 1 | not modelled; get photos |
| ART_SIGN_CAMPUS_GATE | Entrance sign 1, Campus Gate NW | entrance sign | node/5517415707 (information=sign, ref 1) | 51.07540, -114.12317 | ~6 (inferred) | high | 1 | not modelled |
| ART_SIGN_UNIV_DR | Entrance sign 2, University Drive NW | entrance guidepost / sign | node/5517415708 (guidepost, ref 2) | 51.07489, -114.12702 | ~3 (inferred) | med | 1 | check on photos whether it is a monument sign |
| ART_SIGN_UNIV_GATE | Entrance sign 3, University Gate NW | entrance guidepost / sign | node/5517415710 (guidepost, ref 3) | 51.07453, -114.13114 | ~3 (inferred) | med | 1 | as above |
| ART_SPEED_SKATER | "Speed Skater" | statue by the Olympic Oval | node/2762720970 | 51.07689, -114.13470 | ~2 | high | 1 | not modelled |
| ART_GARDEN_OF_LEARNING | "Garden of Learning" | circular installation south of AD | node/2762619790 | 51.07787, -114.12756 | ~8 dia (aerial) | med | 1 | folder exists (in progress) |
| ART_L_STRADDLE | "L-Straddle" | statue between MSC and KNB | node/2762720959 | 51.07810, -114.13254 | ~2 | med | 1 | not modelled |
| ART_STRUCTURAL_STEEL | "Structural Steel" | sculpture by Engineering F | node/2762720966 | 51.07925, -114.13229 | ~2 | med | 1 | not modelled |
| ART_CATHEDRAL_EVENING | "Cathedral Evening", Douglas Bentham | steel sculpture on the station path | node/2762720961 | 51.07960, -114.12356 | ~3 | med | 1 | folder exists (in progress) |
| ART_MAGYAR_GATEWAY | "Magyar Centennial Gateway" | gateway sculpture on the station path | node/2762720949 | 51.07955, -114.12413 | ~4 | med | 1 | folder exists (in progress) |
| ART_EEEL_MYSTERY | "Nature is an Eternal Mystery", Reinhard Skoracki (2011), likely [inferred] | statue + artwork pair south of EEEL | node/10139147844, node/10139147845 | 51.08077, -114.13005 | ~2 each | med | 1 | not modelled; UCalgary places the work outside EEEL |
| ART_MEMORIAL_MFH | Memorial (unnamed in OSM) | memorial in the circular plaza between MFH and PF | node/2762720947 | 51.07715, -114.12790 | ~2 (plaza ~10 dia) | med | 1 | identify on photos |
| ART_ZIPPER | "Zipper", Katie Ohe, possible match [inferred] | sculpture at Science Theatres | node/12254026413 | 51.07964, -114.12707 | ~2 | med | 1 | the node lies inside the ST footprint, and sources disagree on indoor or outdoor: confirm before modelling |
| ART_ROCK_DC | Painted rock by DC, possible [inferred] | boulder | node/12259750121 (artwork_type=stone) | 51.07608, -114.13413 | ~2 | med | 1 | not modelled |
| ART_TFDL_S | Sculpture SW of TFDL (unnamed) | sculpture | node/12232405960 | 51.07723, -114.13062 | ~2 | med | 1 | identify |
| ART_KNA_PLAZA | Artwork area between KNA and MSC (unnamed) | area artwork | way/1303614748 | 51.07738, -114.13191 | 6 x 10 | med | 1 | identify |
| ART_AD_E | Installation east of AD (unnamed) | installation | node/2762619929 | 51.07866, -114.12753 | ~2 | low | 1 | identify |
| ART_HNSC | Installation by HNSC (unnamed) | installation | node/13137113868 | 51.07840, -114.12845 | ~2 | low | 1 | identify |
| ART_GEOMATICS | Geomatics Monument | survey monument with plaque | node/12247594857 | 51.07993, -114.13197 | <1 | low | 1 | small; a prop may be enough |

Gap scan: no large outdoor artwork showed on the aerial that OSM lacks.

## 4. Canopies and roofs (STR_)

| Code | Name | Kind | OSM | Lat, lon | Size (m) | Nav | Wave | Status |
|---|---|---|---|---|---|---|---|---|
| STR_TI_CANOPY | Taylor Institute entrance canopy | 2-storey roof part over the entrance walk | way/1354271929 (+ way/1354271916, covered ways in group 2) | 51.07928, -114.13094 | 13 x 13 | med | C | not modelled (no canopy in TI/build.py) |
| STR_EEEL_CANOPY | EEEL north canopy | free roof, layer 1, 4 m north of EEEL | way/1041852407 (building=roof) | 51.08128, -114.13010 | 24 x 6 | med | C | not modelled |
| - | Science B north canopy | roof part | way/1328267258 | 51.07928, -114.13004 | 4 x 10 | low | - | probably the canopy in SB/build.py: check |
| - | Dining Centre entrance canopy | roof part | way/1320109676 | 51.07612, -114.13372 | 11 x 9 | med | - | modelled in DC ("canopy is the OSM bump") |

Gap scan: no bus-loop canopy found. The loops north of KNB (51.0786, -114.1327) and south of
EDC/MFH are open.

## 5. Shelters, kiosks and gazebos (STR_)

| Code | Name | Kind | OSM | Lat, lon | Size (m) | Nav | Wave | Status |
|---|---|---|---|---|---|---|---|---|
| STR_GAZEBO_RC | Octagonal gazebo by the flagpoles (Rozsa / KNA plaza) | pavilion with octagonal pyramid roof | [gap] | 51.07667, -114.13145 | ~8 dia | high | C | not modelled |
| STR_KIOSK_RC | Small pyramid-roof kiosk next to the gazebo | kiosk / booth | [gap] | 51.07651, -114.13190 | ~4 x 4 | med | C | not modelled |
| STR_BUS_SHELTER | Bus shelter, shared model with 12 instances below | public-transport shelter | see below | - | ~3-8 x 2-5 | med | C | one model, placed 12 times |
| (instance) | 32 Ave N side, near MEB (heated) | shelter | way/1353311836 | 51.08191, -114.13029 | 7 x 3 | med | C | |
| (instance) | 32 Ave, near MEB (heated) | shelter | way/1353311837 | 51.08174, -114.12972 | 7 x 3 | med | C | |
| (instance) | 32 Ave, near ENC | shelter | way/1353419555 | 51.08162, -114.13130 | 3 x 1 | low | C | |
| (instance) | Between ES and EEEL | shelter | way/1353419622 | 51.08065, -114.12917 | 3 x 2 | med | C | |
| (instance) | West of CCIT | shelter | way/1353419624 | 51.08027, -114.13568 | 3 x 5 | low | C | |
| (instance) | Lot 10, south edge (west) | shelter | way/1353419626 | 51.07914, -114.13948 | 5 x 2 | low | C | |
| (instance) | Lot 10, south edge (east) | shelter | way/1353419627 | 51.07914, -114.13817 | 6 x 2 | low | C | |
| (instance) | Near the scooter kiosk, north of KNB | shelter | way/1353419628 | 51.07904, -114.13560 | 4 x 5 | low | C | |
| (instance) | North of the Olympic Oval | shelter | way/272968617 | 51.07835, -114.13601 | 8 x 7 | med | C | |
| (instance) | South of EDC (campus road) | shelter | way/1353311802 | 51.07600, -114.12711 | 4 x 3 | med | C | |
| (instance) | East of SH | shelter | way/1353419636 | 51.07719, -114.12277 | 6 x 5 | med | C | |
| (instance) | East of MTH | shelter | way/1353419647 | 51.07658, -114.12301 | 5 x 5 | med | C | |
| STR_SCOOTER_KIOSK | Bird Nest scooter pickup | kiosk (building=service) | way/990215865 | 51.07892, -114.13541 | 6 x 1 | low | C | may be gone; check recent imagery |
| STR_KIOSK_LOT10E | White round-roofed kiosk in the lot north of KNB | kiosk / booth | [gap] | 51.07976, -114.13366 | ~7 dia | low | C | check what it is |

## 6. Vents, service huts, sheds and utilities (STR_)

| Code | Name | Kind | OSM | Lat, lon | Size (m) | Nav | Wave | Status |
|---|---|---|---|---|---|---|---|---|
| STR_VENT_EDC_PF | Pair of large vent structures between EDC and PF | ventilation shafts | way/1353551623, way/1353551745 | 51.07709, -114.12677 / 51.07717, -114.12685 | 13 x 11, 13 x 10 | med | C | not modelled |
| STR_VENT_MFH | Long vent along MFH | ventilation shaft | way/1353551704 | 51.07676, -114.12819 | 14 x 3 | low | C | not modelled |
| STR_VENT_PF | Vent at PF west | ventilation shaft | way/1329761821 | 51.07761, -114.12701 | 5 x 7 | low | C | not modelled |
| STR_VENT_MTH | Vent between MTH and SH | ventilation shaft | way/1303983256 | 51.07705, -114.12436 | 6 x 9 | low | C | not modelled |
| STR_VENT_MSC | Five small vents around MSC | ventilation shafts | way/1327648500, way/1327648501, way/1327648502, way/1328256897, way/1328256898 | 51.0777-51.0787, -114.1315 to -114.1324 | 2-5 each | low | C | not modelled; one model, 5 instances |
| STR_HUT_ES | Two service huts east of MS, by ES | building=service, private | way/1326192792, way/1326192793 | 51.08044, -114.12871 / 51.08037, -114.12871 | 5 x 6, 5 x 8 | low | C | not modelled |
| STR_HUT_BI | Service hut north of BI | building=service, private | way/1326192791 | 51.08055, -114.12580 | 4 x 5 | low | C | not modelled |
| STR_GENERATOR_HP | Diesel generator west of HP | power=generator enclosure | way/1323883975 | 51.07515, -114.13667 | 2 x 5 | low | C | not modelled |
| STR_SERVICE_MS_E | Flat-roofed service building east of MS | small building or hut | [gap] | 51.08031, -114.12813 | ~18 x 13 | med | C | not in OSM or data/osm.json. If it is a real building, it is out of scope |
| STR_HUT_ST_N | Small hut north of ST | hut | [gap] | 51.08017, -114.12790 | ~5 x 5 | low | C | |
| STR_TANKS_EEEL | Two white tanks on the north side of EEEL | cylindrical tanks | [gap] | 51.08129, -114.12891 | ~3 dia each | low | C | check whether they stand on the ground or on a low roof |
| STR_HUT_LOT_NW | Concrete hut at the north edge of the lot north of CCIT | flat-roofed utility hut | [gap] | 51.08103, -114.13463 | ~10 x 10 | med | C | |
| STR_SOLAR_LOT_NW | Dark panel structure at the same lot edge | solar panel array or canopy, unclear | [gap] | 51.08100, -114.13500 | ~12 x 4 | low | C | check on photos |
| STR_YARD_FIELDS | Fenced storage yard with a red-roofed hut, between Fields 3/4 and Field 2 | compound with hut | [gap] | 51.07687, -114.13825 | ~9 x 8 | med | D | |
| STR_SHED_COURTS | White shed north of the Cascade courts | shed | [gap] | 51.07706, -114.13777 | ~4 x 8 | low | D | |
| - | Red and green painted pad in the lot NW of KNB | painted area or temporary structure | [gap] | 51.08070, -114.13840 | ~25 x 15 | low | - | probably temporary; skip unless photos show a structure |
| PROP_CABINET | ENMAX street cabinet | man_made=street_cabinet | way/1552357209 | 51.08261, -114.12952 | 2 x 2 | low | E | prop |

## 7. Masts and flagpoles

| Code | Name | Kind | OSM | Lat, lon | Size (m) | Nav | Wave | Status |
|---|---|---|---|---|---|---|---|---|
| (in SPT_FIELD_6) | Field 6 floodlight masts, 4 in scope | freestanding lighting masts | node/10276622955, -956, -957, -958 | 51.0769-51.0775, -114.1395 to -114.1401 | ~20 tall (inferred) | high | D | 2 more masts (node/10276622954, -959, lon -114.1407) are west of the cut |
| PROP_FLAGPOLE (`_props/flagpole`) | Flagpoles at the Rozsa / KNA plaza: Canada, Alberta, 2 unnamed | flagpoles | node/12072804453, -454, -455, -456 | 51.07658-51.07677, -114.13152 to -114.13204 | ~10 tall (inferred) | med | E | not modelled; one prop, 4 instances |

## 8. Sports (SPT_)

| Code | Name | Kind | OSM | Lat, lon | Size (m) | Nav | Wave | Status |
|---|---|---|---|---|---|---|---|---|
| SPT_FIELD_6 | Field 6, artificial turf, field hockey, lit | turf pitch, fence, goals, 6 light masts, sideline huts | way/189431065 | 51.07721, -114.14012 | 91 x 54 | high | D | not modelled; straddles the -114.1405 cut |
| SPT_FIELD_6 (part) | Field 6 north sideline huts and team benches | scorer hut, shed, benches | [gap] | 51.07753, -114.14012 (hut ~15 x 5); 51.07756, -114.13954 (shed ~6 x 10); 51.07750, -114.14045 (bench) | see Lat, lon | med | D | |
| SPT_FIELD_1 | Field 1 (grass) | goals | way/189431061 | 51.07821, -114.13808 | 110 x 85 | med | D | not modelled |
| SPT_FIELD_2 | Field 2 (grass, soccer) | goals | way/189431070 | 51.07743, -114.13818 | 110 x 93 | med | D | not modelled |
| SPT_FIELD_2 (part) | Portable bleachers / team benches south of Fields 1-2 | bleachers | [gap] | 51.07770, -114.13857; 51.07781, -114.13816; 51.07711, -114.13812 | ~10 x 2 each | low | D | movable; low priority |
| SPT_FIELD_3 | Field 3 (grass) | goals, small light poles | way/189431068 | 51.07656, -114.13801 | 37 x 50 | low | D | not modelled |
| SPT_FIELD_4 | Field 4 (grass) | goals, light poles along both long sides ([gap], ~8 poles at 51.0768 and 51.0763) | way/189431069 | 51.07653, -114.13885 | 66 x 55 | low | D | not modelled |
| SPT_FIELD_5 | Field 5 (grass, soccer, lit=no) | goals | way/189431067 | 51.07638, -114.14020 | 90 x 66 | low | D | straddles the cut |
| SPT_FIELD_7 | Field 7 (grass, soccer) | goals | way/189431063 | 51.07790, -114.14008 | 106 x 63 | low | D | straddles the cut |
| SPT_CASCADE_COURTS | Cascade Athletic Courts | hard court, 3 basketball hoops, 4 tennis courts (way/1123732211-214), fence, light poles | way/270510065 | 51.07664, -114.13746 | 40 x 59 | med | D | not modelled |
| SPT_FITNESS_DC | Outdoor fitness stations between DC and the Oval | 3 fitness stations | node/6086716385, node/12259750125, node/12259750126 | 51.07613, -114.13446 | ~10 cluster | low | D | not modelled |
| SPT_PLAYGROUND_CC | Two playgrounds by CC (child care, probably private) | playground equipment | way/1552357218, way/1552357219 | 51.07814, -114.12439 / 51.07852, -114.12421 | 17 x 14, 11 x 11 | low | D | not modelled |
| - | Firepit ring by the storage yard, low confidence | ring | [gap] | 51.07684, -114.13860 | ~4 dia | low | - | may be a tree well; check |

Skipped: `leisure=sports_centre` nodes Fitness Centre, Outdoor Centre, Racquet Centre and Aquatic
Centre are indoor, in KNA/KNB.

## 9. Plazas and outdoor seating areas

| Code | Name | Kind | OSM | Lat, lon | Size (m) | Nav | Wave | Status |
|---|---|---|---|---|---|---|---|---|
| PROP_SEATING_DC | Garden seating west of DC | benches (OSM fixme: outline unsure) | way/1327647048 | 51.07592, -114.13425 | 11 x 16 | low | E | furnish with PROP_BENCH |
| PROP_SEATING_SH | Seating area NE of SH | outdoor seating | way/1354271927 | 51.07767, -114.12423 | 13 x 14 | low | E | |
| PROP_SEATING_MSC | MSC patio | outdoor seating | way/1321861540 | 51.07858, -114.13154 | 13 x 10 | med | E | |
| - | MSC covered seating (`outdoor_seating=roof`) | inside the MSC footprint | way/1321861539 | 51.07821, -114.13116 | 22 x 25 | - | - | skip: under the MSC roof |
| - | Seating points by KNA and SB | outdoor seating nodes | node/12259750117, node/12282857785 | 51.07726, -114.13225 / 51.07914, -114.12931 | - | low | E | furnish with PROP_BENCH |

## 10. Street furniture (props, wave E)

Counts of OSM nodes inside the campus polygon and east of -114.1405. "Indoor" = the node has
`indoor`, `level` or `level:ref`, or sits inside a building footprint: do not place those. OSM
under-maps benches, bins and lamps badly. The real campus has many more, so treat these counts as
a floor and as placement hints.

| Code | Type | OSM count | Indoor | Nav | Notes |
|---|---|---|---|---|---|
| PROP_STREET_LAMP (`_props/lamp`, `road_lamp`) | `highway=street_lamp` | 75 | 0 | med | path lamps, the most visible prop at night |
| PROP_BIKE_RACK (`_props/bike_rack`) | `amenity=bicycle_parking` uncovered or not tagged (1 is a way, way/1108105912, 18 m) | 47 | 1 | low | |
| PROP_BIKE_SHELTER | `amenity=bicycle_parking` covered=yes | 13 | 2 | low | roofed racks; one shared model |
| PROP_BOLLARD (`_props/bollard`) | `barrier=bollard` | 33 | 0 | low | |
| PROP_BENCH (`_props/bench`, `bench_backless`) | `amenity=bench` | 24 | 0 | low | heavily under-mapped |
| PROP_PICNIC_TABLE (`_props/picnic_table`) | `leisure=picnic_table` | 13 | 2 | low | |
| PROP_WASTE_BASKET (`_props/waste_basket`) | `amenity=waste_basket` | 8 | 2 | low | under-mapped |
| PROP_GATE | `barrier=gate` (6), `lift_gate` (2), `swing_gate` (1) | 9 | 0 | low | parking-lot arms and gates |
| PROP_GUIDEPOST (`_props/guidepost`) | `tourism=information` guidepost (excluding the entrance signs in group 3) | 3 | 0 | med | wayfinding posts: node/12072804446, node/12215520015, node/12215520033 |
| PROP_MAP_BOARD (`_props/info_board`) | `tourism=information` map | 2 | 0 | high | campus directory boards: node/9591239434 (51.07673, -114.12739), node/12232405981 (51.07608, -114.13174) |
| PROP_FIRE_HYDRANT (`_props/hydrant`) | `emergency=fire_hydrant` | 5 | 0 | low | |
| PROP_BIKE_REPAIR (`_props/bike_repair`) | `amenity=bicycle_repair_station` | 4 | 1 | low | |
| PROP_GRIT_BIN | `amenity=grit_bin` | 3 | 0 | low | |
| PROP_HEIGHT_BAR | `barrier=height_restrictor` | 3 | 0 | low | parkade entrances |
| PROP_JERSEY_BARRIER | `barrier=jersey_barrier` (ways, 42-103 m runs) | 3 | 0 | low | |
| PROP_EMERGENCY_PHONE (`_props/help_phone`) | `emergency=phone` | 2 | 1 | med | blue-light phones are a known campus marker; 1 outdoor |
| PROP_CCTV | `man_made=surveillance` | 10 | 5 | low | mostly on walls; skip unless cheap |
| - | `amenity=drinking_water` (4), `recycling` (1), `defibrillator` (2), `tourism=information` office (2) | 9 | 9 | - | all indoor: skip |

Not counted (indoor POIs, out of task): toilets, cafes, fast food, restaurants, pubs, ATMs, banks,
vending machines, elevators, shops, clinics, parking entrances, loading docks, manholes, kerbs.

## Scope notes

- West of the -114.1405 cut but inside `way/4814074`, so excluded. These are mostly University
  District features: Central Commons Park gazebo (way/1266126959), 2 picnic shelters
  (way/1413568896, way/1413568897), seasonal ice rink (way/1119219743), 5 firepits, 3 BBQs, 3
  concrete planters, a fountain (node/7233987712), 6 playgrounds incl. the Alberta Children's
  Hospital and Child Development Centre ones, a chess pitch, a private tennis court, roof parts
  (way/416591422, way/1449714162, way/1449714189, way/1449714192, way/1475120070), a bike shed
  (way/1132031065), 3 bus shelters, a garden shed (way/1303614746) and 1 OSM footbridge
  (way/149613074).
- The cut runs through the athletic park. Fields 5, 6 and 7, 2 of the 6 Field 6 floodlight masts,
  the University Community Garden and the Grounds Building (GR, already modelled, centre
  -114.14064) all straddle -114.1405 or lie just west of it.
- Proposal: south of latitude 51.0797, move the cut to -114.1412. North of 51.0797 keep -114.1405.
  The houses and condos that the cut is meant to drop start at about 51.0798 (way/652300889 and
  north). The proposal adds no University District housing. The extra strip from -114.1412 to
  -114.1405 holds only the west edges of Fields 5-7, 2 masts, the Grounds Building yard, the
  community garden edge, and a few kerbs and manholes.
- The CDC model (centre -114.14402) already lies west of the cut. That is fine for buildings, but
  it shows the cut is not a clean campus edge.
