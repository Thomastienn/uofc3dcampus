# Street furniture: references

Three LOD tiers per kind (propkit, models/_tools/PROPS.md): hi adds the small parts (bands, nozzles, rails, patches), md the shaped parts, lo a crude stand-in.

[seen] in a view-only photo, [osm] from OSM tags, [inferred] not seen.

| Kind | Model | Basis |
|---|---|---|
| bench | 1.8 m seat of five eased boards at 0.46 m on two bent black tube frames, three back boards leaning 10 degrees, wooden arm pads, bolts, foot plates | backrest=yes, material=wood [osm]; dark frames [seen] south courtyard; sizes and joinery [inferred] |
| bench_backless | three heavier eased planks on two inverted-U black frames with a stretcher, bolts, no back | backrest=no [osm]; plank benches [seen] Swann Mall |
| bike_rack | (not at the Kinesiology entrance: models/STR_KNA_BIKES) five grey square-tube inverted-U stands with rounded shoulders, 0.85 m tall, 0.8 m apart, on foot plates bolted to a pale concrete strip | bicycle_parking=stands most common [osm]; look [seen] active-living.ucalgary.ca IMG_0252 (May 2025); one model for every capacity [inferred] |
| picnic_table | 1.8 m top of five boards at 0.76 m, two boards a side at 0.46 m, A-frame legs, seat bearers, cleats, long braces, bolts | colour #b5835a [osm]; design [inferred] |
| patio_table | grey composite table 4.8 x 0.8 m at 0.76 m on three leg frames, a separate 4.8 m backless bench each side | [seen] Street View 2023 and Esri aerial, Scurfield Hall east patio (2 sets) |
| lounger | grey composite recliner 2.0 x 0.7 m, bed 0.36 m, backrest to 0.95 m | [seen] Street View 2023 and Esri aerial, Scurfield Hall east patio (4 along the NW edge) |
| bollard | 0.3 m round, 0.93 m, domed top, yellow, two white reflective bands | material=concrete, colour=yellow [osm] |
| bollard_steel | 0.11 m stainless post, 1.0 m, domed top | [seen] Street View Jun 2022 at the EEEL north plaza (viewer/src/map/ground/outdoor.ts STEEL_BOLLARDS swaps the kind there) |
| plug_post | 1.07 m galvanized 0.1 m square post on a base plate, cap plate, a yellow weatherproof outlet box with a dark hinged cover front and back at 0.78-0.96 m | Alberta block-heater plug-in post, one per two stalls at the stall heads [inferred]; placed by viewer/src/map/ground/osmGround.ts park() in main campus lots of 1500 m² up, not mapped in OSM |
| waste_basket | four-stream station 2.0 x 0.6 x 1.18 m under a grey lid arching down to the front; each bay's whole front in its stream's colour with a white pictogram and name: PAPER & CARDBOARD (blue), ORGANICS (green), LANDFILL (charcoal, X in a ring), BEVERAGE CONTAINERS (blue, round hole) | [seen] Street View (UC Geospatial) Jun 2026, 51.07696,-114.12527; lid and size as Look Around 2025; older stations with small label panels (Craigie Hall, 2025) get the same; small print is a plain line |
| hydrant | 0.8 m pillar: lime-yellow barrel with bolted flanges, black bonnet, nozzle caps, nut, cap chains | fire_hydrant:type=pillar [osm]; colours [seen] type_rock_bed_river_ss.jpg (Look Around 2025, Social Sciences); bolts and chains [inferred] |
| info_board | campus directory: 1.14 x 1.3 m abstract map face (lawns, water, buildings, paths, a red dot; no lettering) both sides, red header, roof cap, two dark posts, 2.34 m | information=map/board [osm]; look [inferred] (UCalgary red) |
| guidepost | 3.0 m slim black pole with a cap, five white finger arms 0.7 x 0.11 m stacked 2.2-2.85 m, each pointing its own way (no lettering) | information=guidepost [osm]; fingerpost [seen] Street View Sep 2026 by Scurfield Hall (3.58 m lamp beside for scale); arm count and bearings [inferred] |
| help_phone | 2.0 m light-grey square pylon 0.26 m, blue head box with a white handset mark each face, dark speaker and button panel to the front; the side ASSISTANCE lettering is left out | emergency=phone [osm]; look [seen] Street View at EEEL and Lot 32 (2026); panel [inferred] |
| bike_repair | red sheet-steel column 1.5 m with an open front and tools on cables, three instruction plates, two hanger arms on top, red pump box with a T handle at its right | [seen] Street View (UC Geospatial) Jun 2026, 51.07699,-114.12534; the dark one at Kinesiology is models/STR_KNA_BIKES; the Science B one [inferred] the same |
| firepit, bbq, drinking_water | concrete ring 1.4 m with ash and logs; pedestal grill 0.6 x 0.4 m with grate and wind guards; steel pedestal fountain with bubbler | built for completeness; none on the core main campus in OSM today [inferred] |
| pay_shelter | Lot 32 pay station: grey round posts in dark blue feet, clear glass behind, at the ends and in the outer front bays, dark blue waist line, barrel roof of green glass (eave 2.3 m, crown 2.62 m) between silver bands, PAY HERE in red on the back glass, a red machine with a pale face plate and blue P per bay, pad running SW under the help phone, four yellow bollards | footprint 5.0 x 2.5 m OSM way/1353419647; look [seen] Street View (UC Geospatial) Jul 2026, 51.07654,-114.12292; the grey cabinet with the ATTENTION notice behind the phone is left out |
| bus_shelter | Calgary Transit shelter 3.8 x 1.7 x 2.54 m on a pad: square aluminium posts, pale green glass on the back, ends and left half of the front, dark blue waist line, low vaulted glass roof, route map case on the back glass, stop sign pole beside the right end | look [seen] Street View (UC Geospatial) Jul 2026, campus bus terminal 51.07609,-114.12695; footprint as viewer/src/map/ground/dressing.ts; map case after a Calgary Transit case at the airport (Commons, Calgary_Transit_bay_32), its place in the shelter [inferred] |
| bus_sign | grey pole 2.8 m, blue plate 0.45 x 0.55 m at 2.55 m (route face drawn by the viewer), timetable case | as dressing.ts sign(); Calgary Transit blue [inferred] |
| shelter_bench | 2.2 x 0.4 m grey seat with a rolled front edge and drain slots on two pedestals, in front of the shelter's back glass, origin at the shelter origin | grey seat on a pedestal [seen] same view; slots [inferred]; bench=yes stops |
| stop_post | terminal stop post 3.95 m: square galvanized post, white route plate 0.55 x 0.6 m over a smaller stop plate, both faces (lettering drawn by the viewer), timetable case | Brentwood bus loop [seen City aerial Sep 2026, Flickr jk-yyc Jan 2025 - Feb 2026, Street View Jul 2026: ../STR_BRENTWOOD_BUS/refpack/REFS.md]; plate sizes about 10 cm |

