# SH reference pack

Scurfield Hall, University of Calgary (Haskayne School of Business), 215 Haskayne Place NW.
Completed December 1985, opened April 1986. Architects: Cook Culham, Montgomery, Pedersen &
Valentine (UCalgary Facilities page).

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from `plans/`. **[inferred]** =
deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973048
(51.0772815, -114.1247729). The building is an OSM rectangle 77.9 x 47.6 m, centre (-1.35, 10.05),
long axis at 29.6 deg from +X (ENE). Local coordinates in `build.py`: u along the long axis,
v across toward NW. Faces: SE and NW (long), NE and SW (short).

## Photos

See `../refs/SOURCES.md` for URLs and licences.

| File | Licence | Face / viewpoint | Used for |
|---|---|---|---|
| ref1_thivierr.jpg | CC BY-SA 3.0 | SE face, entrance bay, from ~21 m, ground | Band heights, pilaster size and 12 m bay, portal (camera set by hand) |
| ref2_thivierr.jpg | CC BY-SA 3.0 | SE face, from the approach walk | Storey count (ground + 3) |
| ref3_supadawg.jpg | CC BY-SA 3.0 | SE face entrance, close | Portal detail |
| ref4_aerial_qyd.jpg | CC BY 2.5 | Oblique aerial from the S (~2007) | Massing, roof, skylight, SW face; camera fitted (rms 9.2 px) |
| view_only/vo_uc_hero.jpg | ARR | SE face entrance, solid short end | Short faces are mostly solid precast |
| view_only/vo_uc_011A0561.jpg | ARR | Interior atrium | Glazed gable skylight over the full length |

Coverage: SE face 4 committable + 1 view only. SW face 1 committable (aerial, partly hidden by
trees and the link). Roof 1 committable (aerial). NE face: none. NW face: none.
Searched: Commons (search, Category:Scurfield Hall, Category:University of Calgary and
Buildings of the University of Calgary), UCalgary facilities and news pages, web search.
Flickr search pages gave no usable CC hits; the Flickr API was not used. Openverse skipped.

## Plans (`plans/`)

`python3 -I models/_tools/extract_plans.py SH`. Four floors 01-04 (wayfinding PDFs, 2020).
Plan footprint vs OSM IoU 0.925, centroid offset (0.16, 0.17) m. Floor 02 has a different
scale (mpp 0.194 vs 0.169) and IoU 0.866, but its main block matches the OSM rectangle to
about 0.5 m, so no offset was applied.

| Level | Area m2 | Outline [plan] | z (m) |
|---|---|---|---|
| 01 | 4011 | rectangle plus a 4-6 m ground projection on the SE face (see open question) | 0-4.5 [seen ref1: glazing 0-3.3] |
| 02 | 4056 | rectangle plus the level-2 link to the Education Tower; wall notches every 12 m = pilasters | 4.5-8.3 |
| 03 | 3313 | rectangle with the atrium hole (v 0-11.9) in three parts | 8.3-12.1 |
| 04 | 3130 | as 03, atrium holes reach both short walls | 12.1-15.9, roof 16.3 |

## Per face

**All faces**
- 4 storeys (ground + 3), flat roof at 16.3 m, parapet band to 16.9 m [seen ref1, ref2, ref4].
- Bands: ground glazing 0-3.3, cream precast spandrel 3.3-5.3, glass ribbon 5.3-7.7, spandrel
  7.7-9.1, ribbon 9.1-11.5, spandrel 11.5-12.9, ribbon 12.9-15.3, top band 15.3-16.9 [seen ref1,
  measured at 145 px per 3.8 m storey].
- Precast pilasters 1.3 m wide, 0.6 m proud, full height [seen ref1]; on long faces at
  u = 8.9 + 12k from the S/N corner [plan F02/F03 notches, seen ref1 bay = 12 m].

**SE face (long, entrance)** [seen]
- Main entrance in the bay u 44.9-56.9 from the S corner: storefront doors, black sign box,
  two red portal columns ~2.6 m out with red rails back to the pilasters [seen ref1-3; bay
  position seen in ref4]. Gone by 2026: replaced by the entrance annex (see below).

**NW face (long)** [inferred]: same bands and pilasters as SE, no entrance.

**SW face (short)**: mostly solid precast, ribbon windows only in the 8 m end bays [seen ref4,
partly; vo_uc_hero shows a solid end]. Pilasters at 11.9 m spacing [inferred].
Level-2 link leaves this face near the W end [plan F02, seen ref4].

**NE face (short)** [inferred]: mirror of SW.

**Roof**
- Glazed gable skylight over the atrium, v 0-11.9 (NW of the centre line), full length, ridge
  2.5 m above the roof [plan F03/F04 holes; seen ref4 as a dark strip; seen interior vo_uc_011A0561].
  Ridge height [inferred]. Skylight end gables as metal [inferred].
- White membrane roof [seen ref4]. Small rooftop units not modelled.

**Level-2 link to the Education Tower**: not part of this model; it is `models/BR_EDT_SH`.

## SE entrance annex (modelled, 2026)

OSM (7.8 m trapezoid, u 25.8-56.5) and the F01 plan show a ground-floor projection on the SE
face. Older photos (ref1-4, ~2006-2020) predate it; it came with Mathison Hall (MTH, opened
2023, joined to the SE face at u 4-26). Street View Jun 2026 (view only,
`refs/view_only/vo_sv2026_*.jpg`, render match `renders/view_only/cmp_sv2026_annex.jpg`) [seen]:
one storey, charcoal panel and fascia, double doors, grey curtain glazing, fascia top level with
the first spandrel top (z 5.3); floor at plaza level = floor 01. The 1985 red portal is gone, so
it is no longer modelled. Esri World Imagery shows the flat annex roof on the OSM ring
(`refs/view_only/vo_esri_annex_osm.jpg`).

Ground: the 2020 LiDAR DTM has a 4.8-5.0 m-below-datum pit (2.5 m under floor 01) along the SE
face at u 24-52 and across the MTH site. That was the Mathison Hall dig. In 2026 the plaza runs
level from the MTH colonnade (MTH F1 = floor 01 here) to the annex doors, so nothing was
modelled below z 0. The pit is still in the DTM and in the viewer terrain.

NE face lettering "Scurfield Hall / Haskayne School of Business" with a small red square (2026 street level
survey, view only; height and position along the face inferred).
