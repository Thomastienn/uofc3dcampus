# TI reference pack

Taylor Institute for Teaching and Learning, University of Calgary (opened April 2016) on the
former Nickle Arts Museum site, reusing its foundations. Design architect Diamond Schmitt
Architects, architect of record Gibbs Gage. Structural: Entuitive. Contractor: CANA.
Two storeys, about 4 000 m2.

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from `plans/`.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/539325876
(51.0790203, -114.1312733). `build.py` also uses (u, n): u along the spine axis at 31 deg
north of east, n across it (n grows to the NNW).

## Photos

Committable:

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| ../refs/ref1_east.jpg | https://commons.wikimedia.org/wiki/File:Taylor-Institute-east-exterior-schulich.jpg | Jgcab | CC BY-SA 4.0 | SE block E face (u = 30.3) and the NE glass box; from the ESE, ground, dusk | Grey vertical metal panels with tall windows, 2 storeys; glass box soffit at ~0.5 H, top ~1.29 H (H = clad parapet) |

View only (`../refs/view_only/`, gitignored):

| File | Source | Licence | Face / viewpoint | Features |
|---|---|---|---|---|
| vo_earch_*.jpg / .webp | https://www.e-architect.com/canada/taylor-institute-for-teaching-and-learning-in-calgary | All rights reserved | NE end (two views), atrium interiors | Box over the entrance, wood soffit, clad block beside; long clad facade with box at its end |
| vo_cana.jpg | https://cana.ca/project-details/Taylor-Institute-for-Teaching-and-Learning | All rights reserved | NE end, frontal on the box | Box 2 storeys of glass (4 pane rows) over a recessed glazed entrance; SE block roof steps up behind its parapet |
| vo_ent_J/H/B.jpg | https://www.entuitive.com/projects/taylor-institute-for-teaching-and-learning-at-the-university-of-calgary | All rights reserved | NE end from the path; spine interior | Spine atrium with clerestory, mezzanine bridges |
| vo_uc_news.jpg, vo_uc_fac.jpg, vo_hpb*.jpg, vo_es*.jpg | ucalgary.ca news / facilities, hpbmagazine.org, educationsnapshots.com | All rights reserved | NE entrance close-ups, interiors | Dark full-height curtain wall beside the entrance |
| vo_esri_sat.jpg | Esri World Imagery z19 tiles | Esri terms | Roof | Spine strip WSW-ENE between a NW and a SE block; SE block has a raised central roof; S courtyard |

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | F02 outline (IoU vs OSM 0.878 for the plan footprint), F01 for the ground spine | [plan] |
| Spine strip | n 7.6-17.6, glass box u -27.8..40.7 (cantilevers ~10-17 m at NE, ~7-9 m at SW) | [plan] (F02 extends past F01 at both ends) |
| Ground entrances | recessed under the box at u ~20.5 (NE) and u ~-19 (SW), storefront glazing | NE [seen], SW [plan] |
| Block height H | 10.0 m (2 storeys at ~5 m, parapet included) | [seen] ratio, absolute [inferred] |
| Glass box | z 5.0-12.9, 2 storeys of glass, thin metal coping | [seen] ref1, vo_cana |
| Box soffit | wood (neutral tinted brown) | [seen] vo_cana |
| SE raised roof | u -6..24, n -16..3, +1.6 m over the parapet, clad | step [seen] vo_cana, extent from satellite [inferred] |
| S courtyard | the F01/F02 notch W of the SE block, under the SW cantilever | [plan], satellite |

## Faces

- **NE end (box end, SE block E face, entrance)**: [seen] ref1, vo_cana, vo_earch.
- **NW block N/NW faces**: same grey panel cladding with punched tall windows [inferred]
  (one view-only photo shows a long clad facade with the box at its end, face not certain).
- **SE block S face, courtyard faces, SW end**: [inferred], same cladding; SW glass box end
  and entrance from the plan only.
- **Windows**: tall punched windows placed at random on the panel walls (curtain_grey); the
  real pattern is irregular too, but the positions are [inferred].
- **Panels**: light horizontal stripes on the grey panels are not modelled.
