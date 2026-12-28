# Room furnishing: references

How rooms are furnished from their Astra room type and capacity. Photos and scraped pages stay local
(`local/refs/rooms/`, git-excluded); this note keeps the sources and the findings. All sizes and colours are
estimates from photos, not measurements. Furniture models and their colours: `models/_interior/REFERENCE.md`.

## Sources

| What | URL | Local copy |
|---|---|---|
| Room types and capacities (Astra room list export, UCalgary SSO) | <https://ca.aaiscloud.com/UCalgary/resources/RoomList.aspx> | `local/astra/` |
| Classroom Search Tool: 256 main-campus general assignment rooms, desk/chair/lectern attributes, photos | <https://ucalgary.ca/student-services/calendar-scheduling/general-assignment-rooms/classroom-search-tool> | `local/refs/rooms/gar/` (rooms.json, photos/, LAYOUTS.md) |
| Furniture definitions with photos (desk and chair types) | <https://ucalgary.ca/student-services/calendar-scheduling/general-assignment-rooms/definitions> | `local/refs/rooms/gar/defs/` |

Credit: University of Calgary, Calendar and Scheduling Services (Classroom Search Tool photos). Retrieved 2026-12-05.

## Classrooms

Findings from the Classroom Search Tool photos (about 50 rooms viewed; full notes in `local/refs/rooms/gar/LAYOUTS.md`).

Data caveats:
- The desk type attribute is sometimes wrong (EDC 384 and SA 121 are listed as exam tables but have 2-seat training
  tables). The photos win.
- Seats per desk (capacity / desk count): about 2 for combination movable, 1 for exam and tablet arm, 6-7 for fixed
  continuous rows.
- MS 205 is listed with fixed tablet arms, and one photo shows them; two others show rows of loose tables. The tables do not
  fit between the walking lines from its three doors, so it keeps the chairs.

What each room looks like: all 256 rooms were gone through on 2026-12-28, photo by photo, for the kind and colour of each wall,
the floor, the ceiling, the lamps, the boards, the tables and the chairs, and where the doors and windows are as seen from the
seats. 249 are in `data/interiors/looks/<CODE>.json` (`scripts/room_looks.py` says what each field means and checks them), each
with the photos it was read from and whether the reading is sure. Colours are judged by eye, with the lamps' tint taken out.
Left out, as no plan has a room of that number: EDC 170D, 171, 172 and 179, PF 2216 and 2275, SS 113, 115 and 117.

Shared pieces:
- Training table 1.5 x 0.6 x 0.74 (2 seats; 1.8 for 3), light top on grey T-legs. Exam table 0.75 x 0.5, 1 seat.
- Stacking or caster chair, seat 0.46, back to about 0.85.
- Podium 1.0-1.2 x 0.7 x about 1.0, at a FRONT CORNER beside the screen, angled 20-45 deg to the class; rarely centred.
- Screen centred on the front wall, 2.4-3.0 wide, bottom at about 1.0. Boards 1.2 tall, bottom 0.9, filling the front
  wall either side of the screen; older rooms have blackboards and more boards on the side walls.

Where the front is:
1. Tiered room: the low end.
2. The wall with the boards and screen; no door in its middle (a door at a front corner is common).
3. Perpendicular to the window wall in most rooms, so daylight comes from the side.
4. Narrow rooms (aspect above about 1.4): a short wall. Wide rooms: the wall giving a viewing depth under about 12 m.
5. Keep 2.0-3.0 m clear in front of the first row (3-5 m in lecture theatres).

Layouts by room type and desk type:

