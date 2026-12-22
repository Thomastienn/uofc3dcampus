# SB reference pack

Science B, University of Calgary (tower opened 1971; Chemistry and Physics). 834 Campus Place NW.

Marks: **[seen]** = visible in a listed photo. **[lidar]** = NRCan HRDEM 1 m, 2020. **[aerial]** = City aerial, Sep 2026.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/539325875 (51.0794614, -114.1293176).
Heights in build.py and below are from 1111.2 m asl; build() lifts the model by 0.5 (DZ), so the exported z 0 is
floor 01 at the S lobby = 1110.7 m asl, the viewer base (data/floor_levels.json). Ground: S plaza -0.55, W end and N path +0.8, E side -0.7 to -1.5, SE tip -6 [lidar].

## Sources

| File | Licence, date | Used for |
|---|---|---|
| ../refs/view_only/sv_lobby.png, sv_lobby_z.png | Street View (UC Geospatial), Jun-Jul 2026 | tower S face, lobby |
| ../refs/view_only/sv_sw2.png, sv_swS_z.png, sv_swdoor_z.png | same, Jun-Jul 2026 | SW wing glazing, screen wall, doors, stone pier; W half of the tower S face |
| ../refs/view_only/sv_W.png | same, Jun 2026 | W end, tower W face |
| ../refs/view_only/sv_nw.png | same, Jun 2026 | N ground storey, N path doors, N block |
| ../refs/view_only/sv_edoorS_z.png | Street View (M. Dahlseide), Nov 2024 | E wing S face, brick colour in sun |
| ../refs/view_only/aerial_2026.jpg | City of Calgary Pictometry web layer, Sep 2026, view only | roofs, podium outline, windows of the tower E face |
| ../refs/ref1_daderot.jpg (full size in view_only) | CC0 (Daderot), 2013-09-20 | place of the SW doors, pier and piers of the lobby; checked against 2026 |

## Remodel of 2026-12-21: what changed

| Part | Now | Source |
|---|---|---|
| Tower S face windows | 42 rib bays, symmetric about the middle. Rows 1, 3, 5: bays 0, 3-4, 7, 10-11, 14, 17-18, 20 and their mirror; rows 2, 4: bays 1-2, 5, 8-9, 12, 15-16, 19 and their mirror. Was a random pattern | [seen sv_sw2, sv_lobby 2026] every bay counted |
| Tower N face windows | same pattern | [inferred] from the S face; only the ground storey is seen |
| Relief of the long faces | horizontal folds, ridge to valley 0.15 m, one fold per half storey, windows fill one fold; 0.2 m ribs 0.5 m deep with pointed tips on a plain cap band 2 m high. Was flat | [seen sv_lobby_z 2026] |
| Tower E and W faces | half-storey rows of 0.59 m panels that lap out alternately; slots 0.4 x 1.95 m in two alternating rows (5 and 6 per row); grey panels between the W slots | [seen sv_W 2026]; E pattern counted on the [aerial] |
| Heights of the podium | S edge and lobby 3.45, SW wing's raised roof 4.9, N pods 4.4 round a 3.75 roof, N bar 4.9. Was 4.7 everywhere | [lidar], [aerial] |
| Low block N of the tower | 4.4, one with the N block. Was 6.5: the LiDAR cells were trees | [aerial], [seen sv_nw 2026] |
| Brick | muted pinkish brown, nearly plain, tint set between the sunlit wall (2024) and the shaded walls (2026). Was dark red | [seen sv_edoorS_z 2024, sv_nw, sv_lobby_z 2026] |
| SW wing | pale 0.14 m frames, grey-green glass, rows about 1:1:2, split-face plinth with a smooth sill, ribbed metal wall of the raised roof behind it | [seen sv_sw2 2026] |
| W end | 9.5 m canopy on thin dark posts, glazing 3 m behind its edge with the doors at the N end, louvre boxes on brick, small windows in the brick wing, a dark roof unit | [seen sv_W 2026]; box depth and N box [inferred] in part |
| Lobby | glazing 2.4 m behind one long pale fascia, brick piers at the W end and beside the doors, thin dark columns, raised block over the E end | [seen sv_lobby_z 2026] |
| E wing S doors | white-grey frames in a 1 m recess, wall E of them set back under the roof edge | [seen sv_edoorS_z 2024] |
| SW doors | beige leaves with a large pane, above each leaf a low and a tall dark pane of its own, between the stone end block and a battered pier; a single beige door at the N end of the E glazing | [seen sv_swS_z, sv_lobby 2026] |
| Tower roof | nine penthouse blocks and three round exhaust drums, neutral grey | [lidar], [aerial] |

The tower has a closed core 3 cm behind its faces in every tier. Faces are one-sided, so without it the sky shows beside the window glass
(Cycles renders do not cull and hide this).

## Entrances

Built with `ak.entrance`; cameras `ent_*`.

| Entrance | OSM node | Look |
|---|---|---|
| S lobby (main) | none | doors in the E bay between the brick pier and the brick wall [seen sv_lobby_z 2026]; 4 leaves [inferred], not countable |
| SW wing | (-22.9, -47.6) door=double level 1 | 4 beige leaves [seen sv_swS_z 2026] |
| E wing S face | (20.5, -31.0) door=double level 0 | glazed pair, white-grey frames, dark transom, handrail on the left [seen sv_edoorS_z 2024]; opener post [inferred] |
| W end | (-48.8, -20.6) door=double level 1 | pair at the N end of the glazing [seen sv_W 2026] |
| End of the N path | (0.2, 11.5) | glazed front with 4 leaves in a recess [seen sv_nw 2026]; depth of the recess [inferred] |
| N tab W face | (0.3, 35.5) | single door in brick [inferred], no photo |
| E wing E end | (27.0, -18.0) wheelchair=limited level 0 | single door in brick at the lower grade [inferred], no photo |

Not modelled: nodes (-23.5, -65.0) and (-12.6, 67.2), 15 and 26 m off the footprint.

## Still [inferred]

Tower N face above the ground storey; W half of the N ground windows; brick faces of the pods on the E side and of the N bar; both single doors.
"SCIENCE B": white letters, cap about 0.25 m, on the brick of the E wing S face right of the lobby fascia [seen Street View, Jul 2026; Daderot DSC00133, Sep 2013].
