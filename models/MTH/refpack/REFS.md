# MTH reference pack

Mathison Hall, Haskayne School of Business, University of Calgary (opened January 2023).
Architects: Diamond Schmitt Architects with GGA (Gibbs Gage) Architects. Four storeys,
~10 000 m². Envelope: terracotta rainscreen, high-performance glazing, metal fins.
Attached to Scurfield Hall (SH) at its north (NNW) end: the OSM link part of the ring meets
SH's long SE face.

Marks: **[seen]** = visible in a listed photo (all view-only, see `../refs/SOURCES.md`).
**[plan]** = read from the UCalgary floor plans. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/990520245
(51.0767346, -114.1246649). `build.py` works in a local frame: a = along the long axis
(N -> S, unit (0.4904, -0.8714)), e = across it (W -> E, unit (0.8714, 0.4904)).
Footprint: a -41.3..32.7, e -24.6..22.3 (about 74 x 47 m). z = 0 = F1 floor = the W ground, flush with SH 01 (viewer base -2.3).
The E plaza is one storey up at E0 = 3.8 (2026 fix; the frame before that put z 0 on the E plaza).

## Photos

No committable photo exists (Commons, KartaView, web searched; KartaView has 346 frames
within 400 m, all 2016-2018, before construction). All references are view-only:

| Face | Photos |
|---|---|
| E | DSAI East-Exterior-2, Construction Canada TM-F (both frontal), DSAI SE dusk |
| S | Construction Canada TM-1 (frontal), DSAI SE dusk, UCalgary facilities hero (SE) |
| W | DSAI west-exterior (frontal, winter), DSAI west detail, UCalgary 2021 construction photo |
| N | none (faces SH across a 3-8 m gap) |
| Roof | Esri World Imagery, 0.15 m/px |
| E, W, S | Google Street View May 2023 m1-m4 (`.claude/model-audit/refs/kna_mth/`, never committed) |

Street View panoramas (model frame x, y; heading): m1 (24.4, 19.3) under the E colonnade,
too close to use; m2 (56.0, 34.4; 235) E face from the NE; m3 (-41.1, -23.7; 60) W face;
m4 (32.1, -61.0; 330) S face. Comparisons (view-only): `renders/view_only/cmp_m2.jpg`,
`cmp_m3.jpg`, `cmp_m4.jpg`. Cameras sit about 2.5 m above the local ground: m2 6.3 (E plaza),
m3 2.5 (W road), m4 4.5 (S street).

## Placement

- Esri imagery: the MTH roof matches the OSM ring, and the City of Calgary 3D footprint of
  SH (struct 1371897, independent survey) lies within 1.5 m of SH's OSM rectangle. So this
  tile shows little lean here (the 0.367 m/m east lean measured near HNSC does not apply);
  footprint = OSM, no lean shift.
- City "3D Buildings - Citywide" has no MTH structure (it predates the building), so no
  height from it.
- The OSM link end (a = -42) overlapped SH's SE face by ~7 cm and SH's 0.6 m pilasters by
  ~0.67 m. `clear_sh()` moves those three vertices to 0.65 m off SH's face (5 cm gap to the
  pilasters).
- `data/MTH.json` has 4 raster plan pages (F1-F4) but no entry in `data/layout.json`; the
  rasters were read by eye only (first pass).

## Heights (photo-measured)

The architect photos use shift lenses, so each was fitted as a level camera with a free
vertical principal point and the unknown heights as extra parameters (plan points from OSM).

| Photo | Points | rms px | Parapet top above local ground | Box underside |
|---|---|---|---|---|
| DSAI SE dusk | 11 (tower, box corners, far box end, column) | 8.0 | 15.4 (E ground) | 7.5 |
| TM-F (E, frontal, lens fixed 50 mm) | 10 (box ends, 6 column bases on a 9 m grid) | 1.4 | 15.5 | 7.3 |
| TM-1 (S, frontal) | 11 | 6.7 | 15.1 (box), tower ground 1.8 m lower | 7.3 |
| DSAI W (frontal) | 6 (W face ends, NW block edge) | 0.1 | 19.2 above the W ground | - |

Adopted: storeys Z = E0 + 0 / 3.7 / 7.4 / 10.9 / 14.4 (roof), with E0 = 3.8, parapet 1.0 to
19.2 [seen]. Ground falls from the E plaza (3.8) to about 2 at the SW tower and 0 along the
W face. The W ground is at z 0: the W face has a walk-out lower storey with doors at grade
[m3], and the flush join to SH 01 (doors at viewer -2.3 = z 0) agrees. SH F02 (+4.0) matches
the E plaza. Walls and columns run down to z = -3.8 (FOOT) because the viewer terrain still
shows the 2020 LiDAR construction dig (DTM -4.9..-5.1 datum at the E columns, about -2.8..-0.5
inside the footprint). The E side has a terracotta plinth from -3.8 to E0 [TM-1 S photo].

Ground check (gfcheck, 2026): the 48 old model-fault floats (max gap 2.17 m) were all the
bases of E colonnade columns a = -7.5/-16.5/-25.5, which ended at -0.5 above the dig.
They are dig artefacts: the real plaza is at the column base level. The columns now run
to FOOT, so modelFault = 0.

## Massing

