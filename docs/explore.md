# Explore 3D

Drag the orange person from **Explore 3D** onto the main campus map. Drop on a path or lawn to stand there, or on a building or its label to go inside. A drop on TFDL, ENG, MSC or TI opens a photo-based scene. Pick **Floor plan** to switch to its mapped rooms.

Click **Explore 3D** for the Olympic Arch approach, or zoom close first to start near the centre of the map. To reach a particular room, search for it and choose **Explore here**. **Map** returns to the view and selection you left.

![Daytime campus map with search and quick actions](explore/map.jpg)

## Get around

Drag to look around. Click or tap the ground to move, use the forward arrow to take a step or pick a building to enter. **Teleport** searches buildings, rooms and places across the main campus. Try **MS 211** or **MacEwan Student Centre**.

The ghost button starts on. Walk through walls, doors and furniture with the keyboard or joystick. Crossing a mapped building outline loads its entrance floor. Turn the ghost off to return to the last landing with solid walls. The four-corner button hides controls on the map or in Explore. Tap it again to bring them back.

![Walking toward the Olympic Arch in Explore 3D](explore/campus.jpg)

| Action | Desktop | Phone |
| --- | --- | --- |
| Move continuously | W A S D or ↑ ↓ | Drag the left stick |
| Turn | Drag the scene or press ← → | Drag the scene with a second finger |
| Sprint | Hold Shift | Push the stick to the edge |
| Jump | Space | Jump in third person |
| Switch between first and third person | V or the view button | View button |
| Zoom or adjust follow distance | Scroll wheel | — |
| Return to the last landing | R or the reset button | Reset button |
| Leave Explore | Esc or Map | Map |

Switch to third person outside for a seven-sculpture hunt. The orange dot marks the next sculpture. Get within six metres to collect a find. Any order counts. Distances are straight-line, so check the map for a path around buildings. Leaving Explore ends the hunt.

The map starts at summer noon unless you saved a preference or opened a dated or timed link. Choose **Auto** under Season for live conditions. Satellite ground is available in advanced graphics settings. The sun button previews a different time and season in Explore. Opening hours and route estimates remain independent of this preview.

## Building floors

Use **Floor** to change levels. Open the small map to see the whole floor with north at the top. Tap a room or corridor to jump there. Switch to **Campus** to pick a different building or path. **Outside** finds a nearby outdoor starting point.

![MacEwan Student Centre corridor with room signs](explore/hallway.jpg)

![Tap a room or hallway on the expanded floor plan](explore/floor.jpg)

The walls and room labels follow the campus plans. The viewer estimates some doorway gaps and adjusts landing points to nearby walkable space. If a doorway is hard to cross, use the floor map or **Teleport**. Some floors have limited detail. Finishes, signs and furnishings are illustrative. Study-space and library listings inform furniture layouts in rooms with a known use and capacity. Other rooms can be empty. Use the campus map for accessibility information and directions.

## Photo-based spaces

Use the four shortcuts in **Teleport** or choose **Photo scene** on the corresponding building floor.

These are interpretations of public photographs viewed on December 11–12, 2026. The geometry, finishes, lighting and furnishings are drawn in code. Dimensions, sight lines, signs, furniture placement and views through the windows are illustrative. Walk the main level in each scene. The galleries and stairs are scenery. For room numbers, accessibility and directions, return to the campus map and its floor plans.

### Taylor Institute for Teaching and Learning

![Oak study pods above the Taylor Institute stair and teaching bays](explore/taylor.jpg)

The university's [atrium photograph](https://taylorinstitute.ucalgary.ca/about) shows the slatted pods, glass screens and stair. The [reverse view](https://taylorinstitute.ucalgary.ca/technology-guidelines) shows the seating tiers, pendant lights, stools and teaching bays.

### Taylor Family Digital Library

![Study tables, window seating and honeycomb shelves](explore/library.jpg)

[UCalgary campus photography](https://esl.ucalgary.ca/ucalgary) shows the orange study tables and shelving. The [student surveys page](https://teaching-learning.ucalgary.ca/strategic-initiatives/student-surveys) shows seating along the glazed wall.

### Schulich School of Engineering

![The engineering atrium under its skylight](explore/atrium.jpg)

The [Schulich photo collection](https://schulich.ucalgary.ca/about/office-dean/schulich-zoom-backgrounds) and [RJC project gallery](https://www.rjc.ca/project-details/cnrl-engineering-complex.html) informed the coloured seating court, galleries, skylight and stair backdrop.

### MacEwan Student Centre

![Mac Hall food court with suspended lights and planting](explore/hall.jpg)

[UCalgary](https://esl.ucalgary.ca/japanese/university-calgary-jp), [Calgary Herald photography](https://ca.news.yahoo.com/now-time-u-c-students-215154217.html) and [Starcraft Construction](https://starcraftconstruction.com/gallery-retail-machall-food-court.htm) show the stairs, planting, seating, balconies and service counters.

## Development

The room lighting files in `data/interiors/lighting/` are illustrative layouts inferred from plan polygons. Each key is a space ID. Its first value is the yaw in radians, followed by one [x, z, length] triple per fixture in metres. Regenerate with `node bake/ceiling.ts` in `viewer/` after updating plans or placement. Each floor loads separately, with ambient light available if the file is missing.

Run the usual viewer bake to generate `data/bin/footing.bin`. This compressed grid records the topmost map surface over the terrain at half-metre intervals. It loads on entry. Older caches fall back to an approximate foot height. Building collisions use projected exteriors with a layout-box fallback. Vehicles, smaller props, trees, water and public art do not block movement.

The active floor loads on demand. Explore keeps its lighting, wall geometry and floor map only for the visit. Indoor rendering skips outdoor animation and uses a simplified view through windows. Public study-space and library data supply fallback furniture hints when a local Astra record is unavailable. The bake skips tentative library matches and retains authored furniture.

For browser checks, follow [agent testing](agent-testing.md). Open `?explore&quality=low`, walk under the arch, switch to third person and check the first find. Try `?explore&place=MS%20211&quality=low`, change floors, open the map and jump to a corridor. Visit a photo-based space, switch to its floor plan and go outside. Check `?b=TFDL&floor=2&phone=1&quality=verylow` at 390 by 844 and return from **Visit inside** to the selected floor. Run `npm run verify` in `viewer/` for automated checks.
