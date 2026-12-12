# Explore 3D

Choose **Explore 3D** on the main campus map. From the overview, you start on the path facing the Olympic Arch. To start elsewhere, zoom in or select a building or place before entering. The outdoor starting point is an estimate from nearby paths and available space.

![Walking toward the Olympic Arch in Explore 3D](explore/campus.jpg)

| Action | Desktop | Phone |
| --- | --- | --- |
| Move | W A S D or ↑ ↓ | Drag the left stick |
| Turn | Drag the scene or press ← → | Drag the scene with a second finger |
| Sprint | Hold Shift | Push the stick to the edge |
| Jump | Space | Jump |
| Switch between first and third person | V or the view button | View button |
| Adjust follow distance | Scroll wheel | — |
| Return to the start of this scene | R or the reset button | Reset button |
| Leave Explore | Esc or Map | Map |

The minimap points north. The orange arrow marks the player and the orange dot marks the next sculpture. Get within six metres to collect a find. Any order counts. Distances are straight-line, so check the map for a path around buildings. Leaving Explore ends the hunt.

With scenery enabled, the sun button changes time and season for this session. Explore starts at noon if time is automatic, unless the link pins a time. Leaving restores the map's clock.

## Inside

Use **Interiors** or **Visit inside** on a supported building card. **Places** switches rooms, and **Outside** takes you back to the same spot on campus. Each scene opens at eye level. Switch to third person in open spaces.

These are interpretations of public photographs viewed on December 11, 2026. The geometry, finishes, lighting and furnishings are drawn in code. Dimensions, sight lines, signs, furniture placement and views through the windows are illustrative. Walk the main level in each scene. The galleries and stairs are scenery. For room numbers, accessibility and directions, return to the campus map and its floor plans.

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

Run the usual viewer bake to generate `data/bin/footing.bin`. This compressed grid records the topmost map surface over the terrain at half-metre intervals. It loads on entry. Older caches fall back to an approximate foot height. Building collisions use projected exteriors with a layout-box fallback. Vehicles, smaller props, trees, water and public art do not block movement.

For browser checks, follow [agent testing](agent-testing.md). Open `?explore&quality=low`, walk under the arch and check the first find. Switch rooms and views, go outside, then press Escape. Check `?b=TFDL&floor=2&phone=1&quality=verylow` at 390 by 844 and return from **Visit inside** to the selected floor. Run `npm run verify` in `viewer/` to test camera transitions, collision, movement, surface heights, art collection and minimap placement.
