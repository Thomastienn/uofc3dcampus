# C-Train car sources

Kinds built by `build_ctrain.py` (geometry in `carbody.py`): `sd160` (Siemens SD160, Calgary series 5-8) and
`s200` (Siemens S200). `ctrain*.glb` is a copy of `sd160*.glb`, the most common car, for the viewer until it
reads `variants.json`.

## Fleet and weights (Dec 2026)

- SD160 series 5-7, cars 2201-2272 (72), and SD160NG series 8, cars 2301-2338 (38, one written off); S200 cars 2401-2469 (69): https://en.wikipedia.org/wiki/CTrain (rolling stock table)
- Series history, red/white "wave" livery from 2007 with series 5-7 repainted, S200 "The Mask" front: https://www.calgary.ca/green-line/green-line-news-and-resources/article-engine/jul-28-2023-green-line-brief-history-of-light-rail-vehicles-in-calgary.html
- 217 LRVs, 32 U2 left (retiring by 2028), the first of 40 newer Mask cars entering Red and Blue line service from June 2026: https://livewirecalgary.com/2026/06/23/new-calgary-transit-light-rail-vehicles-hit-the-tracks/
- Weights: `sd160` 109, `s200` 75 (69 plus an estimate of the newer cars in service). U2s are not modelled.

## Dimensions

- S200: 25.80 m over couplers, 2.654 m wide, 3.854 m with the pantograph locked down, floor 0.99 m, 1.8 m truck wheelbase, single articulated, three trucks, four doors per side; side elevation used for door, window, truck, roof-equipment and pantograph positions (scaled 47.5 px/m): https://assets.new.siemens.com/siemens/assets/api/uuid:0c656742-2ad7-4470-8237-61c9115cfc34/Calgary-S200-Data-Sheet_original.pdf
- SD160: 24.82 m over couplers, 2.654 m wide, 3.84 m pantograph locked down, floor 0.985 m, 1.8 m wheelbase, four doors per side; side elevation used the same way (51.5 px/m): https://assets.new.siemens.com/siemens/assets/api/uuid:dc79e8d9-d28c-4950-bbd1-23a8527bf6f3/Edmonton-SD160-Data-Sheet_original.pdf
- S200 cross-check (wheel 720 mm): https://carsandtrains.com/ctrain/s200/s200_tech.html

## Livery, cab shape, roof equipment (by eye)

- SD160 red/cream wave livery, tan skirt, red roof cap, cab front, Calgary's cab-end A/C units: Nicholas Blonski, https://commons.wikimedia.org/wiki/File:CT_SD160_refurb.jpg ; https://commons.wikimedia.org/wiki/File:CT2242.jpg ; https://commons.wikimedia.org/wiki/File:Calgary_Transit_SD160_2.jpg ; https://commons.wikimedia.org/wiki/File:Calgary_AB_CTrain_Red-Line_City-Hall-Station_2022-09-23_(7).jpg
- SD160NG series 8 front: https://commons.wikimedia.org/wiki/File:Calgary_Transit_Siemens_SD160NG_2309.jpg
- SD160 side and roof layout (older livery): Nicholas Blonski, https://commons.wikimedia.org/wiki/File:CT_SD160.jpg
- S200 red hood, black mask, red/white/silver sides, door glazing: https://commons.wikimedia.org/wiki/File:Calgary_S200.jpg ; https://commons.wikimedia.org/wiki/File:S200_CTrain_leaving_City_Hall_Station.jpg ; https://commons.wikimedia.org/wiki/File:CTrain_S200_at_Chinook_Station.jpg

Reference photos and datasheets were viewed and measured only. They were never stored in the repo and were
deleted after the model was done. No photo pixels are in the model. Logos, fleet numbers and lettering are left out.
