# STR_BRENTWOOD_BUS reference pack (Brentwood station bus loop)

World metres as the viewer: x = (lon + 114.13) * 69859.6, z = -(lat - 51.078) * 111195.1. Photos were viewed only; none is stored here.

## Sources

- **City aerial**, Sep 16-18 2026 (City of Calgary / EagleView, `Pictometry_Calgary_Web_2026`, zoom 20-21, 5-9 cm a pixel): every plan
  position, read at the foot of each object. Heights from shadows: 1.13 m of shadow per metre (sun about 41 degrees up).
- **Flickr, Transit Apologist (jk-yyc)**: 55661898885 (Jan 2025), 55351015597 (Nov 2025), 55396057919 (Jan 2026), 55396269610 (Jan 2026),
  55412860202 (Feb 2026), 55648784567 (Oct 2026), at https://www.flickr.com/photos/jk-yyc/<id>/: the island from the bridge, the lift tower.
- **Google Street View, Jul 2026**, from Crowchild Trail: panos JsjoTtA1LgxpLpEiSWQGFQ, A4IhYUnUycoeJHuNCve5_g, SgBjb1JRrN0N211AkAyhfw.
- **Google Street View from the car park lane** (panos cj8LUbvt2YmhsND4HYRcdg, oYVh2edECfckPAhTOP7KgA, qNFuO_BR-odGFI56tSxO1w): taken before
  the train canopy was rebuilt, date not read. Used for looks that the 2026 pictures confirm.
- **OpenStreetMap** (ODbL): way/275853548 (island), way/275854079 (kerb-side platform), way/1353419467 (blue shelter), way/4651974 (loop),
  stop nodes for numbers and routes. The aerial agrees with both platform outlines within 0.3 m.

## Items

| Item | Basis |
|---|---|
| Island and kerb-side platform outlines | [OSM, seen aerial] |
| Kerb 0.15 m | [inferred] usual height; a step shows in every photo |
| Grey concrete island, tan kerb-side walk | [seen Flickr 2026, Street View] |
| Shelter 1, 5.8 x 1.7 m, nearly flat glass roof, 2.5 m | [seen aerial, Street View] |
| Shelters 2 and 3, 5.6 and 8.5 x 2.8 m, arched green glass roof with pale ribs | [seen aerial, Flickr 2025-2026, Street View Jul 2026]; crown 3.05 m [inferred] |
| Benches in the shelters | [seen]; their number and layout [inferred] |
| Blue-framed kerb-side shelter, 8.5 x 2.1 m | [seen aerial, Street View both ways]; doorways [inferred] |
| Twin black lamps, 8.2 m, four on the island | [seen, height from shadow] |
| Single brown lamps, 9.5 m, five on the kerb side | [seen, height from shadow] |
| Domed concrete bollards | [seen]; about half placed one by one off the aerial, the straight run between at its 4.2 m spacing [inferred] |
| Concrete benches (2), blue boxes, bins, red and blue news boxes | [seen aerial, Flickr Jan 2025, Street View Jul 2026] |
| Pillar with a dark lit header and a map, 3.3 m | [seen Flickr 2025, Street View Jul 2026]; the map is a few strokes, not the real one |
| White timetable cabinet by the second lamp | [seen aerial, Street View car park lane] |
| White-over-red parking lane signs | [seen Street View car park lane], posts [seen aerial]; wording left out |
| Chain-link fence, 1.5 m | [seen Street View Jul 2026, aerial]; mesh left out |

Stop posts: `models/_props/props_transit.py` (stop_post), placed by `viewer/src/map/ground/outdoor.ts` POSTS. Height 3.95 m from shadows; route
numbers from OSM; which way the plates face (160 degrees) worked out from how narrow they look in two panos [inferred].

## Left out

- Clear shelter panes: the shared material is opaque, and opaque panes would hide the benches.
- Street trees in the kerb-side walk and their grates [seen], adverts on benches, the crosswalk paint (drawn with the roads).
- Ticket machines and bus-only signs: no picture shows any in the loop.
