# MTH (Mathison Hall) photo sources

Committable photos (free licences): none found. Searched Wikimedia Commons (file search for
"Mathison Hall", "Haskayne"; Category:University of Calgary, Category:Buildings of the
University of Calgary, Category:Scurfield Hall), the 2022 CC BY 2.0 UCalgary set on Commons
(shows EEEL and others, not MTH), KartaView (API 2.0 photo search, 400 m around the centroid:
346 frames, all shot 2016-2018, before construction) and the web (UCalgary, architect,
engineer and press pages). File:UofC-Aerial.JPG (Qyd) predates the building (opened January
2023), so it cannot show it.

Footprint: OpenStreetMap way/990520245 (Mathison Hall), © OpenStreetMap contributors, ODbL.
Floor plans: `data/MTH.json` + `data/images/` rasters, © University of Calgary. They are not
placed in `data/layout.json`, so only the OSM outline plot is committed.
Scurfield Hall footprint check: City of Calgary Open Data, "3D Buildings - Citywide"
(https://data.calgary.ca/resource/cchr-krqg.json), struct_id 1371897, Open Government Licence -
City of Calgary. The dataset has no Mathison Hall structure.

View only (`view_only/`, gitignored, never committed; all rights reserved unless noted;
`vo_*.jpg` are 768 px copies of the files below):

| File | URL | Shows |
|---|---|---|
| dsai_East-Exterior-2.jpg | https://dsai.ca/wp-content/uploads/Mathison-Hall-Haskayne-School-of-Business-Calgary-East-Exterior-2.jpg (page https://dsai.ca/projects/mathison-hall-haskayne-school-of-business) | E long face, frontal: dark glass box with vertical fins over a glazed colonnade, white round columns, timber soffit |
| dsai_southeast-exterior-dusk.jpg | https://dsai.ca/wp-content/uploads/Mathison-Hall-Haskayne-School-of-Business-Calgary-southeast-exterior-dusk.jpg | S and E faces from the SE: terracotta sign tower, S curtain wall, SE overhang, E colonnade; used for cmp_vo_se |
| dsai_west-exterior.jpg | https://dsai.ca/wp-content/uploads/Mathison-Hall-Haskayne-School-of-Business-Calgary-west-exterior.jpg | W face, frontal, winter: gold fins, recessed dark glazing at the bottom, NW terracotta block, rooftop box, SH at left; used for cmp_vo_w |
| dsai_west-exterior-detail.jpg | https://dsai.ca/wp-content/uploads/Mathison-Hall-Haskayne-School-of-Business-Calgary-west-exterior-detail.jpg | W gold ribbed angled fins, close up |
| cc_TM_MathisonHall.-1.jpg | https://www.constructioncanada.net/wp-content/uploads/2025/03/TM_MathisonHall.-1.jpg (article https://constructioncanada.net/?p=109794) | S face, frontal: glazed strip, terracotta tower, 4-storey curtain wall, cantilevered box on one column, plinth |
| cc_TM_MathisonHall.-F.jpg | https://www.constructioncanada.net/wp-content/uploads/2025/03/TM_MathisonHall.-F.jpg | E face, frontal at dusk: 9 m column bays; used for cmp_vo_e |
| cc_tM_MathisonHall.-2.jpg, cc_tM_MathisonHall.-3.jpg | same folder | Interiors (not used) |
| uc_facilities_hero.jpg | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/styles/ucws_hero_cta_desktop/public/2023-04/230419_Mathison_Hall.jpg | S and E faces from the SE, daylight |
| uc_construction_2021.jpg | https://ucalgary.ca/news/sites/default/files/styles/ucws_hero_cta_large_desktop/public/2021-09/210909_Mathison-Hall-Construction-003_1.jpg | W side under construction (Sept 2021) |
| uc_features_hero.jpg, uc_home_hero.jpg, uc_open_003.jpg, uc_open_021.jpg | haskayne.ucalgary.ca / ucalgary.ca news hero images (2022-12 MH_Features, 2023-01 Mathison_Hall_Home, 2023-01 Mathison-Hall_3000px-003 / -021) | Interiors (not used) |
| sa_banner04.jpg | https://www.smithandandersen.com/sites/default/files/styles/1280px_wide/public/2023-04/UofCMathison_BannerSize-04_2270x1335.jpg | E face at dusk (engineer's page) |
| muda.pdf, muda-1.jpg | https://calgary.ca/content/dam/www/muda/pdf/Green%20and%20Resilient%20-%20WINNER%20-%20Mathison%20Hall.pdf | Mayor's Urban Design Award text (no photos, not used) |
| esri_180m.jpg | https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/export (bbox 180 m square on the centroid, bboxSR/imageSR 3857, 1200 px) | Roof: 5 sawtooth monitors, NW rooftop units, link to SH; Esri, Maxar, Earthstar Geographics |

2026 view-only Street View set (12 shots, gitignored, `refs/view_only/SHOTS.md` in the main checkout): UC Geospatial, (c) Google. Commons re-checked:
only File:Haskayne School of Business 1.jpg / 2.jpg (Thivierr, CC BY-SA 3.0) and UofC Haskayne 2.png (SupaDawg, CC BY-SA 3.0), all pre-MTH Scurfield Hall:
not copied. Free photos committed: none.
City of Calgary / EagleView aerial, 16-18 Sep 2026, 0.094 m/px (Pictometry_Calgary_Web_2026 tile service, see `scripts/count_parked.py`), view-only:
roof, monitors, wells, stacks. Crop kept outside git in the main checkout, `local/remodel/aerial_2026/MTH.jpg`.
