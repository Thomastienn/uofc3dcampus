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
| bollard | 0.3 m round, 0.93 m, domed top, yellow, two white reflective bands | material=concrete, colour=yellow [osm] |
| waste_basket | 0.5 m round black slatted bin, 0.97 m, dark throw opening under a domed hood | colour=black [osm]; shape [inferred] |
| hydrant | 0.8 m yellow pillar: flanged barrel, bonnet, operating nut, two capped side nozzles, capped pumper nozzle to the front | fire_hydrant:type=pillar, colour=yellow [osm]; shape [inferred] |
| info_board | campus directory: 1.14 x 1.3 m abstract map face (lawns, water, buildings, paths, a red dot; no lettering) both sides, red header, roof cap, two dark posts, 2.34 m | information=map/board [osm]; look [inferred] (UCalgary red) |
| guidepost | 0.4 x 0.2 m dark chamfered pylon on a concrete plinth, 2.4 m, red cap, light panels with abstract direction lines | information=guidepost [osm]; look [inferred] |
| flagpole | 10.2 m aluminium pole, ball finial, halyard and cleat, waving 1.8 x 0.9 m Canada flag (red-white-red, diamond leaf) | man_made=flagpole, one Canada and one Alberta flag [osm]; height [inferred]; every pole gets the red flag |
| help_phone | 2.75 m dark chamfered pylon, red call panel with speaker and button, white band, blue light under a dark cap | emergency=phone, indoor=no [osm]; look [inferred] |
| bike_repair | 1.55 m post with hanger arm and rubber hooks, tool holders, pump with gauge and hose, on a concrete pad | amenity=bicycle_repair_station [osm]; Dero Fixit type [inferred] |
| firepit, bbq, drinking_water | concrete ring 1.4 m with ash and logs; pedestal grill 0.6 x 0.4 m with grate and wind guards; steel pedestal fountain with bubbler | built for completeness; none on the core main campus in OSM today [inferred] |
| pay_shelter | Lot 32 glass booth 3 x 2 m on a pad, curved roof, red bands, pay cabinet (screen, keypad), two yellow bollards | outdoor.ts PLACED (OSM way/1353419647); look [inferred] |
| bus_shelter | Calgary Transit glass shelter 3.8 x 1.7 x 2.56 m on a pad: dark frame and roof, glass back and end walls, frit band, stop sign pole beside the right end | footprint, colours and sign plate as the boxes viewer/src/map/dressing.ts drew (shelter=yes stops); details [inferred] |
| bus_sign | grey pole 2.8 m, blue plate 0.45 x 0.55 m at 2.55 m (route face drawn by the viewer), timetable case | as dressing.ts sign(); Calgary Transit blue [inferred] |
| shelter_bench | 2.2 x 0.4 m bench, three boards on two pedestals, against the shelter back wall, origin at the shelter origin | as dressing.ts (bench=yes stops) |

The outdoor gym station has no kind here: models/SPT_FITNESS_DC covers it.

Only things OpenStreetMap maps as permanent objects are drawn (checked Dec 2026). There are no people, patio
tables, umbrellas, planters, food carts, ATMs or vending machines: OSM maps outdoor seating areas but not the
objects in them, its campus ATMs are inside buildings, and it maps no outdoor vending machine or main-campus
planter. A bus shelter has a bench only where the stop is tagged bench=yes.

Facing: OSM `direction` (degrees or compass) where tagged; else the front faces the nearest path or road
within 15 m (viewer/src/map/osmGround.ts `props`). Bollards stay where mapped.
