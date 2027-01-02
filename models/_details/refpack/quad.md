# Quad of the campus (x -240..60, z -100..200): where each thing in `viewer/src/map/ground/details/seen/quad.ts` was seen

A = City of Calgary aerial, Sep 2026, 0.09 m/px. S = Google Street View, UC Geospatial, Jul 2026, at 51.07771, -114.13128 (viewed only, 2027-01-01). Positions are world metres.
Roofs lean in A: by about 0.17 m west per metre of height (0.3 east on the north-west corner). Each roof object was read after that shift was taken out, with the models' roof edges laid over A.
That is good to about 0.5 m, and to about 1.5 m where Kinesiology's roof edges themselves do not match.

| What | Where (x, z) | Source | Seen or approximate |
|---|---|---|---|
| 7 plank benches in a row, smokers' post, Mac Hall's south plaza | -102..-91, 25..32 | S, A (their shadow) | benches seen; two of the seven have a back in S, not drawn. The post is within 1 m |
| waste bins by the south entrance | -111.7, 23.6 | S | seen, spot within 2 m |
| round bed at the north door | -154.3, -65.2 | A | seen, 5.5 m across and full of shrubs; the drum drawn is 4.3 m and bare |
| 2 flat stones, white curved bench | -118..-115, -86; -116, -78 | A | seen; that the arc is a bench is approximate |
| 4 yellow kerb blocks (`curb_yellow`) | -187..-155, -81..-71 | A | seen; height from the shadow |
| slate board | 57.4, 200 | A, round 1 | seen; which side is its front is approximate |
| 2 long tables, boards, Mac Hall's south garden | -39..-37, -31..-23 | A | slats seen; that they are tables is approximate |
| 5 tree squares | 32..37, 146..156 | A, in shadow | squares seen; that they are tree grates is approximate |
| 2 tubs at the door | 49..50, 170 | A | seen, kind approximate |
| tables on Kinesiology's link terrace | -197..-195, -23..-18 | A | furniture seen, kind approximate |
| air handlers, casings, hatch, fans, skylights, pipes | roofs | A | seen; kind judged from shape and shadow. A handler 7 to 8 m long is three units |

Left out: the painted seat steps under the benches (S: two to four steps, in the colours of the Progress Pride flag), as the terrain there has no drop and the colours need the owner's word.
The blue play mat and the tents on the lawn at -78, 42 were an event.
Two Kinesiology fans and one Student Centre fan of round 1 went from `centre.ts`: the models draw those.

## Centre checker (2027-01-01)
Walks, courts, yards and the residences' turning circle traced off the City aerial of Sep 2026 on a 5 m grid (paint/paving.ts), to about 0.5 m; edges under trees or in shade are a guess.
`sign_blank`: posts in the pick-up lot seen from above only; their text is unknown. `util_cabinet` at (16.4, -180.7): two pale boxes in shade, their kind is unsure.
Left out: blue object (54.5, -107.3), 3.5 m wide and raised, inside yellow works tape: temporary.

## Second check (2027-01-02)
A = City aerial, Sep 2026. Photos (Street View of May to Jul 2026, view only) by building: `models/<CODE>/refs/view_only/SHOTS.md`.
- East end of the MacEwan Hall loop and the west leg of the turning circle by the Dining Centre: kerbs, hatch and red kerb stones traced off A, to 0.3 m.
- Digital Library square: two benches by the small bed from A and TFDL `sv_W_main_zoom`; three before the hedge and two at the theatre wall from that photo by bearing, to about 1.5 m. The name post stands where A has it.
- MacEwan Hall: `box_red` and the tall lamp from MH `sv_main_s` and A; its size (3 x 1.6 x 2.1 m) by the name post beside it, and that it is a utility cabinet is approximate. North court: bins, grit box and low wall from `sv_main_n`; the post and the wall's line from A.
- Student Centre, north side: picnic tables and red chairs from MSC `sv26_N`; the photo has more tables than the two drawn, their spots are in the shade on A, to about 2 m. Grit box south of it: `sv26_SE` and A.
- North front of ICT: grit box and bench, ICT `sv_N_door` and A.
- Left out: a thin gate or crowd barrier across the service way at (-11, -41), A only; the black mesh fence round the south plaza's hedge (May 2026, gone on A).
