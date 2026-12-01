# Campusfinder

A 3D wayfinding map of the University of Calgary main campus: buildings, their floors and rooms, and walking routes between any two places.

## Places

**Building**:
A campus building with floorplans, identified by its campus code (e.g. `ST`, `MS`).
_Avoid_: Block, site

**Floor**:
One level of a building, identified as `<building>/<level>` (e.g. `ST/F01`).
_Avoid_: Storey (except when counting levels), level (for the whole thing)

**Ground floor**:
The floor of a building that meets the street: `G1` when the building has one, otherwise `01`.

**Floor elevation**:
How far a floor sits above its building's ground floor, in metres. Stated once per floor, never derived from floor order.
_Avoid_: Level index, storey × 4

**Room**:
A named space on a floor that a person can search for and route to.
_Avoid_: Space (for the searchable thing)

**Map place**:
A destination outside any building: a bus stop, station, car park, artwork or sports field.
_Avoid_: POI, marker

## Routes

**Route**:
A walkable path between two places, through corridors, stairs, elevators, bridges, tunnels and outdoor walkways.
_Avoid_: Path (for the user-facing thing), directions

**Route profile**:
The preference that prices a route: best, step-free or indoors. One campus graph serves every profile.
_Avoid_: Mode, routing option

**Step-free**:
A route profile that uses no stairs and no outdoor steps.
_Avoid_: Wheelchair route

**Building link**:
A walkable connection between two buildings at one floor elevation, such as a bridge or tunnel.
_Avoid_: Connector, skywalk

**Exit**:
Where a building's ground-floor corridors meet the outdoor walkways.
_Avoid_: Door (doors are between rooms and corridors)

## Viewing

**Camera mode**:
How the user is looking at the campus: map, flight, walk, follow or drone. Exactly one is active.
_Avoid_: View state, human mode

**Walk**:
The camera mode that plays a route at eye height.

**Follow**:
The camera mode that plays a route from behind and above the walker.

**Explode**:
How far apart a building's floors are drawn, as a multiple of their real floor elevations.
_Avoid_: Floor spacing, stack gap
