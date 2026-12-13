# Explore 3D

Drag the **Explore 3D** button onto the main campus map. Drop on a path or lawn to stand there, or on a building or its label to go inside. A drop on TFDL, MSC or TI opens a photo-based scene. Pick **Floor plan** to switch to its mapped rooms. A drop on ENG opens its entrance floor, where the Engineering hall is drawn from the plans.

Click **Explore 3D** for the Olympic Arch approach, or zoom close first to start near the centre of the map. To reach a particular room, search for it and choose **Explore here**. **Map** returns to the view and selection you left.

![Daytime campus map with search and quick actions](explore/map.jpg)

## Get around

Drag to look around. Click or tap the ground to move, use the forward arrow to take a step or pick a building to enter. **Teleport** searches buildings, rooms and places across the main campus. Try **MS 211** or **MacEwan Student Centre**.

The ghost button starts on. Walk through inside walls, doors and furniture with the keyboard or joystick. A building's outer walls always stop you, so the doors are the only ways in and out. Turn the ghost off to return to the last landing with solid walls. The four-corner button hides controls on the map or in Explore. Tap it again to bring them back.

![Walking toward the Olympic Arch in Explore 3D](explore/campus.jpg)

| Action | Desktop | Phone |
| --- | --- | --- |
| Move continuously | W A S D or ↑ ↓ | Drag the left stick |
| Turn | Drag the scene or press ← → | Drag the scene with a second finger |
| Sprint | Hold Shift | Push the stick to the edge |
| Jump | Space | — |
| Zoom | Scroll wheel | — |
| Return to the last landing | R or the reset button | Reset button |
| Leave Explore | Esc or Map | Map |

Explore starts with the map's time of day and season, which follow Calgary's clock and calendar unless you picked others in Settings. The sun button previews a different time and season in Explore. Opening hours and route estimates remain independent of this preview.

## Building floors

Use **Floor** to change levels. Open the small map to see the whole floor with north at the top. Tap a room or corridor to jump there. Switch to **Campus** to pick a different building or path. **Outside** takes you out of the nearest door, and **Enter** takes you in through the nearest one.

![MacEwan Student Centre corridor with room signs](explore/hallway.jpg)

![Tap a room or hallway on the expanded floor plan](explore/floor.jpg)

The walls and room labels follow the campus plans. The viewer estimates some doorway gaps and adjusts landing points to nearby walkable space. If a doorway is hard to cross, use the floor map or **Teleport**. Some floors have limited detail. Finishes, signs and furnishings are illustrative. Study-space and library listings inform furniture layouts in rooms with a known use and capacity. Other rooms can be empty. Use the campus map for accessibility information and directions.

## Doors

You go in, out or on to a connected building only by walking into a door. You arrive at the other side of that door, on its floor, still walking the same way. The bake writes `data/doors.json` from the navigation graphs: 231 outside doors and 103 links between buildings. An outside door stands where the plans place its entrance, which can be a guess. Within 15 m of a door, the building behind it loads, so there is no wait at the door. Some doors have no outside spot, for example on another site. **Enter** opens a building without a usable door at its entrance floor.

A link is a framed opening with the next building's name over it. Once the floor behind is loaded, it is drawn beside yours, so you see into the next building and walk straight in. Five outside doors stand right before such a link (CHC to CHD): they let you in, but from inside they lead on through the link, not outdoors. 74 of the main campus's 91 links work this way (Explore does not open other sites, which have the other 12). The other 17 have a pair of shut doors that place you at the far side, because the two plans do not meet there: their openings are more than 4 m apart (KNB to MSC) or the floors differ by more than 0.65 m (ENA to ICT).

- **Plan**: which floors a link joins, and the outer wall it goes through.
- **Guessed**: the exact spot in that wall, the width of the opening (1 to 1.9 m, no wider than the corridor), the frame, sign and doors, and the short passage that closes the gap between the two plans. Plans overlap or stop short by up to a metre or so.

The outside models do not follow the plans to the metre, so `indoor/carve.ts` leaves out the part of any model that stands in a floor you walk or see into.

## Tall spaces

Atriums, lecture theatres and gyms rise past a storey. Where the plans show one, the floor has no 3.2 m ceiling there and you see up to its top. From a floor beside it you see the floors above and below through the void, and the void edge is a glass rail or a wall instead of facade glass. The Engineering floors are skipped: the hall is hand-built.

What comes from where (`scripts/build_tall_spaces.py`, `data/interiors/tall/<building>.json`):

- **Plan**: the outline of a space is where a floor outline has a hole or stops short. The floors drawn beside it are the real plan floors (slabs, walls, ceilings) at their own heights.
- **Model**: where no slab above it closes a space, the exterior model's roof says how high it runs. A roof says little about the plan under it. So a space must also be 40 m2 and 4 m wide, mostly inside a few plan spaces, and not a block of small rooms. This drops shafts, corridors and one-floor drawings of two-storey blocks (CSB, DC, KNB). It may still keep some single-floor drawings of a tall block.
- **Guessed**: `top` is the nominal 4 m storeys, so under a 7 m roof the cap sits about 1 m too high. An edge is a rail where a corridor or stair, or an outline flush with the slab edge (3 cm), lies beside it, else a wall. The plan has no mark for an open edge: room outlines lie 9 to 20 cm inside the slab outline on both walls and galleries, so TFDL 260 over 151 comes out as a wall although it is open. The rail height, the slab thickness (0.8 m), all colours, and walls up to `top` where no floor adjoins. Above a rail the void edge is a wall from the gallery's ceiling (3.2 m) up, so the sky does not show over the gallery. Spaces on one floor are cut apart where they overlap, so a ceiling hole has no overlapping rings.

