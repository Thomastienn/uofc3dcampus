# C-Train car sources

Kinds built by `build_ctrain.py` (shell in `carbody.py`, trucks and roof gear in `gear.py`): `sd160` (Siemens SD160, Calgary series 5-8) and
`s200` (Siemens S200). `ctrain*.glb` is a copy of `sd160*.glb`, the most common car, for the viewer until it
reads `variants.json`.

## Fleet and weights (Dec 2026)

- SD160 series 5-7, cars 2201-2272 (72), and SD160NG series 8, cars 2301-2338 (38, one written off); S200 cars 2401-2469 (69): https://en.wikipedia.org/wiki/CTrain (rolling stock table)
- Series history, red/white "wave" livery from 2007 with series 5-7 repainted, S200 "The Mask" front: https://www.calgary.ca/green-line/green-line-news-and-resources/article-engine/jul-28-2023-green-line-brief-history-of-light-rail-vehicles-in-calgary.html
- 217 LRVs, 32 U2 left (retiring by 2028), the first of 40 newer Mask cars entering Red and Blue line service from June 2026: https://livewirecalgary.com/2026/06/23/new-calgary-transit-light-rail-vehicles-hit-the-tracks/
- Weights: `sd160` 109, `s200` 75 (69 plus an estimate of the newer cars in service). U2s are not modelled.

## Dimensions

- S200: 25.80 m over couplers, 2.654 m wide, 3.854 m with the pantograph locked down, floor 0.99 m, 1.8 m truck wheelbase, single articulated, three trucks, four doors per side; side elevation used for door, window, truck, roof-equipment and pantograph positions (scaled to the coupler length): https://assets.new.siemens.com/siemens/assets/api/uuid:0c656742-2ad7-4470-8237-61c9115cfc34/Calgary-S200-Data-Sheet_original.pdf
- SD160: 24.82 m over couplers, 2.654 m wide, 3.84 m pantograph locked down, floor 0.985 m, 1.8 m wheelbase, four doors per side; side elevation used the same way (scaled to the coupler length): https://assets.new.siemens.com/siemens/assets/api/uuid:dc79e8d9-d28c-4950-bbd1-23a8527bf6f3/Edmonton-SD160-Data-Sheet_original.pdf
- S200 cross-check (wheel 720 mm): https://carsandtrains.com/ctrain/s200/s200_tech.html

## Contact wire and pantograph

- The pantograph head's top is 5.0 m above top of rail (`WIRE` in `gear.py`), the same as `CONTACT` in `viewer/src/map/ground/rail/line.ts`: change both together. [inferred: chosen height; no source gives the wire height at these stations. The datasheets allow 3.85 to 7.01 m.]
- Arm lengths 1.45 m and 2.26 m, knee towards +X, off the Siemens elevations. [seen datasheet]

## Livery, cab, roof, lettering (by eye, seen 2026-12-23)

- SD160 series 5-7 refurbished: cream body, red wave over tan, V dip on the front, lamps, ribbed bumper, sign, camera pods, "Calgary Transit" (front and roof edge), "www.calgarytransit.com", number 2205: Nicholas Blonski, 2019, https://commons.wikimedia.org/wiki/File:CT_SD160_refurb.jpg [seen]
- SD160 number 2204 on the Red Line, raised pantograph, 2022-09-23: https://commons.wikimedia.org/wiki/File:Calgary_AB_CTrain_Red-Line_City-Hall-Station_2022-09-23_(7).jpg [seen]
- SD160 side: wave, rounded windows with gaskets, narrow door windows, door buttons, heater grilles, step recesses, maple leaf on a window, pale articulation cover, 2022-09-26: https://commons.wikimedia.org/wiki/File:Calgary_AB_CTrain_Downtown_City-Hall-Station_2022-09-26_(10).jpg [seen]
- S200 front: 2417 (LED head lamps, LED bars on the corner pillars, sign, ribbed bumper, coupler), City Hall 2022-09-23, https://commons.wikimedia.org/wiki/File:Calgary_AB_CTrain_Red-Line_City-Hall-Station_2022-09-23_(9).jpg ; 2403, https://commons.wikimedia.org/wiki/File:Calgary_S200.jpg ; 2413, https://commons.wikimedia.org/wiki/File:S200_CTrain_leaving_City_Hall_Station.jpg [seen]
- S200 side and roof edge (white next to the cabs, "Calgary", "calgarytransit.com", bright door edges, red door buttons, maple leaf): 2448, 2022-09-21, https://commons.wikimedia.org/wiki/File:Calgary_AB_CTrain_Blue-Line_Sunalta-Station_2022-09-21_(6).jpg [seen]
- Sign text "RED LINE" with a red tile: the cars show "BLUE LINE" or the terminus; the line's name is right for both directions, as one model serves both. [inferred]
- Head lamps lit at +X (the way a train runs), red lamps at -X. [inferred]
- Heights of the livery curves, truck side frames, hoses and coupler details are by eye. [inferred]
- SD160NG (series 8, sign inside the windscreen) is drawn as the series 5-7 car. Adverts on the photographed cars are left out.

Reference photos and datasheets were viewed and measured only; they are not in the repo. No photo pixels are in the model.
