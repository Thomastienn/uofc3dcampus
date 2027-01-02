# Roofs no zone had read: what stands on them (`viewer/src/map/ground/details/seen/roofs.ts`)

A = City of Calgary aerial, Sep 2026, 0.09 m/px, read 2027-01-01. Positions are world metres, good to about 0.5 m (Heating Plant and Hunter: 1 m).

**Lean.** Roofs lie off their place in A by their height times a factor that changes from one picture of the mosaic to the next. It was fitted per building: the edges of the model's roof against the edges in A.
True place = place in A + height over the ground x (east, south) below. West of about x -250 the roofs lean east, not west.
**Drawn by the model** was checked with the heights of the baked models and oblique views; such things are not placed again. Stubs of pipes, roof drains and anchors are left out everywhere.

| Building | Lean (east, south) | Read | Placed |
|---|---|---|---|
| Dining Centre | 0.32, 0.07 | ten boxes and vents, all drawn by the model; two more vents at the edges | 2 roof_vent |
| International House | 0.30, 0.03 | pair of plant boxes drawn by the model; fan and vents on the low middle roof | roof_fan, roof_gooseneck, roof_vent |
| Yamnuska Hall | -0.18, 0.07 | plant, ducts and vents drawn by the model or in `west.ts`; a hood at the link. The thin pipes along the link are left out | roof_gooseneck |
| Cascade Hall | -0.18, 0.09 | row of round vents, stair heads and the three-sided skylight, all drawn by the model | nothing |
| Kananaskis Hall | -0.19, 0.09 | cooling unit and phone antennas drawn by the model; a vent | roof_vent |
| Rundle Hall | 0.24, 0.03 | cooling unit drawn by the model; a vent | roof_vent |
| Aurora Hall | -0.21, 0.06 | one cluster of units and ducts, drawn by the model as boxes | nothing |
| Glacier Hall, Olympus Hall | -0.18, 0.05; -0.12, 0.03 | pitched roofs with flat vents, drawn by the models | nothing |
| Norquay, Brewster, Castle Halls | | no model and no building of its own in A inside x -600..420, z -400..400 | nothing |
| Crowsnest Hall | -0.25, 0.06 north; -0.19, 0.05 south | air handlers, long ducts and skylights drawn by the model; the smaller units are not | 2 roof_unit, 2 roof_fan, 2 roof_vent, roof_duct, roof_box |
| Heating Plant | -0.30, 0.05, then 1 m west | stacks and big boxes drawn by the model; the hoods and boxes along the walls are not. Guessed gear west of x -600 gives way to them | 17 roof_box, 2 roof_fan, roof_unit, roof_gooseneck, 3 roof_vent |
| Education tower | 0.08, -0.07 | penthouse, its box and the open plant well drawn by the model; anchors and stubs left out | nothing |
| Education classroom block | 0.08, -0.07 | penthouse, hood and stubs drawn by the model | nothing |
| Hunter Student Commons | 0.17, -0.03 | steel grid and oval skylights drawn by the model; white round ducts under the grid, really about 2 m thick, drawn as the 0.65 m duct | 4 roof_duct |
| Kinesiology A | -0.27, 0.08 | units and vents in `quad.ts`, ducts and the gym's vents drawn by the model | nothing new |
| Kinesiology B | -0.20, 0.08 | units, fans and vents in `quad.ts` and `oval.ts`, lanterns and hoods drawn by the model | nothing new |
| Taylor Family Kinesiology Building (-250, -150) | -0.27, 0.03 | units in the well and seven tall vents drawn by the model; a fan and three more vents | roof_fan, 3 roof_vent |
| EEEL | 0.11, -0.03 | big duct, penthouses and coolers known. In `engineering.ts` a gooseneck stood on the duct (now 3 m north of it) and a hatch on the penthouse that A does not show (gone) | 2 roof_vent |
| House (-255, -197) | -0.30, 0.06 | solar panels, drawn by the model | nothing |
| Craigie Hall C | 0.14, -0.04 | plant and hoods drawn by the model; two boxes in the trough | 2 roof_box |
| Craigie Hall D to G | 0.15, -0.06 | louvre strip and penthouses drawn by the models, two vents in other files of `seen/` | nothing new |
| Reeve Theatre, Rozsa Centre | about 0.2, 0.1; 0.18, 0.14 | theatre: eight boxes, drawn by the model; Rozsa: metal roofs | nothing; bare |
| Science Theatres | 0.09, 0.05 | skylights drawn by the model, else gravel | nothing |
| Mathematical Sciences | 0.12, 0.06 | two fans and a unit on the penthouse, drawn by the model | nothing |
| MacKimmie Tower | 0.14, -0.06 | solar panels and plant, drawn by the model | nothing |
| Oval's link to Kinesiology B | -0.19, 0.06 | a box on each of four roofs, drawn by the model | nothing |