| Type + desks (rooms) | Layout | Spacing |
|---|---|---|
| Classroom, combination movable (122) | rows of 2-4 training tables end to end, 2 chairs per 1.5 m table; variants: centre aisle blocks, U or hollow square (older), face-to-face pods with a wall display (newest) | row pitch 1.35-1.5, aisles 0.9-1.2, last row 0.6-1.0 off the back wall |
| Classroom, examination table (9) | single tables in rows, often in groups of 3 side by side | row pitch about 1.2, aisles 0.8-1.0 |
| Classroom, fixed continuous table (46, 33 tiered) | long counters with a modesty panel, straight, chevron or concentric arcs; swing-out fixed seats or caster chairs | counter 0.45-0.5 deep, seats 0.6-0.65 apart, tier tread 1.0-1.2, riser 0.15-0.2 |
| Classroom / theatre, fixed tablet arm (7) | fixed seats with fold-up tablets, flat (ST 132) or steep tiers (AD 140) | seats 0.55-0.6 apart, row pitch 0.85-0.95 |
| Classroom, stand-up desk (1, SH 117) | round high tables in pods with tall stools, each pod with a wall display | no real front |
| Seminar, combination movable (26) | small rows, one boardroom block of 2-3 tables, or a U opening to the board | 0.9 chair-to-wall; podium in 8 of 26 |
| Seminar fixed table (4), conference (6) | one boardroom table 1.2-1.5 x 4-7 with chairs all round, or a U / hollow square of training tables | front = end wall with the TV or screen |
| Lecture theatre, tablet arm (17, tiered) | straight or gently arced rows split by 1-2 aisles; flat pit 3-6 m deep with podium and boards | riser 0.15-0.30, steeper at the back |
| Lecture theatre, fixed continuous table (16, tiered) | straight counter rows, centre or side aisles; wide flat pit | tread 1.0-1.2, riser 0.15-0.2 |

Colours: renovated rooms have light grey or white tables, black or accent chairs (orange-red, red, sage, teal) and
carpet tile; older rooms have wood-grain or mottled grey tables, navy, burgundy or orange chairs, blackboards and beige
vinyl tile. Lecture theatres often have maple wall panels.

## Labs

Photos are in `local/refs/rooms/{lab,wet_lab,computer_lab,multimedia_lab}/`; recipes and colours are in the
`NOTES.md` file in each folder. Retrieved 2026-12-05. Models: `models/_interior/labs/` (REFERENCE.md section 14).

| Shows | URL | Credit |
|---|---|---|
| ABB undergraduate power lab (Schulich), wide view and benches | <https://ucalgary.ca/news/schulich-lab-gets-upgrade-abb-canada-donation> | Dina Gizatulina / University of Calgary (UToday, Feb 2026) |
| Older power lab, green steel bench | <https://schulich.ucalgary.ca/electrical-software/research/research-facilities> | University of Calgary, Schulich |
| EEEL chemistry labs (EEEL 221): islands, end sinks, snorkels, fume hoods, yellow drawers | <https://www.archdaily.com/356805/energy-environment-experiential-learning-perkins-will> | (c) Tom Arban via ArchDaily; architects DIALOG + Perkins&Will |
| EEEL lab through the corridor glass | <https://www.constructioncanada.net/wp-content/uploads/2015/12/EEEL_UofC-2.jpg> | University of Calgary, via Construction Canada |
| IAML main lab AB 659: benches, iMacs with hoods, MIDI keyboards | <https://wpsites.ucalgary.ca/iaml/facilities/> | University of Calgary, Integrated Arts Media Labs |
| Sonic Arts Lab mixing console (low value) | <https://arts.ucalgary.ca/sites/default/files/styles/ucws_image_desktop/public/2019-08/scpa-about-facilities-sonic-arts-lab_0.jpg?itok=UOXf70eM> | University of Calgary, SCPA |
| GENERIC computer lab (Carleton U) | <https://commons.wikimedia.org/wiki/File:Arthur_Kroeger_College_Lab_Carleton.jpg> | Chamott50, CC BY-SA 4.0, Wikimedia Commons |

| Type (main-campus rooms, caps) | Layout | Counts |
|---|---|---|
| LAB (144, mostly cap 20-40) | dry/engineering: 1.8 x 0.9 benches in pairs, students on both outer sides, rows along the long axis; equipment stations on 2-3 walls; screen on the short front wall. Labs used for chemistry or biology (BI, CCIT, EEEL) use the wet-lab layout without hoods | pairs = ceil(cap / 4); aisle 1.2-1.5 between pairs, 1.0 to wall stations |
| WET LAB (35, cap 24-43) | 4 m islands perpendicular to the front wall, worked from both sides; fume hoods and glass-fronted cabinets on the back wall; snorkels over the islands | islands = ceil(cap / 8); stools = cap; hoods about cap / 6 (at least 2); aisle 1.5-1.8 |
| COMPUTER LAB (70, cap 10-156) | rows of 2-station desks facing the front wall, sometimes back to back as islands; instructor desk and screen at the front | desks = ceil(cap / 2); row pitch 1.8; side aisles 1.0, centre aisle 1.2 when more than 8 per row; big rooms 2-3 blocks |
| MULTIMEDIA LAB (AB 611 / 655 / 659, cap 10-22) | continuous 0.9-deep benches in rows facing the screen plus wall runs; iMac (often hooded) and MIDI keyboard per station | stations = cap; row pitch about 2.0 |

