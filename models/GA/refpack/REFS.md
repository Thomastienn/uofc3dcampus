# GA reference pack

Spy Hill garage. Marks: **[seen]** view-only photo, **[plan]**, **[osm]**, **[inferred]**.
Model frame: origin = vertex-mean centroid of OSM way/307470167. z = 0 is the floor.

| Item | Value | Mark |
|---|---|---|
| Footprint | 8.9 x 8.76 m, turned -5 degrees | [osm], agrees with the aerial. The plan floor outline is smaller (6.7 x 7.3 m, IoU 0.624; its building footprint scores 0.945) |
| Roof | low gable, ridge east-west, 0.45 overhang on the eaves | [seen] |
| Heights (archkit build) | eave 3.0, ridge 4.0 above the west ground | [lidar] HRDEM 1 m 2020: top 4.0 m, roof DSM 3.2-3.7 m (mean slope 3.5), ground W 0.0 to S +0.7 |
| Heights (old modelkit build) | eave 3.4, ridge 4.9, scaled from a 3 m door height | [seen], approximate; superseded: scaling the doors to the LiDAR eave gives doors 2.7 x 2.5 m |
| West gable | two white overhead doors with one small window each, vent | [seen]; old build: doors 3.15 x 2.95 at u 0.8 and 4.65 from the north end, window row at 63-77 % of door height, vent 0.44 x 0.5 at z 3.65-4.15 |
| Door size (archkit build) | 2.7 x 2.5 m at u 1.33 and 4.73 (south to north), recessed 0.08, plain white panel, no seams | [seen sv Jul 2026] positions scaled x0.85 about the gable centre; section count not resolvable [inferred: none drawn] |
| Door windows | per door a blank tan plate at 9-23 % width and a dark window at 77-92 % width, both at 51-65 % of door height | [seen sv_W2 Jul 2026] (old build: one centred window, wrong) |
| Walls and roof | khaki-olive stucco (0.80, 0.76, 0.58, eyeballed), grey-brown shingles, pale fascia and soffit, small gable vent | [seen sv Jul 2026] |
| South wall | plain siding, no door or window on the visible part | [seen sv_SW Jul 2026] |
| North, east walls | plain | [inferred]: no photo |
| Not modelled | wooden stack at south wall, gravel/curb island, hanging light at the SW eave | [seen], site items |

## Entrances

No OSM entrance node (osm_doors.py: none; Overpass blocked, no node id). Two overhead vehicle doors
in the west gable (ak.entrance, solid white panel leaves, no canopy, steps or ramp): position and
look [seen sv Jul 2026] (UC Geospatial panoramas, June 2026). No pedestrian door seen; none [inferred]. Camera `ent_W`.

## Sources used by the archkit build

- NRCan HRDEM 1 m LiDAR (2020), via `_tools/lidar_heights.py GA`: heights [lidar]. View-only.
- Colours: tan siding (0.90, 0.85, 0.69) and grey-brown shingles [seen], applied as tints on cf_stucco and cf_roof_grey. White fascia of the old build dropped (no fascia helper on the pitched roof).
- Not geo-registered beyond OSM; plan outline IoU 0.624 (plan footprint 0.945), OSM trusted.
- Footprint (old build): OSM rectangle 8.9 x 8.76 m turned -4.96 degrees; the new build uses the OSM ring itself.

Check: `renders/view_only/cmp_sv_W2.jpg` (render | photo; `ak.sv_cam` view `sv_W2` from `@51.1581556,-114.2138306,60y,90h,90t`; view-only, not committed).