Left out: the lights and furniture on the other floors, doors and signs there, and anything above `top`.

## Photo-based spaces

Use the shortcuts in **Teleport** or choose **Photo scene** on the corresponding building floor. The Engineering shortcut is not a scene: it stands you in ENG 122 on floor 01, looking east along the hall (see below).

These are interpretations of public photographs viewed on December 11–12, 2026. The geometry, finishes, lighting and furnishings are drawn in code. Dimensions, sight lines, signs, furniture placement and views through the windows are illustrative. Walk the main level in each scene. The galleries and stairs are scenery. For room numbers, accessibility and directions, return to the campus map and its floor plans.

### Taylor Institute for Teaching and Learning

![Oak study pods above the Taylor Institute stair and teaching bays](explore/taylor.jpg)

The university's [atrium photograph](https://taylorinstitute.ucalgary.ca/about) shows the slatted pods, glass screens and stair. The [reverse view](https://taylorinstitute.ucalgary.ca/technology-guidelines) shows the seating tiers, pendant lights, stools and teaching bays.

### Taylor Family Digital Library

![Study tables, window seating and honeycomb shelves](explore/library.jpg)

[UCalgary campus photography](https://esl.ucalgary.ca/ucalgary) shows the orange study tables and shelving. The [student surveys page](https://teaching-learning.ucalgary.ca/strategic-initiatives/student-surveys) shows seating along the glazed wall.

### MacEwan Student Centre

![Mac Hall food court with suspended lights and planting](explore/hall.jpg)

[UCalgary](https://esl.ucalgary.ca/japanese/university-calgary-jp), [Calgary Herald photography](https://ca.news.yahoo.com/now-time-u-c-students-215154217.html) and [Starcraft Construction](https://starcraftconstruction.com/gallery-retail-machall-food-court.htm) show the stairs, planting, seating, balconies and service counters.

## Engineering hall

![The Engineering hall from its west end, looking east](explore/atrium.jpg)

ENG floors 01 to 04 are drawn through the hall (ENG 122, 135 and 135Y) on the real floor plans, not as a photo scene. On floor 01, the **Engineering** shortcut and `?explore=ENG` stand you at the west end of ENG 122 looking east. You can walk between corridors 115Z and 121Z and the court and between the seats. You cannot walk through seats or columns, or past the head of the seating steps and stair 135Y: floors are flat in Explore, so the edge stops you. Floor 01 has the court, steps and stair. Floors 02 to 04 have the galleries, with a glass rail where the plan had window glazing along the void. Basement floor B1 is not changed: its rooms lie under the steps and are still drawn as plans.

What comes from where:

- **Plan** (our floor data): the walls and the outline of the void, the heights of the floors, stair 120Y and the positions of the columns.
- **Drawings** (the architects' floor plan and sections): the open court without walls, the seating steps going down to the basement at the east, stair 135Y beside them with three flights and two landings, the stone north wall with its piers, the slanted east face, the roof ring and the skylight heights (high side south).
- **Photos**: the checkerboard of orange ring booths and red crosses, the terrazzo court and the polished concrete, the white steps with floor chairs, the yellow south galleries with orange chairs on floor 02, the glass rails, the brick stair at the west end and the name band on the east face.
- **Guessed**: seat spacing and rows, how many steps and cushions, the depth of the north galleries and east decks, the window layout of the back walls, the stair at the west end above floor 02, the dark openings in the stone wall, the depth and back wall of the open corner at the north-west, and all colours.

Left out: people, posters, bins, furniture on the east face and the skyline. The heights follow the floors in `data/layout.json`, where a storey is 4 m. The real storeys are 4.4 to 4.6 m, so the hall is a little lower than the real one.

Credits: architects Diamond Schmitt and Gibbs Gage. Photographs by Ed White and Tom Arban, via [ArchDaily](https://www.archdaily.com/874908/), the [Diamond Schmitt project page](https://dsai.ca/projects/canadian-natural-resources-limited-engineering-complex/) and the [Schulich photo collection](https://schulich.ucalgary.ca/about/office-dean/schulich-zoom-backgrounds). They were used as reference only and are not part of the app.

## Development

The room lighting files in `data/interiors/lighting/` are illustrative layouts inferred from plan polygons. Each key is a space ID. Its first value is the yaw in radians, followed by one [x, z, length] triple per fixture in metres. Regenerate with `node bake/ceiling.ts` in `viewer/` after updating plans or placement. Each floor loads separately, with ambient light available if the file is missing.

Run the usual viewer bake to generate `data/bin/footing.bin`. This compressed grid records the topmost map surface over the terrain at half-metre intervals. It loads on entry. Older caches fall back to an approximate foot height. Building collisions use projected exteriors with a layout-box fallback. Vehicles, smaller props, trees, water and public art do not block movement.

The active floor loads on demand. Explore keeps its lighting, wall geometry and floor map only for the visit. Indoor rendering skips outdoor animation and uses a simplified view through windows. Public study-space and library data supply fallback furniture hints when a local Astra record is unavailable. The bake skips tentative library matches and retains authored furniture.

For browser checks, follow [agent testing](agent-testing.md). Open `?explore&quality=low`, walk under the arch. Try `?explore&place=MS%20211&quality=low`, change floors, open the map and jump to a corridor. Visit a photo-based space, switch to its floor plan and go outside. Check `?b=TFDL&floor=2&phone=1&quality=verylow` at 390 by 844 and return from **Visit inside** to the selected floor. Run `npm run verify` in `viewer/` for automated checks.
