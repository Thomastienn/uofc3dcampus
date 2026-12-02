# Street furniture: references

[seen] in a view-only photo, [osm] from OSM tags, [inferred] not seen.

| Kind | Model | Basis |
|---|---|---|
| lamp | 3.55 m black pole on a 0.45 m base, flat round head 0.76 m across with a white diffuser | shape and colour [seen] TFDL quad, fall35; height 3.5 m [osm] (43 lamps), colour=black [osm] |
| road_lamp | 8 m galvanized pole, bent arm 2 m over the road, cobra head | lamp_mount=bent_mast, direction [osm]; height and look [inferred] |
| bench | 1.8 m wooden seat at 0.45 m, two black steel frames, back board | backrest=yes, material=wood [osm]; dark frames [seen] south courtyard; sizes [inferred] |
| bench_backless | same without the back | backrest=no [osm]; plank benches [seen] Swann Mall |
| bike_rack | (not at the Kinesiology entrance: models/STR_KNA_BIKES) five galvanized inverted-U stands, 0.85 m tall, 0.8 m apart | bicycle_parking=stands most common [osm]; stands [seen] fall71; one model for every capacity [inferred] |
| picnic_table | 1.8 m top at 0.75 m, two bench boards, A-frame legs | colour #b5835a [osm]; design [inferred] |
| bollard | 0.3 m round, 0.9 m, yellow | material=concrete, colour=yellow [osm] |
| waste_basket | 0.5 m round black bin, 0.95 m | colour=black [osm]; shape [inferred] |
| hydrant | 0.8 m yellow pillar, two side nozzles, pumper nozzle to the front | fire_hydrant:type=pillar, colour=yellow [osm]; shape [inferred] |
| info_board | campus directory: 1.2 x 1.4 m map face, red header, two dark posts, 2.3 m | information=map/board [osm]; look [inferred] (UCalgary red) |
| guidepost | 0.4 x 0.2 m dark pylon, 2.4 m, red cap, light panels | information=guidepost [osm]; look [inferred] |
| flagpole | 10 m aluminium pole, 1.8 x 0.9 m red flag | man_made=flagpole, one Canada and one Alberta flag [osm]; height [inferred]; every pole gets the red flag |
| help_phone | 2.7 m dark pylon, red call panel, blue light | emergency=phone, indoor=no [osm]; look [inferred] |
| bike_repair | 1.6 m post with hanger arm, pump beside it | amenity=bicycle_repair_station [osm]; Dero Fixit type [inferred] |
| firepit, bbq, drinking_water | concrete ring 1.4 m; pedestal grill; steel pedestal fountain | built for completeness; none on the core main campus in OSM today [inferred] |

The outdoor gym station has no kind here: models/SPT_FITNESS_DC covers it.

Only things OpenStreetMap maps as permanent objects are drawn (checked Dec 2026). There are no people, patio
tables, umbrellas, planters, food carts, ATMs or vending machines: OSM maps outdoor seating areas but not the
objects in them, its campus ATMs are inside buildings, and it maps no outdoor vending machine or main-campus
planter. A bus shelter has a bench only where the stop is tagged bench=yes.

Facing: OSM `direction` (degrees or compass) where tagged; else the front faces the nearest path or road
within 15 m (viewer/src/map/osmGround.ts `props`). Bollards stay where mapped.
