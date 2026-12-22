# BR_EDT_SH: Education Tower - Scurfield Hall skybridge, reference pack

Visual model only; no navigation or routing data was changed. Footprint: OSM way/106778987
(`refpack/osm.json`), tags `bridge=yes`, `building:min_level=1`, `min_height=3.66`.
Rebuilt 2026-12-03 from Street View and LiDAR; the 2026-12-02 version was guessed.

## References (all view only, seen 2026-12-03)

| Id | Source | Where (lat, lon) | Shows |
|---|---|---|---|
| A | Google Street View car, May 2023, pano `fsVjR5Lnv8RtPpj-ZF5tJw`: https://www.google.com/maps/@51.0770042,-114.1256816,3a,70y,10h,98t/data=!3m4!1e1!3m2!1sfsVjR5Lnv8RtPpj-ZF5tJw!2e0 | 51.0770054, -114.125678 (S of the bend) | E-leg S face, middle leg, corner 12, columns, downpipes, beams |
| B | Google Street View car, May 2023, pano `kBSo_Pho4BA7AqlXvclSXA`: https://www.google.com/maps/@51.0773333,-114.1259706,3a,60y,165h,96t/data=!3m4!1e1!3m2!1skBSo_Pho4BA7AqlXvclSXA!2e0 | 51.0773333, -114.1259706 (N, by EDT) | W-leg N face, EDT join, corner 3, columns |
| D | UC Geospatial photosphere, Jun 2026, Google Maps | 51.0773992, -114.125621, heading 200 | E-leg N face |
| E | UC Geospatial photosphere, Jun 2026, Google Maps | 51.0771057, -114.1258188, heading 60 | under the W leg: soffit, portal beams, "MAXIMUM CLEARANCE 3.66 m" sign |
| F | UC Geospatial photosphere, Jun 2026, Google Maps | 51.0769625, -114.1252691, heading 320 | E leg from the SE, SH join, E-leg columns |
| S | Esri World Imagery z20 tiles x 191871-191873, y 350681-350683 | - | plan, roof colour, 3 roof hatches |
| L | NRCan HRDEM 1 m DSM/DTM (local/ground) | - | roof and ground heights |

The old notes' pano at 51.07701,-114.12568 heading 330 has no imagery. View-only cmps:
`renders/view_only/cmp_sv_a2_1.jpg`, `cmp_sv_b2_1.jpg` (`MK_VIEWS=1` renders the matching cameras).

## Heights (frame z; z 0 = viewer terrain at the origin; ground 0 under the W leg, -0.5..-0.7 under the E leg)

| Level | z | Source |
|---|---|---|
| Roof | 8.1 (W + middle legs) | [lidar] DSM flat 8.1 |
| E-leg fall | 0 at the 12-2 line, -0.034 m/m toward SH (-0.54..-0.66 at the SH end) | [lidar] DSM 8.0-8.1 at s 2-4, 7.55 at s 22; SH F02 is lower |
| Glazing head | 7.5 (dark fascia 0.6 m above) | [seen] A ratios against the 8.1 roof |
| Sill / dark sill rail | 5.1 / 4.95-5.1 | [seen] A, B |
| Soffit | 4.2 (concrete band 4.2-4.95) | [seen] A; clear height 3.9 under the W leg fits the posted 3.66 m [seen] E |
| deck_z in meta | 4.32 = EDT F02 as the viewer draws it | kept for viewer/bake/auditGround.ts, not a measured floor |

## Parts

| Part | Status |
|---|---|
| Z plan, ends at both walls | [osm] [sat]; EDT wall 0.35 m inside the OSM end, walls run 0.25 m into SH |
| Tall single panes, no transoms, black frames: 12 on the W-leg N face, 9 on its S face, 4 on the middle W face, 13 on the E-leg S face; ~2 m elsewhere | [seen] A, B (sv_a3, sv_b3, May 2023) |
| Bronze-tinted glass (cf_glass_clear, tinted: the library has no see-through glass) | [seen] A, B, E |
| Wood handrail behind the glass on every leg | [seen] A, B; drawn just in front of the glass; height by ratio |
| Ribbed metal deck soffit 0.45 m above the foot of the concrete edge beams | [seen] E, sv_a3; depth [inferred] |
| Opaque dark panel 0.6 m each side of every corner | [seen] A, B |
| Dark fascia (cf_trim_dark), black frames (cf_mullion_black), light grey concrete band and soffit, grey roof | [seen] A, B (sampled #3A3E44, #121216-#2A2F36, #969084), roof [sat] #B3BDB6 |
| 12 square 0.5 m concrete columns, aligned with the legs, ~0.45 m inside the faces | [seen] A, B, E, F; positions by rays, +-0.7 m; E-leg N column at s ~23 seen only from F |
| Concrete beams under the soffit between column pairs across a leg | [seen] A, E; across-leg pairing [inferred] for the E leg |
| Black downpipes beside 6 columns | [seen] A, B, F |
| 3 roof hatches | [sat], sizes [inferred] |
| Left out | clearance sign; the Werklund name seen under the bridge is on EDT's annex slab (models/EDT) |

## Credits

Google Street View imagery (c) Google, May 2023; UC Geospatial photospheres via Google Maps, Jun 2026;
Esri World Imagery (c) Esri and its providers; NRCan HRDEM, Open Government Licence - Canada;
OpenStreetMap contributors, ODbL. Aerial ref1: Qyd, CC BY 2.5 (refs/SOURCES.md).