The outdoor gym station has no kind here: models/SPT_FITNESS_DC covers it.

Only things OpenStreetMap maps as permanent objects are drawn (checked Dec 2026). There are no people, patio
tables, umbrellas, planters, food carts, ATMs or vending machines: OSM maps outdoor seating areas but not the
objects in them, its campus ATMs are inside buildings, and it maps no outdoor vending machine or main-campus
planter. A bus shelter has a bench only where the stop is tagged bench=yes.

Facing: OSM `direction` (degrees or compass) where tagged; else the front faces the nearest path or road
within 15 m (viewer/src/map/ground/osmGround.ts `props`). Bollards stay where mapped.

## Survey furniture

From the 2026 streetscape survey (local/streetscape/survey.json, kept outside the repo). [seen] = Apple Look Around
panoramas, viewed only; the reference file names below are the survey's local crops (local/refs/streetscape/, not
committed). Positions: Esri World Imagery, viewed only (viewer/src/map/ground/furniture.ts). Colours sampled from
the photos.

| Kind | Model | Basis |
|---|---|---|
| stone_block | rough red-brown quarried kerb stone 0.8 x 0.42 x 0.42 m | [seen] type_stone_block_shared_street_eeel.jpg, eeel_arches_la_W.jpg; restyles 6 OSM bollards |
| seat_arch | pair of staggered half-cylinder seats, radius 0.6 m, 1.4 m long: split slate shell slabs over stacked tan stone ends | [seen] type_seat_half_cylinder_eeel_n.jpg, type_stone_block_shared_street_eeel.jpg; restyles OSM bench 51.0808309,-114.1299998 |
| boulder, boulder_pale, boulder_plaque | split-face boulders: tan 1.5 x 0.9 x 0.7 m; squarish pale limestone 0.9 x 0.6 x 0.45 m; dark 1.0 x 0.7 x 0.5 m with a pinkish metal plate leaning on its front | [seen] type_bin_quad_station_ict.jpg (ICT), type_boulder_limestone_sa.jpg (Student Activity lawn), type_boulder_plaque_sb.jpg (Science B court; the text, not legible, is plain lines) |
| planter_round | precast round planter 1.8 m across, 0.8 m tall, light concrete, soil edge and shrub mound | [seen] type_planter_round_msc_w.jpg |
| seat_block | plain light precast block 1.5 x 1.2 x 0.6 m | [seen] type_table_red_patio_ss_sw.jpg |
| table_red | red table 1.6 x 0.8 m on two round pedestals, a red folding slat chair on crossed legs each long side | [seen] type_table_red_patio_ss_sw.jpg |
| bench_grey | 1.8 m grey six-slat bench on dark box legs, one wide back board bolted to two flat uprights | [seen] type_bench_bin_sb_court.jpg |
| bench_grey_long | 2.4 m backless grey seven-slat bench on dark box legs | [seen] type_table_red_patio_ss_sw.jpg, ss_sw_entrance_bins_benches.jpg |
| bench_block | 2.0 m row of three light concrete blocks, weathered grey-brown planks overhanging 5 cm on bearers | [seen] type_bench_concrete_wood_top_admin_w.jpg |
| bin_twin, bin_single | two bays (1.3 m, two lids) or one bay (0.62 m) of the waste_basket station | station and lids [seen] type_bin_twin_black_yamnuska.jpg (its back); which streams [inferred] |
| grit_box | yellow plastic tub 0.9 x 0.7 m narrowing to the ground, overhanging lid sloping to the front, latch | [seen] type_bench_bin_sb_court.jpg, survey EEEL; ribs, latch and hinges [inferred] |
| ash_post | 1.0 m black bottle-shaped smokers' post, foot 0.31 m across, narrow neck, head with holes | [seen] admin_nw_door_ash_post.jpg; Craigie Hall's is light grey with a drum foot |
| chair_adirondack | red adirondack chair 0.75 x 0.9 x 0.95 m, five fanned back boards with an arched top | [seen] type_chair_adirondack_red_eng_court.jpg; four red dots on the Esri aerial |

