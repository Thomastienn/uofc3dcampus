# RC reference pack

Rozsa Centre, University of Calgary, 206 University Court NW (opened 1997). Architect: Culham
Pedersen Valentine. Contractor: Stuart Olson. Music performance and teaching building:
Eckhardt-Gramatté Hall (383 seats, with a balcony), Husky Oil Great Hall, Evans Room.

Marks: **[seen]** = visible in a listed photo (here only aerials). **[plan]** = read from the
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4976661
(51.0764773, -114.131518). z = 0 is floor 01 (ground).

## Photos

See `../refs/SOURCES.md`. Committable: ref1_qyd_aerial.jpg (Qyd, CC BY 2.5, winter aerial from
the S/SSW, low resolution). View only: vo_uc_aerial.jpg (UCalgary oblique aerial from the W,
high resolution, the main source for massing), vo_esri_aerial.jpg (vertical, roof layout).
No free ground-level exterior photo exists online as far as searched; no ground photo at all.

## Plans and placement

- Floor 01 outline vs OSM IoU 0.924: placement fine; the model uses the OSM footprint [plan].
- Floor B1 (z -4..0) is the hall floor (stalls) plus stage/backstage; it is fully below ground
  in the aerials, so it is not modelled. Its rotated rectangle gives the hall walls' axis
  (-60.3 deg) and the stalls' width [plan].
- Floor 02 is only the U-shaped hall balcony (96 m2). Its sheet is a small crop; it sits ~5 m
  off the B1 hall axis (IoU 0.03 with OSM). Interior only, ignored.

## Massing

- One/two-storey ring on the whole OSM footprint, flat gravel roofs with white coping,
  parapet top 7.0 m [seen roof; height inferred from the aerial proportions].
- Concert hall box rising out of the ring: 38 x 21 m rectangle centred (4.0, -13.0), long axis
  -60.3 deg (NNW-SSE), white walls 6.4-11.0 m, light standing-seam metal roof hipped at both
  ends (hip depth 4 m), ridge 17.0 m [seen Esri + UC aerial; heights from a 7-point camera fit to
  the UC aerial, rms 15 px, so +-1.5 m]. The hip at the SSE end is read from the Esri strip
  and the Qyd photo [seen, low confidence].
- Husky Oil Great Hall wing on the NW edge: 23 x 12 m, gabled standing-seam roof, ridge along
  the wing (29.9 deg), eave 7.6 m, ridge 11.5 m, gable triangles at both ends [seen UC aerial].
- Octagonal pyramid skylight over the round N entrance (centre 4.6, 22.0) [seen Esri + UC aerial].
- Square pyramid pavilion at the W corner (centre -27.5, 2.6) [seen Esri + UC aerial]. In
  reality this pavilion is lower than the ring; modelled on the common roof [inferred].

## Faces

- NW face (Great Hall wing, along University Court): white panel walls, tall windows at the
  ground storey [seen UC aerial]. Modelled as precast_punched_25 band 1.2-5.0 m.
- W / SW faces: white panels, tan base band ~1.2 m [seen UC + Qyd aerials, far].
- S face (towards the parking lot): white one-storey wall with a few windows and doors
  [seen Qyd aerial, very low resolution].
- E / NE faces (towards Craigie Hall and the service yard): [inferred] same white panels and
  tan base.
- Window layout on every face: [inferred]. Real walls are mostly blank white panels with few
  windows; long walls (> 12 m) get a punched-window band, short walls are plain.
- Ground slope / exposed basement: none seen in the aerials [inferred flat].
- Link to Craigie Hall on the E side: not modelled beyond the OSM footprint [inferred].

## Materials

- Walls: white precast/EIFS panels -> `stucco` x (0.97, 0.97, 0.95) [seen].
- Base band: tan stone/concrete -> `neutral` x (0.74, 0.68, 0.58) [seen, aerial].
- Hall roof: near-white standing seam -> `metal_seam` x 0.97 [seen]. Wing and pyramids:
  blue-grey standing seam -> `metal_seam` x (0.80, 0.83, 0.88) [seen].
- Flat roofs: `roof_gravel` [seen Esri].
