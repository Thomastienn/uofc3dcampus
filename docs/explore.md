# Explore 3D

Drag the **Explore 3D** button onto the main campus map. Drop on a path or lawn to stand there, or on a building or its label to go inside. A drop on a building opens its entrance floor.

Click **Explore 3D** for the Olympic Arch approach, or zoom close first to start near the centre of the map. To reach a particular room, search for it and choose **3D view**. **Back to map** returns to the view and selection you left.

![Daytime campus map with search and quick actions](explore/map.jpg)

## Get around

Walk with W A S D. The first step takes the mouse: from then on it looks around with no button held. Esc frees it again for the buttons on the screen, and the next Esc leaves Explore. With a free mouse, drag to look around, click or tap the ground to move, or a building to enter it. **Enter** names the building ahead. **Teleport** searches buildings, rooms and places across the main campus. Try **MS 211** or **MacEwan Student Centre**.

You walk through inside walls, doors and furniture. A building's outer walls always stop you, so its doors are the only ways in and out. Steps, terraces and low walls outdoors are as high as they are drawn: you walk up what is under 45 cm, and jump onto or over what is up to a metre. You walk at 6 m/s outdoors, 4.5 m/s indoors and 3 m/s on stairs, and sprint at 16, 8 and 5. The four-corner button hides controls on the map or in Explore. Tap it again to bring them back.

![Walking toward the Olympic Arch in Explore 3D](explore/campus.jpg)

| Action | Desktop | Phone |
| --- | --- | --- |
| Move continuously | W A S D or ↑ ↓ | Drag the left stick |
| Turn | Move the mouse once you walk, drag the scene, or press ← → | Drag the scene with a second finger |
| Climb stairs | Walk onto them, and turn where they turn | Walk onto them, and turn where they turn |
| Sprint | Hold Shift | Push the stick to the edge |
| Jump | Space | — |
| Zoom | Scroll wheel | — |
| Zoom the small map | Scroll over it, or + and − | Open it first |
| Free the mouse | Esc | — |
| Leave Explore | Esc with a free mouse, or Back to map | Back to map |

Explore starts with the map's time of day and season, which follow Calgary's clock and calendar unless you picked others in Settings.

## Building floors

The card at top left says where you are as you walk: the building, the room, corridor, stairs or washroom you stand in, and the two rooms whose doors come next in a corridor. A room also shows its use and seats where a source gives them. The same line names the building you face, up to 180 m ahead. When you come to another building or floor, its name shows for three seconds, once in half a minute at most. **Nearest** lists the closest stairs, elevator, washroom and exit with the metres to walk, measured on the navigation graph. It avoids card doors and ways through rooms when there is another. An exit on another floor names the stairs or elevator to take. Pick one to stand in front of it.

Walk up and down any stair. Step onto its foot or its head and walk where you like on it: nothing but you turns the view. Its sides hold you until you jump, onto a flight or off it. Half way the other floor takes over, with no wait when it is ready. The stairwell is open, so you see up and down it, and a board on its edge names the floor each flight leads to. Where a stair up and one down start at the same spot, look down to go down.

**Floor** changes levels at once, and its buttons come up by themselves when you stand in an elevator. You keep your spot and the way you look, so a stair or elevator leads to itself. The small map names your building, and at its edges tags point to the buildings around it: always the nearer of the library and Mac Hall, then the nearest others. Open it to see the whole floor with north at the top, in the plan's colours: cream corridors, white rooms, orange stairs, red elevators, blue washrooms, grey walls and your own space in blue. Drag it to move, and scroll, pinch or use + and − to zoom. The room or building under the pointer turns orange and is named below the map. Tap it to jump there. Switch to **Campus** to pick a different building or path. **Outside** takes you out of the nearest door, and **Enter** takes you in through the nearest one.

![MacEwan Student Centre corridor with room signs](explore/hallway.jpg)

![Tap a room or hallway on the expanded floor plan](explore/floor.jpg)

