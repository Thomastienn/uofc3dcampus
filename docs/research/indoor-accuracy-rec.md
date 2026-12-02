# Indoor fit-out accuracy: recreation, washrooms, seating, refill stations

Audit of 2026-12-02. Standard: keep only what certainly stands there on an ordinary day (position may be
approximate); remove what is guessed. Photos were looked at for reference and are not stored.

## Sources

| What | URL |
| --- | --- |
| Kinesiology main and lower floor maps | <https://active-living.ucalgary.ca/sites/default/files/teams/1/Active%20Living%20Basement%20Floor.pdf>, <https://active-living.ucalgary.ca/sites/default/files/teams/1/Active%20Living%20Main%20Floor.pdf> |
| Gym and studio descriptions and photos | <https://kinesiology.ucalgary.ca/facility-spaces> |
| Jack Simpson bleachers, 2019 (photos) | <https://ucalgary.ca/news/new-bleachers-jack-simpson-gymnasium-unveiled-convocation> |
| Pool set-up and photos | <https://active-living.ucalgary.ca/facilities/aquatic-centre> |
| Fitness equipment | <https://active-living.ucalgary.ca/facilities/fitness-centres>, <https://active-living.ucalgary.ca/facilities/fitness-centres/running-track>, <https://active-living.ucalgary.ca/facilities/gymnasiums/gold-fitness-alcove> |
| Racquet centre map and west-side change | <https://active-living.ucalgary.ca/sites/default/files/teams/1/2026-KIN-Racquet-Centre-map-(1)-(1).pdf>, <https://active-living.ucalgary.ca/facilities/racquet-centre/racquet-centre-update> |
| Climbing and bouldering walls, MoonBoard and Kilter Board | <https://outdoor-centre.ucalgary.ca/climbingbouldering-wall>, <https://outdoor-centre.ucalgary.ca/climbingbouldering-wall/moonboard-kilter-board> |
| Gymnastics equipment | <https://ucalgary.ca/pubs/calendar/archives/2015/active-living.html>, <https://active-living.ucalgary.ca/facilities/gymnastics-centres/ucalgary-gymnastics-calgary> (photo) |
| Olympic Oval ice and running track | <https://oval.ucalgary.ca/about/38> |
| Single and multi stall washrooms | <https://su.ucalgary.ca/wp-content/uploads/2025/11/2025-2026-Gender-Inclusive-Washroom-Guide.pdf> |
| Study area furniture notes and status | <https://services5.arcgis.com/oegdSE8JU1e7fUHu/arcgis/rest/services/Study_Spaces/FeatureServer> |

## Removed

| What | Why |
| --- | --- |
| Nets in the Red, Gold and Jack Simpson gyms | put up per booking; the photos disagree with each other |
| Pool starting blocks and the darker "deep" half | no blocks in the pool photo; no source says which end is deep |
| Rink goals in the Oval | hockey, short track and public skating differ |
| Climbing wall modules in KNB 80 | 80 is the entrance; the wall stays in 80A behind it |
| Leg press and selector press in High Performance (KNA 17) | the room photo shows racks, platforms, benches and cable frames |
| Plyo boxes, bench and rower in the functional corner | not on the Gold alcove's equipment list; the track end gets benches and racks from the free weight zone |
| Barres in studios KNA 163, KNA 170, KNB 70 | only KNA 117 is described with barres |
| Cubicles in washrooms under 14 m2 | the guide's single stall rooms reach 13.9 m2; they get one toilet and a basin |
| Tables outside food court and eating areas | the layer calls those rooms chairs, benches, cubicles or says nothing about furniture |
| CHD 210, CHD 301, ICT 352 reading rooms (places.json: 144 to 141) | layer status `C`, whose domain name is "Closed" |
| 37 of 40 refill stations in 3D | floor not confirmed; search and map pins still list them with that warning |

## Kept, with the evidence

| What | Evidence | Strength |
| --- | --- | --- |
| Bouldering wall in KNA 62 | the lower floor map draws it unnumbered; the strip, its stair at the far end, its door on the corridor and its offset from KNA 17 and 13 match room 62 | good |
| Pool viewing seats in KNA 271 | the map shows stairs to a viewing area, a pool photo shows tiered seats upstairs, 271 is the only upper-floor room along the pool | good; seat rows approximate |
| Jack Simpson stands on both long sides, curtains rolled up (now red), main court added | about 2600 bleacher seats and curtains on the facility page; photos show the stands extended outside events and the central court | good; whether the stands retract on drop-in days is not known |
| Gold Gym floor now grey | facility photo | good |
| Pool 50 x 18 m, bulkhead, lane ropes, backstroke flags, ladders, one lifeguard chair | aquatic page ("most often" 25 m) and photos | good |
| Studio mirrors in KNA 117, 163, 170 and KNB 70 | facility page | good |
| Squash and racquetball courts | the 2026 map and the plan room sizes agree (7 and 3) | good |
| Strength zones in the former west courts (KNB 170-177) | Active Living lists free weights and machines on the west side | side good, which room holds what approximate |
| Gymnastics apparatus and foam pit | 2015 calendar lists sprung floor, trampoline, foam pits, bars, rings, beams, vaults; pommel horse only seen in a search summary of the artistic programme | medium (old list) |
| Oval 400 m ice, two rinks, running track (now two lanes) | Oval page; ice is out April to June, the model shows the ice season | good |
| Food court and eating area tables | layer note "Food Facility Seating" | good; count and positions generic |
| Washroom rooms of 14 m2 and more with cubicles | blue washroom fill or `W` suffix on the plans | fixtures generic |

## Still unverified or missing

- MoonBoard and Kilter Board on the racquet centre's west side: room not stated, not modelled.
- Spin bikes and ball racks in KNB 70, the Oval's 110 m sprint track, the Gold Gym's divider curtain: seen in
  sources, not modelled.
- Which of the washrooms under 14 m2 have cubicles.
- Furniture in the study areas and lounges that lost their tables, and the real floor of 37 refill stations:
  needs a site visit.
- `docs/research/places.md` still counts 144 places.
