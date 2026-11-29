# RC reference pack

Rozsa Centre, University of Calgary, 206 University Court NW (opened 1997). Architect: Culham
Pedersen Valentine. Contractor: Stuart Olson. Music performance and teaching building:
Eckhardt-Gramatté Hall (383 seats, with a balcony), Husky Oil Great Hall, Evans Room.

Marks: **[seen]** = visible in a listed photo (aerials, plus KartaView street frames of the W side). **[plan]** = read from the
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4976661
(51.0764773, -114.131518). z = 0 is floor 01 (ground).

## Photos

See `../refs/SOURCES.md`. Committable: ref1_qyd_aerial.jpg (Qyd, CC BY 2.5, winter aerial from
the S/SSW, low resolution); ref2_kv_229548021.jpg (KartaView, CC BY-SA 4.0, street frame from the
road SW of the building: W pavilion, Great Hall gable). View only: vo1_uc_aerial.jpg (UCalgary
oblique aerial from the W, the main source for massing), KartaView frames kv/ (W and NW side).
No ground photo of the E/NE (service yard, Craigie Hall side) or S (parking) faces was found.

## Heights (City of Calgary "3D Buildings - Citywide", struct_id 1557108)

- One structure covers the whole OSM footprint. Ground 1107.30 m (S tip, near (6, -44)) to
  1109.19 m (NE edge, near (13, 15)); rooftop 1125.55 m, located exactly at the NNW end of the
  modelled hall ridge (-3.4, 0.0). Floor 01 taken at the N entrance grade (~1109.1 m), so the hall
  ridge is 16.4 m (was 17.0) [City 3D].
- Grade falls ~1.9 m to the S: walls start at z = -2.0 so the S side does not float [City 3D].

## Plans and placement

- Floor 01 outline vs OSM IoU 0.924: placement fine; the model uses the OSM footprint [plan].
- Floor B1 (z -4..0) is the hall floor (stalls) plus stage/backstage; it is fully below ground
  in the aerials, so it is not modelled. Its rotated rectangle gives the hall walls' axis
  (-60.3 deg) and the stalls' width [plan].
- Floor 02 is only the U-shaped hall balcony (96 m2). Its sheet is a small crop; it sits ~5 m
  off the B1 hall axis (IoU 0.03 with OSM). Interior only, ignored.

## Massing

- One/two-storey ring on the whole OSM footprint, flat gravel roofs with white coping,
  parapet top 7.0 m [seen roof; height 7.0 checked in KartaView ref2, +-0.7 m].
- Concert hall box rising out of the ring: 38 x 21 m rectangle centred (4.0, -13.0), long axis
  -60.3 deg (NNW-SSE), white walls 6.4-10.4 m, light standing-seam metal roof hipped at both
  ends (hip depth 4 m), ridge 16.4 m [ridge City 3D; eave 10.4 m from a joint camera + height fit
  to the UC aerial with the ridge held, 7 points, rms 10 px; was 11.0]. The hip at the SSE end is read from the Esri strip
  and the Qyd photo [seen, low confidence].
- Husky Oil Great Hall wing on the NW edge: 23 x 12 m, gabled standing-seam roof, ridge along
  the wing (29.9 deg), eave 7.6 m, ridge 11.5 m, gable triangles at both ends [seen UC aerial].
- Octagonal pyramid skylight over the round N entrance (centre 4.6, 22.0), apex 10.2 m
  [seen Esri + UC aerial; apex from the aerial fit].
- Square W pavilion (centre -27.5, 2.6, 7.6 m square on the wing axis): a white cube standing
  ~1 m above the ring parapet (top 8.0 m), standing-seam pyramid, apex 10.4 m [seen KartaView
  ref2 + UC aerial fit; was a pyramid on the common roof, apex 9.6]. Ratio apex rise / wall in
  ref2 is 0.3, consistent with these heights.
- Ring parapet top 7.0 m: the walls either side of the pavilion in ref2 read ~6.5-7 m against
  the 8 m pavilion [seen, +-0.7 m].

## Faces

- NW / W / SW faces (Great Hall wing and pavilion, along the road): near-blank white panels
  with horizontal reveals, tan/stone base ~1 m, only a few tall narrow windows [seen KartaView
  frames + UC aerial]. Modelled plain (stucco over the tan base); walls facing W (normal x
  < -0.3) no longer get the punched-window band.
- S face (towards the parking lot): white one-storey wall with a few windows and doors
  [seen Qyd aerial, very low resolution].
- E / NE faces (towards Craigie Hall and the service yard): [inferred] same white panels and
  tan base.
- Window layout on the S, E and NE faces: [inferred]. Long walls (> 12 m) not facing W get a
  punched-window band (the UC aerial shows a row of small windows on the S block).
- Ground slope: 1.9 m fall to the S [City 3D]; no exposed basement storey seen [inferred].
- Link to Craigie Hall on the E side: not modelled beyond the OSM footprint [inferred].

## Materials

- Walls: white precast/EIFS panels -> `stucco` x (0.97, 0.97, 0.95) [seen].
- Base band: tan stone/concrete -> `neutral` x (0.74, 0.68, 0.58) [seen, aerial].
- Hall roof: near-white standing seam -> `metal_seam` x 0.97 [seen]. Wing and pyramids:
  blue-grey standing seam -> `metal_seam` x (0.80, 0.83, 0.88) [seen].
- Flat roofs: `roof_gravel` [seen Esri].