The walls, doorways and room labels follow the campus plans. Doors across a corridor count as doors where the plan draws them shut, as a thin line in a thicker wall. Where a plan shows no doorway into a room, the wall is drawn closed: walk through it, or use the floor map or **Teleport**. Landing points move to nearby walkable space. Some floors have limited detail. Signs and furnishings are illustrative. Study-space and library listings inform furniture layouts in rooms with a known use and capacity. Other rooms can be empty. Use the campus map for accessibility information and directions. A stair takes its flights from the tread lines of its plans, and climbs the way they show: the flight cut by a break line, or the only one on the lowest floor, goes up first. Where no floor of a stairwell draws its treads (about a third, such as the library's), its flights are a guess from the outline and the doors, `guess` in `data/props.json`: on stairs whose plans do draw them, the same guess gets the way up right for 87% and the side it starts on for about half.

## What the insides look like

Each building has an accent colour, and its halls have their own walls, floor, ceiling and tone of light: red-brown quarry tiles under white ducts in Social Sciences, cream tiles and dark block in the MacEwan Student Centre, wood slats over grey stone in Science Theatres. Two buildings joined by a link never share an accent. The floor tells the kind of space. Corridors are hard floor with a stripe in the accent along the walls, broken at every doorway. Rooms are carpet, washrooms small tiles, and stairs have their own colour on the floor and the lower wall.

None of it is exact, and part of it is a guess:

- 249 classrooms in 32 buildings look like the photos in UCalgary's Classroom Search Tool: the kind and colour of each wall, the floor, the ceiling, the lamps, the boards, the tables and the chairs, and how the tables stand (`data/interiors/looks/`, `docs/research/rooms.md`). The colours are judged by eye. The number of seats is the listed capacity, and their places are worked out from the plan.
- For 22 buildings the kind and colour of the halls' materials come from a photo of a hall or lobby, for 5 from photos of their classrooms (`docs/research/interiors.md`). That all halls of the building look like that spot is a guess. `viewer/src/explore/indoor/surfaces/materials.ts` says which is which.
- The other buildings have the materials of one of five families (brick, wood, concrete, white with pale wood, lab). The family follows the year and the outside of the building (`data/building_info.json`, `models/<CODE>`) and also sets the windows and door frames of every building. A building not in the table gets the wood family.
- The accent is picked by hand to keep neighbours apart (`palette.ts`).
- The plans mark no windows. A wall has them where only the outer wall lies behind it, at most 1.5 m thick, on floors at or above the ground floor. Washrooms, shafts and lifts have none, nor do rooms over 200 m² (theatres and gyms) outside the white family. Their size and spacing follow the family. The exterior models are not asked, so a wall that is blank outside can have a window inside.
- The ground floors of Social Sciences and the Education Classroom Block have one large space without a number. It is drawn as a corridor.

The graphics setting counts inside too. On Very low the walls, floors and ceilings are plain colours, with no lamps and no furniture. Low and Medium add the textures, the furniture and the shade of the lamps. High adds floors that shine and soft shade in the corners and under the furniture. A change of the setting builds the floor again where one stands.

### Seats in the halls

Benches, couches, chairs, stools and cubicles stand in the halls and open areas where the university's list of study spaces has them, such as the row of cubicles in Mathematical Sciences between Earth Sciences and Science Theatres. The list gives the kind, the number of seats (at most 24 are drawn for one row) and a point or the hall. The exact place along the nearest walls and the look are a guess. A row of the list that names no furniture, such as "Hallway", gets none. `viewer/src/interior/roomUse/hallSeats.ts` places them when the data is baked, clear of doors and walking lines, and they show on the map's floor plans too.

## Signs

Signs hang over the corridors in the building's own colour. At each crossing, over a door across a corridor and along a long corridor, an arrow shows which way the rooms, the nearest stairs, elevator and washrooms, the exits and the next building lie. A sign that would repeat the one before it is left out. The back of a sign names the floor and the building. Stairs and elevators have a board with the floor number over their door, and a pictogram that stands out from the wall. Washrooms have a neutral pictogram, because the plans do not say for whom they are. A room's sign also says what the room is for when a source does.

`viewer/src/explore/indoor/signs/` works all of this out from the floor's navigation graph. Everything lies the way the shortest walk goes. No sign points through a locked door or a room, or to an emergency exit. What the graph does not join to the corridors is left out. In a range such as 202 – 223, no room of the floor in between lies another way, except a room whose own door is at the crossing. The look and the places of the signs are illustrative.

## Wall graphics

Large letters on a field of the building's accent, such as **MS 1**, say the building and the floor from 20 m away. They stand on the wall you face where a corridor ends or turns, opposite stairs and elevators, ahead of and beside the entrances and links, and along a long corridor. They keep clear of doors, windows, corners and signs, and stand at least 9 m apart. They are not there in the real buildings: their look and places are illustrative. `viewer/src/explore/indoor/signs/murals.ts` places them, and they share the one mesh and atlas of the signs.

## Doors

You go in or out of a building only by walking into a door. You arrive at the other side of that door, on its floor, still walking the same way. The bake writes `data/doors.json` from the navigation graphs: 206 outside doors and 129 links between buildings. An outside door stands where the plans place its entrance, which can be a guess. The floors behind the links round you stand ready, from 60 m away indoors, seven at most, also those that open ways lead to one after another, for you can look through several buildings at once. The floors of a stair near you come on top, two at most. Outdoors it is up to two floors, behind the doors within 30 m, so there is no wait at the door. Some doors have no outside spot, for example on another site. **Enter** opens a building without a usable door at its entrance floor.

### From building to building

A link is no door: you walk from one floor onto the next, as in the real corridors. Both floors are drawn at once, and halfway between them the one you walk on changes, which changes nothing you see. The next building's name hangs over the way. Until its floor is loaded, the way stands open and fades to a soft light. An outer wall with the next building right behind it has no windows. A plan often shows the start of the next building's bridge, cut off where the sheet ends: that end is not drawn as a wall, and each stretch is drawn once, by the building walked there. A wall that either plan draws across the way within 2.5 m of the line, with corridor behind it and no door in it, is left out too: it is the second line of a thick wall (`clear` in `data/doors.json`). A scanned building has no outline, so a box closes it. What of that box and of its traced walls stands in a building linked to it is left out (`viewer/bake/scanWalls.ts`), and whoever walks into such an end of the box goes on in that building. A corridor, or the part of one, that lies past its own floor's outline gets a slab and outer walls like the rest, and the outline across it is no wall (`campus/plan/pastOutline.ts`, `indoor/walking/strays.ts`). An outside door drawn inside such a way lets you in, but from inside you walk on through the way. Nor do you go out by a door beside the way while your step leads into it: turn to the door to take it (`leaves` in `links/passage.ts`).

`viewer/src/explore/links/classify.ts` reads what stands at each link off the two plans:

| Class | What it means | Main campus | All |
| --- | --- | --- | --- |
| open | corridor or open floor on both sides, joined at full width around any pillars | 114 | 125 |
| doors | the plan draws doors across the way: a door frame you walk through | 3 (MFH to PF, floor 01; ENE to ENG, floors 02 and 03) | 3 |
| shut | joined on the map but not indoors: a pair of shut doors that place you at the far side | 0 | 0 |
| none | no way found between the plans: the same shut doors | 0 | 1 (HMRB to HSC, floor 01) |

Of the 116 open ways on the main campus, 72 are level, 38 have a ramp, five lie on a floor that slopes as surveyed (below) and one has stairs (AD down to SS B1). Explore does not open the other sites. A stair or elevator that two buildings share (DC and KNA, CHC and CHD, ENC and ENG) is no such way: directions use it, but in Explore it leads to the floors of one building only. `node bake/links.ts` in `viewer/` lists every link with its class, width, gap and step, and walks each one both ways. Add `--write` after a change to `classify.ts` or `data/links_manual.json`: it rewrites `data/doors.json` and `data/party_walls.json` (the outer walls without windows), as the bake does. Links that the plans alone get wrong are in `data/links_manual.json`, each with its reason.

- **Plan**: which floors a link joins, where the way is, how wide it is, its pillars, how far apart the two floors end and how much higher one lies.
- **Surveyed**: five corridors slope over their length instead of having a ramp: ICT 01 to ENA (33.8 m long, 2.7 m high) and to ES (38.3 m, 1.9 m), SB 01 to the MH tunnel (corridor 108Z, 22.6 m, 1.1 m) and to SA (corridor 105Z, 11 m, 1.1 m). OpenStreetMap has where each starts and ends (indoor footways with `incline`): that is the surveyed part. The heights are those of the two buildings, which are estimates of medium confidence (`data/floor_levels.json`). OpenStreetMap's direction of the slope is not used: for ENA and for the tunnel it contradicts those heights. Between the two ends the fall is taken as even. The fifth, hall 124Y from PF 01 to MFH (19 m, 1.8 m), is known from the LiDAR ground along its north wall instead, which is at MFH's height at the west end and at PF's just past the east end. That it climbs evenly is a guess: the ground outside climbs in the last 8 m only. Its number says stairs and the plan draws none, so it is not listed as a ramp in `data/ramps.json`, and directions do not call it step-free. Each is a `grade` in `data/links_manual.json`; `links/bend.ts` moves what is drawn of the floor onto it. The map's own floor plans stay flat. In ICT the rooms beside the two corridors, lecture theatres included, tilt with them (`ring`). That is a guess: no source gives those floors, and level ones would leave a drop at each door. The flights from the ENA slope down to the theatres are drawn on that tilted floor, so they lead to no lower one. Not shown: a second, shorter slope in ICT by 111Z, whose height no source gives.
- **Underground**: the walls of the MH to SB tunnel have no windows (`buried` in the same file): OpenStreetMap maps it as a tunnel, and the LiDAR ground lies 2 to 3.2 m over its floor.
- **Guessed**: the floor and side walls of a gap between the plans (up to 3.4 m, half drawn with each floor), and the name board. The plans give the step between two floors, but not how it is climbed: the place, length and shape of every other ramp are a guess, held to the length of the corridor. Three come out steeper than a real ramp: ENA to ICT on floor 02 (2.7 m over 5.7 m), RC to RT (0.9 m over 1.9 m) and MFH to MT (1 m over 2.5 m). Stairs may stand there in reality.
- **One room on two plans**: MFH 149Z is PF 1240Z. It stands at the height of MFH, for the LiDAR ground at its outside door is at that height. PF's floor 01 is 1.8 m higher, so the climb is on PF's stair 1240Y behind it. The length of the steps there is a guess.
- **Places left to the other building**: where both plans draw a place at two heights, one floor leaves it to the other. Inside walls stop nobody, so that place is closed all round but for the way (`rails` in `links/passage.ts`). Two tests in `links/passage.test.ts` look at every link of the main campus: nobody walks onto such a place at the wrong height, and a room with a door to outside is on the floor as high as the ground there.
- **Source**: the university's [Indoor Building Routes map](https://ucalgary.ca/sites/default/files/teams/223/Indoor%20Routes%20Map%20-%20s%20-%2020251104.pdf) (2025-11-04) for uneven connections and the stairs from AD to SS. OpenStreetMap for the way from SB to MH being a tunnel (MH 103Z).

The outside models do not follow the plans to the metre, so `indoor/carve.ts` leaves out the part of any model that stands in a floor you walk or see into.

## Tall spaces

Atriums, lecture theatres and gyms rise past a storey. Where the plans show one, the floor has no 3.2 m ceiling there and you see up to its top. From a floor beside it you see the floors above and below through the void, and the void edge is a glass rail or a wall instead of facade glass. The Engineering floors show only the strip along the east stairs: the hall is hand-built.

What comes from where (`scripts/build_tall_spaces.py`, `data/interiors/tall/<building>.json`):

- **Plan**: the outline of a space is where a floor outline has a hole or stops short. The floors drawn beside it are the real plan floors (slabs, walls, ceilings) at their own heights.
- **Model**: where no slab above it closes a space, the exterior model's roof says how high it runs. A hole in the floors above that lies over one room is one space with one height, the mean of the roof over it, and passes every floor that roof clears by 1.5 m. A roof says little about the plan under it. So a space must also be 40 m2 and 4 m wide, mostly inside a few plan spaces, and not a block of small rooms. This drops shafts, corridors and one-floor drawings of two-storey blocks (CSB, DC, KNB). It may still keep some single-floor drawings of a tall block.
- **Drawings**: the height of the lecture theatres EEEL 161 and ENA 201 is read off the architects' sections (`data/tall_manual.json`, with the source of each), as their roofs round to the wrong number of storeys.
- **Guessed**: `top` is the nominal 4 m storeys, so under a 7 m roof the cap sits about 1 m too high. An edge is a rail where a corridor or stair, or an outline flush with the slab edge (3 cm), lies beside it, or the plan draws one room on across it (the track over the gym), else a wall. Where the hall goes on past an edge nothing is drawn. The plan has no mark for an open edge: room outlines lie 9 to 20 cm inside the slab outline on both walls and galleries, so an open gallery can come out as a wall. The halls below correct this by hand. The rail height, the slab thickness (0.8 m), all colours, and walls up to `top` where no floor adjoins. Above a rail the void edge is a wall from the gallery's ceiling (3.2 m) up, so the sky does not show over the gallery. Spaces on one floor are cut apart where they overlap, so a ceiling hole has no overlapping rings.
- **By hand** (`voids` in `data/plan_manual.json`, read by `scripts/drawn_voids.py`): openings that no floor outline has. Mathison Hall and Hunter Student Commons are scans, and floor 01 of Engineering runs on over the strip along its east stairs. Each has its outline, which of its edges have a rail, and why. The app cuts these floors itself, and nobody walks out over the opening. They run up to one storey over the top floor, which is a guess.

Left out: the lights and furniture on the other floors, doors and signs there, and anything above `top`.

## Detailed halls

Four halls are drawn by hand on their real floor plans: the library, the Mac Hall food court, the Taylor Institute atrium and the Engineering hall. The shortcuts in **Teleport** stand you in them, and so do `?explore=TFDL`, `MSC`, `TI` and `ENG`. They are part of the normal floors: walk in from the corridors, change floors and leave as anywhere else.

The walls, stairs, columns, shops and entrances come from the plan, a drawing or a clear photo. Furniture, colours and small details may be close guesses. Where no source shows something that matters for finding your way, it is left out and listed here. You walk up and down the stairs as they are drawn here; stepped seating is scenery. The code is in `explore/dressing/`, one file group per building. The references were viewed on December 11–12, 2026. They are not part of the app.

### Taylor Family Digital Library

![Study tables, honeycomb dividers and the glass wall of the library](explore/library.jpg)

Floor 01 (TFDL 150, 151 and 151C) and the gallery above it (TFDL 260).

- **Plan** (our floor data and the library's own [floor maps](https://library.ucalgary.ca/occupancy/tfdl)): the glass outline, the gallery edge, the columns, the main entrance, the café and which kind of table stands where.
- **Photos**: the glass wall, the round tables with orange chairs, the honeycomb dividers, the green armchairs, the café counter and the carpet.
- **Guessed**: the exact spot of each table (to about a metre), the glass bar spacing, the heights and all colours.
- **Left out**: the grand stair 151Y stays walled in. Only the library's map hints that it is open.

Credits: architects Kasian ([project page](https://kasian.com/project/taylor-family-digital-library/)), [Construction Canada](https://www.constructioncanada.net/hitting-the-books-at-the-taylor-family-digital-library/), [UCalgary](https://teaching-learning.ucalgary.ca/strategic-initiatives/student-surveys), and on Flickr [learningspaceTK](https://www.flickr.com/photos/61463811@N05/7401834298) (CC BY-SA 2.0) and [sarah0s](https://www.flickr.com/photos/31624976@N00/15395882935) (CC BY-NC-ND 2.0).

### MacEwan Student Centre

![The Mac Hall food court, with its fixed tables and the high glass](explore/hall.jpg)

The west seating hall of the food court on floor 02 (MSC 249), seen from floor 03 as well. That the photos show this room is about 75% sure, and the stair 249Y about 85%.

- **Plan**: the room, the shop fronts, the stair 249Y, the columns, the high part of the hall and its edges on floor 03.
- **Photos**: the half-round stair, the terracotta columns, the fixed tables with black stools, the cream tiles, the light panels, the high glass and the indoor tree.
- **Guessed**: the number and rows of the tables, the bins, the place of the tree and the round opening above it, part of the glass on floor 03 and all colours.

Credits: [UCalgary](https://esl.ucalgary.ca/japanese/university-calgary-jp), [Calgary Herald](https://ca.news.yahoo.com/now-time-u-c-students-215154217.html), [CANA](https://cana.ca/project-details/University-of-Calgary-MacEwan-Student-Centre) and [Starcraft Construction](https://starcraftconstruction.com/gallery-retail-machall-food-court.htm).

### Taylor Institute for Teaching and Learning

![The Taylor Institute atrium: hanging pods, the west stair and the stepped seating](explore/taylor.jpg)

The atrium and west lobby on floor 01 (TI 132Z and 138Z), and the bridges, pods and stepped seating on floor 02. The west stair 138Y leads to the deck at the foot of the seats, 1.1 m under floor 02, and the steps are walked on from there.

- **Plan**: the atrium opening, the four pods, the two bridges, the stairs 132Y and 138Y and the outline of the stepped seating (TI 238).
- **Entrances** (OpenStreetMap): the west and east main doors. The drawing and a photo show the west one too, about 1 m farther south.
- **Drawings** (the architects' level 1 plan and section): the free columns (to about 0.5 m), and where stair 138Y ends.
- **Photos**: the wood slats, the glass rails, the hanger rods, the high windows, the open stairs, the aisle steps beside the seats, and the stepped seating with its glass end wall.
- **Guessed**: ten steps of 0.3 m, the chairs and benches, the floor pattern and all colours.

Credits: architects Diamond Schmitt and Gibbs Gage. Photographs by Ed White, Tom Arban and the Taylor Institute, via the [Diamond Schmitt project page](https://dsai.ca/projects/taylor-institute-for-teaching-and-learning), [Architect Magazine](https://www.architectmagazine.com/?p=269638) and the [Taylor Institute](https://taylorinstitute.ucalgary.ca/about/the-building).

### Engineering hall

![The Engineering hall from its west end, looking east](explore/atrium.jpg)

ENG floors 01 to 04 are drawn through the hall (ENG 122, 135 and 135Y) on the real floor plans. On floor 01, the **Engineering** shortcut and `?explore=ENG` stand you at the west end of ENG 122 looking east. You can walk between corridors 115Z and 121Z and the court, and down stair 135Y to floor B1. The head of the seating steps stops you. Floor 01 has the court, steps and stair. Floors 02 to 04 have the galleries, with a glass rail where the plan had window glazing along the void. Floor B1 is seen from the same hall: the stair, the steps and the open court over them stay as they are when you come down, and its walls end under the steps.

What comes from where:

- **Plan** (our floor data): the walls and the outline of the void, the heights of the floors, stair 120Y and the positions of the columns.
- **Drawings** (the architects' floor plan and sections): the open court without walls, the seating steps going down to the basement at the east, stair 135Y beside them with three flights and two landings, the stone north wall with its piers, the slanted east face, the roof ring and the skylight heights (high side south).
- **Photos**: the checkerboard of orange ring booths and red crosses, the terrazzo court and the polished concrete, the white steps with floor chairs, the yellow south galleries with orange chairs on floor 02, the glass rails, the brick stair at the west end and the name band on the east face.
- **Guessed**: seat spacing and rows, how many steps and cushions, the depth of the north galleries and east decks, the window layout of the back walls, the depth and back wall of the open corner at the north-west as they look until block C is drawn, and all colours but the white of the north galleries.

Left out: people, posters, bins, furniture on the east face and the skyline. The heights follow the floors in `data/layout.json`, where a storey is 4 m. The real storeys are 4.4 to 4.6 m, so the hall is a little lower than the real one.

Credits: architects Diamond Schmitt and Gibbs Gage. Photographs by Ed White and Tom Arban, via [ArchDaily](https://www.archdaily.com/874908/), the [Diamond Schmitt project page](https://dsai.ca/projects/canadian-natural-resources-limited-engineering-complex/) and the [Schulich photo collection](https://schulich.ucalgary.ca/about/office-dean/schulich-zoom-backgrounds). They were used as reference only and are not part of the app.

## Development

The room lighting files in `data/interiors/lighting/` are illustrative layouts inferred from plan polygons. Each key is a space ID. Its first value is the yaw in radians, followed by one [x, z, length] triple per fixture in metres. Regenerate with `node bake/ceiling.ts` in `viewer/` after updating plans or placement. Each floor loads separately, with ambient light available if the file is missing.

Run the usual viewer bake to generate `data/bin/footing.bin`. This compressed grid records the topmost map surface over the terrain at half-metre intervals. It loads on entry. Older caches fall back to an approximate foot height. Building collisions use projected exteriors with a layout-box fallback. The ground one can walk on under a building, such as an arcade, a passage or a porch, comes from `data/bin/under.bin`, which `node bake/under.ts` works out from the exterior models (`viewer/src/explore/under.ts`). Only the first 4 m behind an outside door stay shut, where the floor plan has a room: that is indoors. The same script writes `data/bin/low.bin`: the parts of the models with nothing over them that stand at most 1.05 m above the ground, as high as a jump gets one, with their height, so that they are walked and jumped onto instead of stopping you as walls do. Run it again after a change to a model. Vehicles, smaller props, trees, water and public art do not block movement.

`viewer/src/explore/stairs/` makes stairs walkable, without a scene. `wells.ts` turns each stair of `data/props.json` into its slopes, its walking line and the holes it needs, and reads from the navigation graph which floor it leads to. `storey.ts` puts together what one floor has: the height under the walker and the moment the next floor takes over, 55% of the way along. The floors a stair within 16 m leads to load ahead, and are drawn over and under yours. A storey lower than 3.4 m is climbed as 4 m. Anything else to stand on, such as a sloped passage between buildings or the steps of the Taylor Institute's seating, plugs in as a `Ground` (`ground.ts`): the height at x, z for someone at height y, or null where there is none. `node --test src/explore/stairs/stairs.test.ts` walks every stair of the main campus up and down, turning the view to where the stair leads as a player does, and names each one that does not arrive.

A route's **Walk** view draws the same rooms (`viewer/src/route/walkthrough/inside.ts`, through `explore/loading/interiors.ts`): the walker's floor, and the next building's beside it where a link joins them. It changes floor halfway up a stair and once in an elevator. Where the route passes a door the plan does not draw, the wall has a plain gap without a frame. Outdoors the buildings keep their outside models.

Doors, stairs, elevators and columns are drawn at every graphics level. Furniture and place signs need Low or higher, with **Indoor furniture** on.

The active floor loads on demand. Explore keeps its lighting, wall geometry and floor map only for the visit. Windows show the real outdoors, moving scenery and weather included, cut out of the floors walked (`viewer/src/explore/indoor/carve.ts`); a basement draws none of it. Public study-space and library data supply fallback furniture hints when a local Astra record is unavailable. The bake skips tentative library matches and retains authored furniture.

For browser checks, follow [agent testing](agent-testing.md). Open `?explore&quality=low`, walk under the arch. Try `?explore&place=MS%20211&quality=low`, change floors, open the map and jump to a corridor. From `?explore&place=MS%20511Y&quality=low`, hold W up two storeys and come back down. Press Esc once to free the mouse and again to leave. Take each shortcut in **Teleport**, change floors there and go outside. Check `?b=TFDL&floor=2&phone=1&quality=verylow` at 390 by 844 and return from **Go inside** to the selected floor. Run `npm run verify` in `viewer/` for automated checks.