The quad recycling stations reuse waste_basket. Skipped: the Science B picnic group and the Social Sciences river-rock bed
(layout not traceable), the service-lane lamp (position ambiguous), the MSC east grit box (no position), the
Student Activity bistro chairs (movable).

## Road furniture

Placed by viewer/src/map/ground/roads.ts from OpenStreetMap nodes (scripts/osm_roads.py): `footway=crossing` ways and
`highway=crossing` nodes with `crossing:markings` (unmarked crossings get no paint), `highway=traffic_signals`,
`highway=stop` and `highway=give_way`. Data © OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright).

| kind | look | source |
|---|---|---|
| crosswalk paint | lines: two 0.25 m side lines 3 m apart; ladder: side lines plus 0.5 m bars (0.6 m gaps) parallel to the traffic; zebra: bars only; 0.3 m short of the kerb | [seen] Apple Look Around (2025), Campus Dr ladder ~51.0759,-114.1277; Esri World Imagery aerials of campus junctions |
| stop bar | 0.5 m white bar across the approach lanes at directional signals | [seen] Look Around, Campus Dr / 32 Ave NW |
| yield_sign | 0.9 m inverted triangle, red border, white middle | no campus example found; standard Canadian RA-2 design [inferred] |

Apple Look Around and Esri World Imagery were viewed only; no imagery is stored in the repo.

