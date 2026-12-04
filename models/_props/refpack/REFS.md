# Street furniture: references

Three LOD tiers per kind (propkit, models/_tools/PROPS.md): hi adds the small parts (bands, nozzles, rails, patches), md the shaped parts, lo a crude stand-in.

[seen] in a view-only photo, [osm] from OSM tags, [inferred] not seen.

| Kind | Model | Basis |
|---|---|---|
| lamp | 3.58 m black pole on a flanged 0.45 m base, flat round head 0.77 m across over a white diffuser | shape and colour [seen] TFDL quad, fall35; height 3.5 m [osm] (43 lamps), colour=black [osm] |
| road_lamp | 8 m galvanized tapered pole on a bolted base plate, curved arm 2 m over the road, cobra head with a lens | lamp_mount=bent_mast, direction [osm]; height and look [inferred] |
| bench | 1.8 m seat of four wooden boards at 0.46 m, two black steel frames with armrests, three back boards leaning 10 degrees | backrest=yes, material=wood [osm]; dark frames [seen] south courtyard; sizes [inferred] |
| bench_backless | three heavier planks on two inverted-U black frames, no back | backrest=no [osm]; plank benches [seen] Swann Mall |
| bike_rack | (not at the Kinesiology entrance: models/STR_KNA_BIKES) five galvanized round-tube inverted-U stands, 0.85 m tall, 0.8 m apart, on two ground rails | bicycle_parking=stands most common [osm]; stands [seen] fall71; one model for every capacity [inferred] |
| picnic_table | 1.8 m top of five boards at 0.76 m, two boards a side at 0.46 m, A-frame legs, seat bearers, cleats | colour #b5835a [osm]; design [inferred] |
| patio_table | grey composite table 4.8 x 0.8 m at 0.76 m on three leg frames, a separate 4.8 m backless bench each side | [seen] Street View 2023 and Esri aerial, Scurfield Hall east patio (2 sets) |
| lounger | grey composite recliner 2.0 x 0.7 m, bed 0.36 m, backrest to 0.95 m | [seen] Street View 2023 and Esri aerial, Scurfield Hall east patio (4 along the NW edge) |
| bollard | 0.3 m round, 0.93 m, domed top, yellow, two white reflective bands | material=concrete, colour=yellow [osm] |
| bollard_steel | 0.11 m stainless post, 1.0 m, domed top | [seen] Street View Jun 2022 at the EEEL north plaza (viewer/src/map/ground/outdoor.ts STEEL_BOLLARDS swaps the kind there) |
| waste_basket | black four-stream cabinet 2.0 x 0.6 x 1.18 m with a lid lip, dark gaps between bays, a throw slot and a label panel per bay (grey, blue, blue, green; no lettering) | colour=black [osm]; cabinet [seen] Street View Jun 2022 at EEEL and the Taylor Institute; every waste_basket gets it |
| hydrant | 0.8 m yellow pillar: flanged barrel, bonnet, operating nut, two capped side nozzles, capped pumper nozzle to the front | fire_hydrant:type=pillar, colour=yellow [osm]; shape [inferred] |
| info_board | campus directory: 1.14 x 1.3 m abstract map face (lawns, water, buildings, paths, a red dot; no lettering) both sides, red header, roof cap, two dark posts, 2.34 m | information=map/board [osm]; look [inferred] (UCalgary red) |
| guidepost | 3.0 m slim black pole with a cap, five white finger arms 0.7 x 0.11 m stacked 2.2-2.85 m, each pointing its own way (no lettering) | information=guidepost [osm]; fingerpost [seen] Street View Sep 2026 by Scurfield Hall (3.58 m lamp beside for scale); arm count and bearings [inferred] |
| flagpole | 10.2 m aluminium pole, ball finial, halyard and cleat, waving 1.8 x 0.9 m Canada flag (red-white-red, diamond leaf) | man_made=flagpole, one Canada and one Alberta flag [osm]; height [inferred]; every pole gets the red flag |
| help_phone | 2.0 m light-grey square pylon 0.26 m, blue head box with a white handset mark each face, dark speaker and button panel to the front; the side ASSISTANCE lettering is left out | emergency=phone [osm]; look [seen] Street View at EEEL and Lot 32 (2026); panel [inferred] |
| bike_repair | 1.55 m post with hanger arm and rubber hooks, tool holders, pump with gauge and hose, on a concrete pad | amenity=bicycle_repair_station [osm]; Dero Fixit type [inferred] |
| firepit, bbq, drinking_water | concrete ring 1.4 m with ash and logs; pedestal grill 0.6 x 0.4 m with grate and wind guards; steel pedestal fountain with bubbler | built for completeness; none on the core main campus in OSM today [inferred] |
| pay_shelter | Lot 32 pay station: four-bay shelter open to the front, five grey posts a side, glass back and ends, curved green glass roof (eave 2.35 m, peak 2.55 m) overhanging the front, a red pay machine per bay, pad running SW under the help phone, four yellow bollards in front; PAY HERE lettering left out | footprint 5.0 x 2.5 m OSM way/1353419647; look [seen] Street View Jul 2026 |
| bus_shelter | Calgary Transit glass shelter 3.8 x 1.7 x 2.56 m on a pad: dark frame and roof, glass back and end walls, frit band, stop sign pole beside the right end | footprint, colours and sign plate as the boxes viewer/src/map/ground/dressing.ts drew (shelter=yes stops); details [inferred] |
| bus_sign | grey pole 2.8 m, blue plate 0.45 x 0.55 m at 2.55 m (route face drawn by the viewer), timetable case | as dressing.ts sign(); Calgary Transit blue [inferred] |
| shelter_bench | 2.2 x 0.4 m bench, three boards on two pedestals, against the shelter back wall, origin at the shelter origin | as dressing.ts (bench=yes stops) |