| Item | Value | Mark |
|---|---|---|
| Storeys | 4 above the E plaza; W walk-out storey below the fins | [seen] |
| SW covered passage | F1 recess a 12..27.95, e -24.6..-17.72, cedar soffit at z 2.9 (2.9 m clear), glass entrance wall facing W, terracotta N end, 2 white columns 9 m apart on the W line. Carries OSM covered footways 1303967831 / 1353551627 | [seen] m3 (recess, columns, soffit, doors), m4 (people under the SW strip); N end and door layout [inferred] |
| Roof / parapet | flat, 14.4 m above the E plaza (z 18.2), parapet to z 19.2 | [seen] satellite + photo fits |
| F3-F4 box | full footprint, overhangs the E colonnade and the SE corner by ~3.5 m | [seen] E, S, SE |
| E colonnade | F1-F2 glazing recessed to e = 18.5; columns at e = 21.4, a = 28.5 - 9k (7) | [seen] E (bays match TM-F to 2 px) |
| SE overhang | F1-F2 recessed to a = 28.6 under the box (e 8-22) | [seen] S, SE |
| W face | flush; fins from z 2.9 (E0 - 0.9) to the parapet (sage-grey in m3, gold in the DSAI winter photo), dark recessed glazing below | [seen] W, m3 |
| NW block | terracotta, a < -31.8 on the W face, full height | [seen] W |
| SW tower | OSM bump a 28-32.7, e -17.7..-7, full height, dark terracotta, sign | [seen] S, SE |
| Atrium monitors | 5 north-light sawtooths, 9.5 x 12 m, a -37.5..10, e -2.5..9.5 | plan [seen] satellite; peak 2.6 m above roof [inferred]: not seen over the parapet in any ground photo |
| Rooftop units | 2 boxes at the NW, 2 m tall | [seen] satellite, W photo (beige top) |
| Link to SH | part of the OSM ring, 0.65 m off SH | [seen] satellite |

## Faces and materials (archkit)

| Face | Build | Mark |
|---|---|---|
| E F3-F4, SE box | dark `glass_blue`, sage `metal_silver` panel strips, black fins 0.1 x 0.3 m every ~1.5 m (md) | [seen] m2 |
| E F1-F2, SE under the box | `glass_blue` curtain, `mullion_black`, storey transoms | [seen] m2 |
| Soffit under the box | `cedar` | [seen] |
| Colonnade columns | 7 `metal_white` cylinders | [seen] m1, m2 |
| W, all storeys | sage `metal_silver` vertical fins 1.0-2.2 m wide, 0.5-0.9 m gaps, over darkened glass | [seen] m3 (reads sage/grey, not gold) |
| S curtain section | `glass_blue` curtain, black mullions | [seen] m4 |
| SW tower, NW block | `metal_dark` tinted 0.2 (near-black terracotta) | [seen] m4 |
| N faces | terracotta, glass in the middle | [inferred] |
| Parapet | sage panel, black coping | [inferred] |
| Atrium monitors | glazed north face, panel ends, `roof_grey` slopes | [seen] Esri |

The audit asked to drop the 5 tilted roof slabs. Esri World Imagery shows 5 north-light
monitors at the plan position, so they stay; their 2.6 m peak is still [inferred].

lo merges `mullion_black` into `glass_blue` and `metal_dark`, `cedar`, `metal_white` into
`metal_silver`.

## Entrances (ak.entrance)

Street View (Jun/Jul 2026, view-only, `../refs/view_only/SHOTS.md`) checked every face; main-entrance check renders:
`renders/view_only/cmp_sv_ent.jpg`, `cmp_sv_entclose.jpg` (render | photo, gitignored; cams `vo_sv_ent`, `vo_sv_entclose`).

- Main (only) entrance, SW passage glass wall, a 24.3 (OSM node (24.3, -17.7) "yes"): position [seen sv_ent, sv_entclose Jun 2026].
  Look [seen sv_entclose Jun 2026]: 2 double-leaf pairs = 4 leaves of 0.9 m, black frames, clear glass, sidelights, clear transom band,
  flush with the paving (no steps, ramp or canopy: the glass box above and its cedar soffit cover it), 5 m opening. Model: `doors=4`.
  White round columns with a dark base ring stand in front of the wall, one left of the doors and one right [seen sv_ent]: model
  columns at a 18.3 / 27.3, 6 m off the wall [seen, position within ~1 m]. White opener post left of the doors [seen sv_entclose], modelled.
- Not modelled, [seen] but movable or tiny: yellow bin, bike hoops, waste/recycling bins, long vertical pull handles, small round downlights
  in the cedar soffit, lower solid panel on each leaf.
- (-38.6, -10.2) entrance=exit (NW): not visible in sv_NW (dark panel wall, glazed recess at the SH junction) [inferred exit-only, not modelled].
- (9.9, 45.1), (17.3, 49.4) "yes": Scurfield Hall doors [seen sv_N_SHentrance Nov 2018], not MTH, not modelled.
- No door on the W, S or E faces in any photo [seen]; none modelled. E plaza/main-entrance gap: no door seen there.
- Facade colour/rhythm vs sv_W_a, sv_W_b, sv_S_a, sv_S_b, sv_E_a, sv_Ecolon [seen 2026]: dark glass lower band, irregular fin/glass rhythm on W,
  black terracotta S tower and NW block, 9 m white columns on E with cedar soffit all match the model; no change. Fin colour in the 2026 shots is dark
  grey-green (model sage tint reads lighter in direct sun): left as is. [inferred] still: monitors' peak, N faces, parapet tone, tower sign text.
`cmp_ent_W_after_before.jpg` is after (4 leaves) | before (2 leaves).
