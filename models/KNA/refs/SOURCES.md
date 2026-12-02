# KNA reference sources

## Committable photos (free licence)

| File | URL | Author | Licence |
|---|---|---|---|
| ref1_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd (Wikimedia Commons) | CC BY 2.5 |

ref1_aerial.jpg is a 460 x 300 px crop at +310+640 of the 2235 x 1614 original, scaled to 768 px wide. No other changes.

## View only (gitignored, `view_only/`)

| File | URL | Author | Licence |
|---|---|---|---|
| esri_kna.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox 180 x 180 m around the centroid, imageSR 3857) | Esri, Maxar and contributors | View only |
| vo_uc_landmarks.jpg | https://ucalgary.ca/facilities/buildings-grounds/buildings/kinesiology-complex (Landmarks_011A6462_F.jpg) | University of Calgary | All rights reserved |
| vo_al_sign.jpg, vo_al_bike1.jpg, vo_al_bike2.jpg | https://active-living.ucalgary.ca/about-us/maps-and-parking | University of Calgary | All rights reserved |
| vo_news_hero.jpg, vo_news_004.jpg, vo_news_1986aerial.jpg | https://ucalgary.ca/news/newly-dubbed-dr-roger-jackson-kinesiology-complex-honours-legacy-visionary | University of Calgary | All rights reserved |
| vo_al_aquatic.jpg | https://active-living.ucalgary.ca/facilities/aquatic-centre | University of Calgary | All rights reserved |
| vo_tfkb_ext1.jpg, vo_tfkb_ext2.png, vo_tfkb_hero.jpg | https://kinesiology.ucalgary.ca/about/taylor-family-kinesiology-building | University of Calgary | All rights reserved (not KNA) |
| vo_cana_vert.jpg | https://cana.ca/news-details/University-of-Calgary-Kinesiology-Vertical-Expansion | CANA | All rights reserved (not KNA) |
| wm_UofC-Aerial.JPG | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG (original of ref1) | Qyd | CC BY 2.5 |
| wm_Olympic_Oval_Aerial_1.jpg, wm_U_of_C_basketball_courts_and_Olympic_Oval.JPG | Commons (same names) | Qyd; Shahroze Raza | CC BY 2.5; PD (no KNA in view) |
| Google satellite tiles (not stored) | https://mt1.google.com/vt/lyrs=s (zoom 21) | Google and imagery providers | View only (entrance vault bays) |

## Map data

- Footprint: OpenStreetMap relation/18112238 (outer way/539325877, inner courtyard way/1320026143),
  © OpenStreetMap contributors, ODbL.
- Gym boxes: OpenStreetMap building:part way/749349006 (Red Gym) and way/749349007 (Gold Gym), ODbL.
- Floor plans: UCalgary wayfinding maps in `data/KNA.json` (© University of Calgary). Only the derived
  outline plots in `../refpack/plans/` are committed.
- Heights: City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
  struct_id 1557095, Open Government Licence - City of Calgary. Ground and rooftop elevations only.
