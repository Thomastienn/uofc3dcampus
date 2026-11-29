# TI reference pack

Taylor Institute for Teaching and Learning, University of Calgary (opened April 2016) on the
former Nickle Arts Museum site, reusing its foundations. Design architect Diamond Schmitt
Architects, architect of record Gibbs Gage. Structural: Entuitive. Contractor: CANA.
Two storeys, about 4 000 m2.

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from `plans/`.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/539325876
(51.0790203, -114.1312733). `build.py` also uses (u, n): u along the spine axis at 31 deg
north of east (u grows to the ENE), n across it (n grows to the NNW).

Neighbours: MacEwan Hall (MH) is the nearest model, >= 14 m from the OSM footprint; MSC >= 29 m.
No links or pedways. No gap constraint is active.

## Photos

Committable (`../refs/`, all CC BY-SA 4.0):

| File | Face / viewpoint | Camera | Features |
|---|---|---|---|
| ref1_east.jpg | NE end from the ENE, dusk | fitted, 6 pts, rms 2.7 px | SE block NE face; NE box cantilever with light soffit |
| ref2_sw.jpg | SW end from the street ~45 m WSW | fitted, 5 pts, rms 3.0 px | Box end, sloped wood soffit, bronze fins on the NW wing, SE block SW face, SE clerestory |
| ref3_sw_near.jpg | SW end, closer | none | Same faces, frontal |

View-only (`../refs/view_only/`, see `../refs/SOURCES.md`): architect (dsai.ca) north, west and
east photos, section and site plan; Architect magazine / CANA / e-architect SW-end dusk photos;
Esri World Imagery for the roof.

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | F02 outline (IoU vs OSM 0.878 for the plan footprint), F01 for the ground spine | [plan] |
| Spine strip | n 7.6-17.6, glass box u -27.8..40.7 | [plan], satellite (lean-corrected) |
| Glass box top ZT | 14.5 m (coping). City 3D Buildings rooftop 1127.55 at the NE box minus NE ground 1113.04 | [seen] (LiDAR) |
| Glass box soffit ZB | 5.2 m: ref2 fit 5.1-5.4, ref1 ratio, section ~0.35 ZT | [seen] |
| SE block parapet H_SE | 11.0 m: ref1 fit 10.99, ref2 fit 11.08 (10.3 with the plaza 0.5 m low) | [seen] |
| NW block parapet H_NW | 11.9 m: ref2 fit, fins top 11.9, wall top 12.2. A rough 4-point fit of the view-only north photo gave 9.6, so +-1 m | [seen], uncertain |
| Second storey floor | 5.4 m | [inferred] from the window rows |
| SE clerestory | u -5..19, n -19..4, top 14.2 m, ribbon windows under the roof | [seen] ref2, vo_arch_2016; extent from satellite with lean correction, edges +-2 m |
| SW soffit | wood, sloping from the box edge (u -27.8, z 5.2) down to the entrance head (u -19.1, z 3.7), closed sides | [seen] ref2, vo_arch_2016, vo_dsai_west |
| NE soffit | flat, light, at ZB | [seen] ref1 |
| Ground entrances | storefront glazing under both cantilevers | [seen] ref1, ref2 |
| Bronze fins | 8 fins, 0.6 m deep, on the NW wing SW face (u -20.8, n 17.8..24.9) | [seen] ref2, vo_dsai_west |
| Ground | SW plaza ~0.5 m below the NE ground (City ground 1112.44 vs 1113.04); not modelled, z 0 = floor | [seen] (LiDAR) |

## Faces

- **NE end**: SE block NE face with window columns aligned over both storeys, ~45 % glass [seen ref1].
  NE box end and light soffit [seen ref1]. NW block NE face [seen vo_dsai_east2].
- **NW block NW face**: taupe panels, upper storey ~45 % glass, ground ~25 % [seen vo_dsai_north].
- **SW end**: box end, wood soffit, entrance, fins, SE block SW face with few windows [seen ref2, ref3].
- **SE block SE face**: [inferred], same cladding, ~30 % glass.
- **Courtyard faces** (SE block NW face beside the spine W of the box, NW wing faces): [inferred].
- **Cladding**: vertical metal panels in mixed warm grey-taupe shades (sunlit mean sRGB 134,122,101)
  with small light accent panels [seen]; window positions per face are random within the measured
  glass ratio [inferred positions].
- **Glass box**: pale green-grey reflective glass, two storeys [seen].
- **Not modelled**: the two translucent verandas from the site plan (not seen in photos), rooftop units.
