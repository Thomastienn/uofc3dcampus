# TFKB (Taylor Family Kinesiology Building) reference notes

Two storeys on the old Lot 13. No floor plans, no OSM way, no LiDAR (the 2020 survey shows the car park), no committable photo.
Marks: [seen] on the City aerial of 16-18 Sep 2026, [render] in an architect render (planned, not photographed), [shadow] worked
out from the aerial's shadows, [inferred] deduced. In September 2026 the building was roofed and sheathed; the cladding was not up.

## Which way the renders look
| Render | View | Why |
|---|---|---|
| gec2 (plaza) | From the south-southeast to the north-northwest, camera at world (-252, -102) | The left wall runs away at a slant and ends in a corner that stands 3.6 m in front of the right wall. Only the south side has that: the west wing's slanted south edge and its step to the east block. The grey tower with an orange edge behind it is Crowsnest Hall, to the west |
| gec5 (street) | From the southwest to the northeast, camera at world (-293, -112), on the street west of the site | A long wall on the left, a short one on the right that ends in the glass corner, the east block behind it. The blue glass building on the left is CCIT, to the north. So the long wall is the west face |

Both cameras were solved from building corners against the measured footprint, with a level camera and a shifted lens (cameras `gec2`, `gec5` in build.py).
gec2 fits within 11 px of 2560. gec5 fits within 17 px, and only if the plan may move by up to 2.5 m, so the drawn design differs a little from the building.
Scale check: the glazing bars come out 1.23 m apart and the folds 0.40 m, which is a 4 ft grid (1.219 m) with three folds: the scale is right within 1-2 %.

## Footprint (world metres, x east, z south)
(-279.2, -123.0), (-260.0, -119.25), (-260.0, -122.9), (-225.6, -122.9), (-225.6, -157.1), (-279.2, -157.1); 1,870 m2. This is the outer line of the cladding.

The aerial leans: the west wall is visible and the roof edge lies 2.1 m east and 0.2 m north of the wall's foot. The roof as pictured
(x -277.0..-223.5) is therefore not the footprint. Three things fix the ground line: the concrete foot of the west and south walls [seen],
the west edge of the shadow (x -279.55 at its tip), the east edge of the shadow (x -225.7). They agree within 0.3 m.
Area check: west wing on two floors (1,380) + the plant strip (230) + the east hall on one (950) = 2,560 m2 gross, against the published 2,300-2,470.

## Height: a guess, 9.8 m to the top of the coping (+/- 0.5 m)
| Method | Result |
|---|---|
| Renders, camera solved on the footprint | west wing 9.7-9.9, east block 9.6-9.8, glass corner 9.4-9.6. The man beside the wall, taken as 1.75 m tall, gives 8.9-9.2; an eye height of 1.6 m gives 9.7 |
| Shadow on the aerial | 11.2 m long north of the west wing. Sun 41.1 degrees high (17 Sep, near noon: the shadow points 1 degree west of north), so 9.8 m over the ground there |
| Check of the sun on Engineering Block F (heights from models/ENF, LiDAR) | north wall 18.5-19.3 m over the yard, shadow 21.7 m: 40-42 degrees. Its two penthouses on its own roof give 38.5-39.5 degrees, which would make this building 9.0-9.3 m |
| East block | its shadow edge is less clear; with the ground 0.8 m lower there it is level with the west wing |

Other heights: underside of the cladding 3.7 m, top of the light panels and door heads 2.25 m [render]. Plant yard floor 5.3 m, units 8.3 m, from the
shadow of the east block on them [shadow], +/- 0.5 m. The solid wall round the yard was 6.5 m high in September [shadow].

## Faces
| Face | Content |
|---|---|
| South, west wing | folded bronze metal over glazing on a 1.22 m grid, transom at 2.25 m [render]. The glazing is seen at both ends; trees hide the middle [inferred] |
| Glass corner | full height, from 0.8 m on the south face round the whole east step; bars at 2.25, 3.7, 4.7, 7.2 and 8.7 m [render] |
| South, east block | folded metal, strip window 2.25-3.6 m, light vertical panels 0.41 m wide, wall sign "Taylor Family Kinesiology Building" 9.6 m long in dark letters 0.46 m high [render]. The east half is outside the picture [inferred: same] |
| West | folded metal; from the south: four glazed bays, brown door, light panels under a strip window, four glazed bays at the north end [render] |
| East, north | no picture shows them. Plain bronze metal over plain light panels, no windows or doors [inferred] |
| Folds | creases 0.2 m apart that swap between proud and set back at mid height, which makes the long triangles [render]; depth 0.2 m [inferred] |
| Set-back | the ground storey stands 0.35 m behind the cladding [render: some set-back; depth inferred] |
| Roof | light grey, one level, raised joint between the two halves, about ten tall vent pipes [seen], eight of them drawn 1.2 m high. Small drains and stubs omitted. The pipes make `height_m` 10.65 in meta.json; the building's own top is 9.8 |
| Plant yard | sunken strip north of the east block with two units [seen]. In September an open steel frame stood round it, up to roof level [shadow]; it is drawn as a finished bronze screen [inferred] |

## Entrances
| Door | Position | Look |
|---|---|---|
| Main | east side of the glass corner, onto the plaza, world (-260.4, -121.4) | double door, brown frames, glass leaves, level with the plaza [render]; leaf width 0.75 m [inferred] |
| West | west face, 5.5 m from the southwest corner, world (-278.9, -128.8) | brown single door with a small pane, dark glass over it [render] |

gec2 also shows red marks and a second set of doors behind the south glazing: they are inside, not modelled.

## The building site look (`TFKB_site*.glb`, `build(site=True)`)
The same building as it stood in September 2026, before the cladding: same footprint, heights, roof and openings.
| Part | Content |
|---|---|
| Walls | flat sheathing on the planes the cladding hangs from. The west wall shows on the aerial as a blue-grey strip beside the roof [seen]; the exact colour, and the same sheathing on the other walls and the ground storey, are a [guess] |
| Boards | 1.2 x 2.4 m, laid flat in staggered rows, dark tape on the joints [guess] |
| Girts | three thin metal lines on the west wall, the west wing's south wall and half of the east block's south wall [guess] |
| Openings | glazed as in the finished look; closed with pale plastic sheet: two bays and one upper pane on the south, three and two panes of the strip windows on the south and west, one bay at the west wall's north end, one pane of the glass corner [guess] |
| Doors | plain plywood, at the finished doors' places [guess] |
| Plant yard | solid wall 6.5 m high, an open steel frame over it up to roof level, posts about 8.7 m apart, a second rail at 7.9 m [shadow]; that the frame also runs along the east side, and its section, are a [guess] |
| Coping | bare light metal in place of bronze [guess] |

No fence, scaffolding, crane or materials in the model.

## Known gaps
- Everything marked [render] is the plan of the architect. Check it against photos once the building is finished.
- No trees, plaza furniture, sign post or earth in the model. The concrete foot runs to 0.5 m under the floor.
- The 2020 ground had a bank at the southeast corner, 1.6 m over the floor: data/worksites_manual.json `floor` levels it.
- QA reports the sign's letters as detached: they are flat faces 3 cm in front of the panels (`lettering.py`), as on other buildings.
