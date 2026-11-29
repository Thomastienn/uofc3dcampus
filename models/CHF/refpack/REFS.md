# CHF reference pack

Craigie Hall Block F, University of Calgary (blocks F and G completed March 1966). Long
two-storey wing over a basement on the W side of the Craigie Hall complex: offices in the NW
part, room 101 under the raked hall 202 in the SE part. CHG (University Theatre) links to its
E side, CHE joins its SE end, the one-storey RT link (OSM way/35961860) reaches its SE end.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north. No per-block OSM ring, so the origin is the
centroid of the plan outlines (51.0768819, -114.130663), as written by
`models/_tools/extract_plans.py` (same convention as CHG and CHC). z = 0 is floor 01.

## Photos

Full list with URLs and licences: `../refs/SOURCES.md`.

| File | Licence | Face / viewpoint | Used for |
|---|---|---|---|
| ../refs/ref1_kv_131271777.jpg | CC BY-SA 4.0 (KartaView) | W face, SE hall part; from the W walk, ~20 m | cmp, wall height, pilaster rhythm |
| ../refs/ref2_kv_225111615.jpg | CC BY-SA 4.0 (KartaView) | W face, NW office part, oblique from the SW walk | cmp, window storey |
| view_only/kv_225111611.jpg | CC BY-SA 4.0 (KartaView) | W face at the hall/office junction | facade detail |
| view_only/c_UofC-Aerial.JPG | CC BY 2.5 (Qyd) | Whole complex from the SSW, winter aerial | massing, single roof level |
| view_only/vo_esri.jpg | Esri, view only | roof, top-down | roof outline and level, view-only cmp |

## Footprint and storeys

- Footprint [plan]: floor 01 outline from `data/CHF.json` placed by `data/layout.json`,
  simplified 0.3 m. 96.7 % of it lies inside OSM way/4973053 "Craigie Hall"; Esri roof matches
  within ~2 m (roof lean). No offset correction needed. Floors 01 and 02 differ by < 5 m2, so
  one outline serves both.
- Sibling boundaries: cut 5 cm short of the CHG plan outlines (link on the E side,
  (1.8, 9.5)-(6.4, 1.5)) and the CHE plan outlines (SE corner near (18, -25)). The RT link
  (way/35961860) Craigie half runs along the CHE W face and only touches CHF at a 3 m stretch of
  its SE end (0.36 m gap), so it is left to CHE / RT, not modelled here.
- Storeys [plan]: B1, 01, 02. B1 is fully below grade on the W walk [seen: no basement windows].
- Heights: wall top ~9 m above the W walk [seen, KartaView camera check, +-1 m]. Floor 02 at
  4.2 m, roof deck 8.4 m, parapet top 9.0 m [inferred split]. One roof level end to end
  [seen Esri, Qyd aerial]. City 3D data has no separate CHF structure.

## Faces

### W face (long, facing the walk and the parking loop)
- NW office part: exposed-aggregate beige precast panels between light pilasters on ~3 m bays
  [seen]; one punched window per bay on floor 02 [seen]; floor 01 blank [seen partly, trees].
- Small jog at the hall/office junction around (-8, -3) [plan, seen in Esri].
- SE hall part: blank beige precast, no windows, pilasters on a ~2.4 m rhythm [seen].

### NW end (facing the plaza N of the complex)
- Same precast with punched windows on both storeys [inferred]. Door position unknown, not modelled.

### E face (courtyard side, towards CHG and CHE)
- Office part: punched windows on both storeys [inferred]. Hall part: blank precast; the
  floor 01 wall steps in short zigzags [plan] [inferred blank].

### SE end (towards the RT link and CHE)
- Blank beige precast [inferred; hidden by a spruce in ref1].

### Roof
- Flat membrane roof with a low parapet, one level [seen Esri]. The 4 transverse joints and small
  roof hatches visible in Esri are not modelled.

## Trim tiles

- `cream_precast` tinted beige for the blank panels, `precast_punched_25` for windowed storeys,
  `white` swatch boxes for pilasters, `cream` parapet cap, `roof_membrane`. No exposed-aggregate
  tile exists; the tinted cream precast stands in for it.