Gaps:
- INSTRUCTIONAL LAB: no reference found; reuse the LAB recipe.
- No UCalgary photo of a general computer lab (ENA, ENC, ENE, SS 018); the desk is based on the generic Carleton photo
  and IAML.
- Older BI/ES wet labs are not photographed; they likely have darker (black epoxy `#2B2B2D`) finishes.

## Studios

Photos are in `local/refs/rooms/{studio_music,studio_dance,art_studio,design_studio}/`, with a `NOTES.md` file in
each folder. Retrieved 2026-12-05. Models: `models/_interior/studios/` (REFERENCE.md section 15).

| Shows | URL | Credit |
|---|---|---|
| Dance rooms strip: EDU 067 (Astra EDC 67), CHE 011, CHC 002 | <https://arts.ucalgary.ca/creative-performing-arts/current-students/undergraduate-music/room-bookings> | University of Calgary, SCPA |
| Art Building painting studio, 360-degree panorama | <https://arts.ucalgary.ca/node/817> | University of Calgary, Department of Art & Art History |
| Drama scene/prop shop (captioned "Set design studio") | <https://arts.ucalgary.ca/sites/default/files/styles/ucws_hero_cta_large_desktop/public/2023-07/20130904_UC_Arts_Portraits_0460_EDIT.JPG?h=011d2056&itok=eCg40F_n> | University of Calgary, SCPA |
| GENERIC piano practice room, jazz ensemble room, vocal arts room | <https://umanitoba.ca/music/facilities> | University of Manitoba, Desautels Faculty of Music |
| GENERIC grand and upright practice rooms | <https://music.utoronto.ca/student-resources/student-spaces/practice-rooms> | University of Toronto, Faculty of Music |

UCalgary music room facts (SCPA room-bookings page, music handbook): CHF 001 cap 20 with a grand; CHF 007 band room
cap 75 with a grand; CHF 202 choral room cap 75 with a grand; CHF 210 cap 20 with 2 grands; CHE 215 has a practice
organ and a grand. Craigie Hall F has 19 practice rooms; 6 of them (CHF 116/120/124/128/132/136) have grands.
Dance capacities: EDU 067 = 22, CHE 011 = 22, CHC 002 = 30, CHD 520 = 12.

| Type (rooms) | Layout | Counts |
|---|---|---|
| STUDIO, music practice (cap 2-4) | 1 upright or 1 grand along a wall, bench, stand, acoustic panels; grand rooms may hold 2 grands side by side | 1 stand per player |
| STUDIO, music ensemble (cap 8-24) | 1-2 grands in a corner; chairs in 1-2 arcs facing the teacher | chairs = cap; stands = ceil(cap / 2) |
| STUDIO, band / choral (CHF 007, CHF 202, cap 50-75) | chairs in 3-4 concentric arcs (radius 3-7 m) on risers facing a podium; grand beside the podium; percussion at the back | chairs = cap |
| STUDIO, dance (CHC 02, CHD 520/524/530, CHE 11, EDC 67, KNA 163/170) | open sprung or marley floor; mirror along one long wall (bottom 0.3, 2.0-2.2 tall); barres at 0.85 and 1.05 on the mirror wall and often a second wall; upright piano in a corner (CHE 011) | about 4-5 m2 per dancer; barre length about 0.9 m per dancer |
| ART STUDIO (14, all in AB) | painting/drawing: easels in loose rows or a ring around a model stand; senior studios: 3-sided cubicles of 2.4 m partitions, each with a table and easel; other studios: 2-4 large worktables | easels = cap (2.5-3 m2 each); worktables about cap / 4 |
| DESIGN STUDIO (CHD 11, cap 20) | guess: drafting tables in rows (4 x 5, row pitch 1.6), layout tables at the back, shelving and a pin-up wall | 1 drafting table and stool per student |

Gaps:
- Drama black-box STUDIO: no reference found.
- Music studio references are generic (U Manitoba, U Toronto), not UCalgary; no photo of the Craigie Hall F rooms.
- No photo of the KNA 163/170 or CHD 520/524/530 dance rooms.
- DESIGN STUDIO CHD 11 is not photographed; the only photo shows the scene shop. The drafting table is guessed.
- Art studios other than painting (printmaking, sculpture, photography) have no usable room photo.