## Seasonal

Fall (autumn) dressing (props_fall.py); no photo used, sizes and colours [inferred] from common Calgary fall displays.

| Kind | Model | Basis |
|---|---|---|
| pumpkin | plain field pumpkin 0.4 m across, 0.29 m tall, ten ribs, #d9661f with #bf5619 grooves, short tilted #5c5a2e stem; no carved face | [inferred] |
| straw_bale | small square bale 0.9 x 0.45 x 0.35 m, #d8bf6a straw, #c4a957 cut ends, two #8a6f3a twine bands, loose straws | [inferred] |
| leaf_pile | raked leaf mound 1.4 m across, 0.35 m tall, lumpy, faces mottled gold #d9a52b, amber #c97a1e, rust #a8481f, brown #7a4f26 | [inferred] |

## Site objects, north-east

Census of Engineering to the bus terminal (Dec 2026; list with coordinates: local/objects/reports/census-ne-list.md, not committed). Photos and
aerials viewed only. SV = Google Street View, UC Geospatial, Jul 2026. Aerial = City of Calgary Pictometry_Calgary_Web_2026, Sep 2026, 0.094 m/px.
Placed by viewer/src/map/ground/outdoor.ts.

| Kind | Model | Basis |
|---|---|---|
| bench_slab | 2.1 x 0.5 m backless, weathered grey boards on two white precast blocks | [seen] SV EEEL shared street and Earth Sciences north; height [inferred] |
| rock_upright | dark slate slab set on edge, 0.75 x 0.3 x 1.25 m | [seen] SV EEEL east bed; size estimated from the photo |
| rolloff | yellow open container 5.6 x 2.3 m | colour and footprint [aerial] Science B east; height, ribs [inferred] |
| util_cabinet | light grey cabinet on a pad, 1.4 x 1.1 m | box and size [aerial] Science B and Campus Drive; doors, label, louvres [inferred] |
| sign_accessible | 0.3 x 0.45 m plate, wheelchair on blue under a ringed P | painted stalls [aerial]; plate: Canadian RB-71A look [inferred] |
| sign_crosswalk | 0.6 x 0.75 m white plate, black walking figure, both faces | [seen] SV Campus Drive at Biological Sciences, there on the lamp pole |
| bench_platform | 3.3 x 1.5 m, 0.45 m high: weathered boards on a precast base | [seen] SV west of Administration; footprint [aerial] (tapered in life, drawn square) |
| picnic_grey | grey board table 1.9 x 0.8 m, a separate bench each side | [seen] SV Science B court and EEEL east door |
| manhole, catch_basin | iron cover 0.85 m; grate 0.65 m, both flat in the paving | position and size [aerial]; pattern [inferred] |

## Railway

The Red Line beside campus, drawn by viewer/src/map/ground/rail/ (survey.ts holds the positions). Images were viewed only.

| Part | Look | Source |
|---|---|---|
| positions | 89 poles, signals, cabinets, barriers, slab track, crossings, to about 0.3 m | [seen] City of Calgary orthophoto, 7.5 cm, July and August 2025 (tiles.arcgis.com, CurrentOrthophoto_WMASP) |
| ties | concrete, every 0.68 m | spacing [seen] same photo, by Fourier transform at five places; size 2.5 x 0.25 m [inferred] |
| rails | 1.435 m gauge, bright head, rusty sides | [osm] gauge; [seen] Street View, Jul 2026; 0.17 m high [inferred] |
| bed | tan-grey ballast; concrete slab in the cut south of University, at Banff Trail and on the Charleswood Drive bridge | [seen] orthophoto |
| poles | round galvanized, 7.8 m over the rails, two clamps, a top tie, a raking tube and a steady arm; centre poles hold both tracks | [seen] Street View, Jul 2026; height judged against a 3.8 m train |
| wires | contact 5.0 m, messenger 6.2 m with droppers, feeder at the pole tops | [seen] arrangement, same; heights and sag [inferred] |
| barriers | concrete, 0.85 m, both sides of the median | [seen] same |
| cut | concrete walls with a chain-link fence on top | [seen] Street View, 51.07749, -114.12129, Jul 2026 |