The outdoor gym station has no kind here: models/SPT_FITNESS_DC covers it.

Only things OpenStreetMap maps as permanent objects are drawn (checked Dec 2026). There are no people, patio
tables, umbrellas, planters, food carts, ATMs or vending machines: OSM maps outdoor seating areas but not the
objects in them, its campus ATMs are inside buildings, and it maps no outdoor vending machine or main-campus
planter. A bus shelter has a bench only where the stop is tagged bench=yes.

Facing: OSM `direction` (degrees or compass) where tagged; else the front faces the nearest path or road
within 15 m (viewer/src/map/ground/osmGround.ts `props`). Bollards stay where mapped.

## Road furniture

Placed by viewer/src/map/ground/roads.ts from OpenStreetMap nodes (scripts/osm_roads.py): `footway=crossing` ways and
`highway=crossing` nodes with `crossing:markings` (unmarked crossings get no paint), `highway=traffic_signals`,
`highway=stop` and `highway=give_way`. Data © OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright).

| kind | look | source |
|---|---|---|
| crosswalk paint | lines: two 0.25 m side lines 3 m apart; ladder: side lines plus 0.5 m bars (0.6 m gaps) parallel to the traffic; zebra: bars only; 0.3 m short of the kerb | [seen] Apple Look Around (2025), Campus Dr ladder ~51.0759,-114.1277; Esri World Imagery aerials of campus junctions |
| stop bar | 0.5 m white bar across the approach lanes at directional signals | [seen] Look Around, Campus Dr / 32 Ave NW |
| signal_mast | galvanized 7.5 m pole on the far right corner, 7.5 m arm at 6 m, two horizontal yellow 3-light heads, a vertical head on the pole, two black ped heads, yellow push button | [seen] Look Around, Campus Dr / 32 Ave NW ~51.0814,-114.1309; all heads drawn green [inferred] |
| ped_signal | 3 m galvanized pole, black ped head facing across the crosswalk, push button | [seen] same junction |
| stop_sign | 0.75 m red octagon, white border and STOP, bottom 2 m up, aluminium back, round post | [seen] Look Around, all-way stop ~51.0796,-114.1343 |
| yield_sign | 0.9 m inverted triangle, red border, white middle | no campus example found; standard Canadian RA-2 design [inferred] |

Apple Look Around and Esri World Imagery were viewed only; no imagery is stored in the repo.
