# Campus trees: species, sizes, sources

Stylised low-poly models made in code (`build_trees.py`); no images or meshes from these sources are stored, but for the bark.
On High a tree near the eye is grown branch by branch in the page (`viewer/src/map/ground/grown/`): its height, crown shape, trunk and
colours are read from the model here, so a change to a kind reaches both. How its branches fork and its leaves stand is in `habits.ts` there.
Heights, forms and colours come from the references below and general botanical descriptions of each species;
"H" is the modelled mature height, the viewer scales each tree by its `variants.json` range.

| Kind | Species | H (m) | Form used | Weight |
|---|---|---|---|---|
| `blue_spruce` | Colorado blue spruce, *Picea pungens* | 13 | broad dense cone to the ground, silvery blue-grey | 14 |
| `white_spruce` | white spruce, *Picea glauca* (native) | 15 | narrow cone, dark blue-green | 5 |
| `lodgepole_pine` | lodgepole pine, *Pinus contorta* var. *latifolia* (Alberta's tree) | 15 | long bare trunk, narrow crown on top | 0.3 |
| `scots_pine` | Scots pine, *Pinus sylvestris* | 13 | orange upper bark, flat irregular pads | 0.5 |
| `siberian_larch` | Siberian larch, *Larix sibirica* | 14 | airy cone, soft light green | 0.5 |
| `green_ash` | green ash, *Fraxinus pennsylvanica* | 12 | irregular rounded oval | 14 |
| `trembling_aspen` | trembling aspen, *Populus tremuloides* (native) | 13 | slim white trunk, narrow oval crown | 11 |
| `american_elm` | American elm, *Ulmus americana* (incl. Brandon elm) | 16 | vase: forked limbs, wide arching top | 9 |
| `balsam_poplar` | balsam / hybrid (Northwest) poplar, *Populus balsamifera* and hybrids | 18 | tall upright oval, dark glossy leaves | 7 |
| `columnar_aspen` | Swedish columnar aspen, *Populus tremula* 'Erecta' | 11 | ~2 m wide column | 4 |
| `schubert_chokecherry` | Schubert chokecherry, *Prunus virginiana* 'Schubert' | 7 | oval, purple-maroon summer leaves | 5 |
| `crabapple` | flowering crabapple, *Malus* hybrids | 5.5 | low round spreading, red fruit | 5 |
| `amur_maple` | Amur maple, *Acer ginnala* | 5 | multi-stem, rounded | 3 |
| `littleleaf_linden` | littleleaf linden, *Tilia cordata* | 10 | dense pyramidal oval, dark green | 3 |
| `mountain_ash` | European mountain ash, *Sorbus aucuparia* | 8 | upright oval, orange berry clusters | 3 |
| `bur_oak` | bur oak, *Quercus macrocarpa* | 11 | stout trunk, crooked limbs, broad crown | 2 |
| `magpie_spruce` | egg: white spruce with a black-billed magpie's domed stick nest | 15 | | 0.3 |
| `snag` | egg: dead standing tree (wildlife snag), woodpecker hole | 10 | | 0.5 |
| `plains_cottonwood` | egg: lone giant plains cottonwood, *Populus deltoides* (Bow / Elbow river valleys) | 24 | | 0.3 |

Weights of the conifers follow the City's 485 records on and around campus (data/city_trees.json: 338 blue and 114 white spruces, 11 larches,
21 pines, 1 cedar). Those of the broadleaf trees follow Calgary's public tree inventory (green ash leads by a wide margin, poplars and aspen next) and
the campus' native aspen stands.

## Bark

`bark.py` makes `viewer/src/map/ground/grown/bark.webp` (brightness and height, no colour) from three scans by Poly Haven, CC0:

- Bark Willow 02, Charlotte Baglioni: https://polyhaven.com/a/bark_willow_02 (ash, elm, oak, poplar, linden, cottonwood, the snag)
- Pine Bark, Dimitrios Savva: https://polyhaven.com/a/pine_bark (spruces, pines, larch)
- Sakura Bark, Charlotte Baglioni: https://polyhaven.com/a/sakura_bark (aspens, chokecherry, crabapple, maple, mountain ash)

## Where the trees stand

`scripts/fetch_trees.py` -> `data/trees.json`: one tree per crown top found in airborne LiDAR, sized by its measured
height; the viewer picks a kind of the same group (`"c"` conifer, `"b"` broadleaf) or the species named there.

- Natural Resources Canada, High Resolution Digital Elevation Model (HRDEM) 1 m mosaic, DSM and DTM from the
  LiDAR "Calgary West" 2020 project, Open Government Licence - Canada:
  https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995
- Building outlines and bridges masked out of the canopy: (c) OpenStreetMap contributors, ODbL.
- Conifer / broadleaf split, species, false hits and trees planted since 2020 (`data/tree_survey.json`): checked by
  eye in Google Street View (University of Calgary Geospatial 360 photospheres and Google street imagery, 2026);
  no imagery stored.

## References (consulted, not stored)

- City of Calgary, Top Tree Species for Calgary (species suited to Calgary, mature sizes, e.g. Schubert
  chokecherry 8 m x 5 m): https://www.calgary.ca/csps/parks/planning-and-operations/tree-management/top-tree-species-for-calgary.html
- City of Calgary, Caring for our urban forest: https://calgary.ca/trees
- saadiqm.com, "Calgary trees" (analysis of the City's public tree open data: Colorado spruce and green ash
  most common): https://saadiqm.com/2019/01/17/calgary-trees.html
- University of Calgary, Main Campus Grounds (thousands of trees, 50+ species):
  https://ucalgary.ca/facilities/buildings-grounds/grounds
- UCalgary News, "University's tree cloning program takes root" (campus aspen and spruce, *Populus tremuloides*):
  https://ucalgary.ca/news/universitys-tree-cloning-program-takes-root
- AASHE STARS, University of Calgary OP-10 grounds report (campus tree inventory, American elm):
  https://reports.aashe.org/institutions/university-of-calgary-ab/report/2018-12-13/OP/grounds/OP-10
- Government of Alberta, Shelterbelt Varieties for Alberta - Chokecherry (4-8 m, 5 m spread):
  https://www1.agric.gov.ab.ca/$department/deptdocs.nsf/all/agdex988
- University of Saskatchewan Gardening, Columnar Swedish aspen and Trembling aspen:
  https://gardening.usask.ca/articles-and-lists/articles-plant-descriptions/trees/columnar-swedish-aspen.php