## Construction site

Generic equipment for areas the university lists as closed (props_works.py, props_works_machines.py; no names or marks on them). Not a survey:
no source says which of these stand on a given site. Outer sizes are the map layout's round numbers, set beside figures for real products as
quoted by a web search on 2026-12-26 (the data sheets themselves were not opened). All details and colours [inferred].

| Kind | Model (length x depth x height, m) | Basis |
|---|---|---|
| site_trailer | 12.2 x 3.0 x 3.3: body 2.4 deep, steps in front of the door make up the 3.0; floor raised 0.5 on a dark skirt | rental site offices are 40 x 8 ft (12.19 x 2.44 m), 8.5 to 9.5 ft high without the raised floor (unitedrentals.com, conexwest.com) |
| jersey_barrier | 3.0 x 0.6 x 0.8 | 3 m precast unit 0.81 high, 0.6 base (precastuae.pages.dev) |
| portable_toilet | 1.15 x 1.15 x 2.3 | 44 x 48 in, 88 to 91 in high (unitedrentals.com, webstaurantstore.com) |
| lumber_stack | 4.9 x 1.2 x 1.0: two strapped packs on bearers | 16 ft (4.88 m) boards, 4 ft packs [inferred] |
| pipe_stack | 6.0 x 1.5 x 0.9: 18 tubes of 0.22 in rows of 6, 5, 4, 3 on timbers with stakes | 6 m stock length, tube size [inferred] |
| boom_lift | 7.0 x 2.3 x 2.5, arms folded | 45 ft class stowed: 6.65 to 6.83 long, 2.29 wide, 2.13 to 2.29 high (maker's sheet, ritchiespecs.com); 2.5 is on the tall side |
| excavator | 9.4 x 3.0 x 3.2, arm low, bucket on the ground | 20 t class in transport: 9.5 to 9.7 long, 2.9 to 3.0 wide, 2.85 to 3.1 high (lectura-specs.com) |
| dirt_mound | 8.0 x 6.0 x 2.2, foot 0.15 under the ground | size [inferred]; colour near the map's bare soil #cbb994, darker |
| tower_crane | mast 2 x 2, jib at 34 reaching 38, counter-jib 12, apex 40.5, 5 x 5 footing; origin at the mast | hammerhead crane with 2 m mast sections (manitowoc.com, MRH 175); jib, counter-jib and height are the layout's, not one product's |
| frame_bay | 7.5 x 7.5 x 4.0: 0.3 slab, 0.5 columns centred on the corners | bay, storey and member sizes [inferred]; one QUARTER of each column per bay, so tiled bays never draw a face twice |

## South-west census

Kinds in props_site_sw.py. [aerial] = City of Calgary aerial, Pictometry_Calgary_Web_2026, Sep 2026, 0.09 m/px; [street] = Google
Street View, UC Geospatial, Jul 2026. Both viewed only, 2026-12-23. Heights without a source are [inferred].

| Kind | Model | Basis |
|---|---|---|
| dumpster, dumpster_grey | front-load bin 1.9 x 1.6 m, 1.5 m at the back, two black lid halves, fork pockets; yellow or grey | plan size, yellow body and black lid [aerial] Rundle Hall, Reeve Theatre lot, Art Parkade; grey ones south of MacKimmie; height, ribs and pockets [inferred] |
| sign_fire_lane | white 0.3 x 0.45 m plate at 2.2 m on a galvanized post: red ring and bar over P, FIRE LANE, arrows | [street] University Court crosswalk |
| pay_kiosk | orange-red cabinet 1.95 m, dark front, tilted solar panel | [street] Lot 10 north corner; position [aerial]; button layout [inferred] |
| mailbox_red | red street letter box on a dark plinth, blue and white label, no lettering | [street] Mac Hall west doors, two side by side |
| scooter | shared e-scooter, teal stem, black deck and bars, no brand | [street] a row at Global Village |
| boat_rack | two-tier rack with ten hulls, keel up, red, orange, yellow and blue | hull colours, length and spacing [aerial] Outdoor Centre yard; posts and second tier [inferred] |
| player_shelter | 4.0 x 1.5 m team shelter: dark frame, clear panels, red base, bench | plan, frame and red base [aerial] Hawkings Field; height and panels [inferred] |
| bleacher_small | aluminium stand 5.2 m, five rows, aisle, back rail | rows, aisle and rail shadow [aerial] Field 5; step size [inferred] |
| planter_drum | concrete drum 4.3 m across, tan top | plan [aerial] Mac Hall south plaza; 0.6 m height from its shadow, soil [inferred] |
| cabinet_green | green two-door cabinet 1.1 x 0.7 m on a pad | green box [aerial] beside that ramp; doors and height [inferred] |

## Poles, banners and flags

SV = Google Street View photospheres by UC Geospatial (Jun to Sep 2026), LA = Apple Look Around (about 2025), Esri = World Imagery z20. All viewed only.

| Kind | Model | Basis |
|---|---|---|
| lamp | 4.5 m black pole, four slanted flat struts, 0.62 m flat disc with LEDs under it | [seen] SV 51.07902,-114.12628 and 51.07811,-114.12821; height scaled from the first (OSM says 3.5 m) |
| lamp_banner_om | that lamp with two 0.55 x 1.5 m banners: orange with crest and UNIVERSITY OF CALGARY, magenta with "Start something." | [seen] SV 51.07882,-114.12699 and 51.07774,-114.12817 |
| lamp_banner_oy | orange crest banner and amber "Start something." | colours [seen] SV Swann Mall; print of the amber one [inferred] from lamp_banner_rr |
| lamp_banner_rr | amber with a red spark, "Start something." and loose lines; orange to red with "Canada's entrepreneurial university." | [seen] SV 51.07902,-114.12628, read letter by letter |
| road_lamp, road_lamp_black | 8 m davit pole bent in one curve, flat LED head, footing, base cover, hand-hole; galvanized on city poles, black on university ones | curve and black [seen] SV 51.07634,-114.13189; galvanized [seen] LA 24 Avenue; who owns which: scripts/fetch_lamps.py; base details [inferred] |
| lamp_arc_red, lamp_arc_campaign | the black davit with one 0.6 x 1.8 m banner, magenta or amber | [seen] SV 51.08079,-114.12988 (both); the Engineering NE one from the 2026 survey; print [inferred] from the path lamps |
| flagpole | 9 m aluminium, base collar, bell truck, halyard, cleat, no flag | [seen] LA 51.0750,-114.1282; height scaled from the 1.6 m name wall |
| flag_canada, flag_alberta | 1.8 x 0.9 m | [seen] LA south entrance; [osm] Dining Centre pair; red flag [seen] SV Swann Mall |
| flag_ucalgary | white, crest over UNIVERSITY OF CALGARY | [seen] ucalgary.ca news photo, 30 Sep 2022, Dining Centre; white flag [seen] LA south entrance; which of the west pair flies it [inferred] |
| flag_treaty7 | white, round picture over seven black feathers | a white and black flag [seen] LA on the fourth pole; that it is Treaty 7's [inferred] from the one carried in the 2022 photo; the picture is simplified |
| signal_mast | 7.5 m pole, arm rising to 6.2 m, yellow heads on yellow backplates, three lenses under black visors, ped heads, button, footing | [seen] LA 51.0747,-114.1285 and Campus Dr / 32 Ave; base bolts [inferred] |
| ped_signal | 3 m pole, black hooded head: orange hand over a white walking person, button | [seen] LA Campus Dr / 32 Ave |
| signal_cabinet | 1.0 x 0.65 x 1.5 m aluminium cabinet on a pad, louvred door | [seen] LA, SE corner of University Dr and 24 Ave, +-4 m; door details [inferred] |
| stop_sign | 0.75 m octagon, STOP in type, two bolts | [seen] LA 51.0796,-114.1343 |

The line-up at the south entrance changes: LA shows Canada, Alberta, white, white and black from the west on one pass, and only Canada and Alberta on another.
