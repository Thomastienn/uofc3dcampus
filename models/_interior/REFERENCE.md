# Interior props: reference spec

Generic low-poly interior props for the campus viewer (three.js, made in Blender).
Budget is 1-2k triangles per prop. All props share one trim atlas material.
Units are metres, Z-up in Blender, origin at the floor in the centre of the opening/footprint.

Spec sources:
- **[P] photo**: measured or eyeballed from real UCalgary interior photos.
- **[U] UCalgary standard**: from the UCalgary Design Standards PDFs (2023-2026).
- **[C] code default**: National Building Code (Alberta Edition), CSA, or common practice.

Hex values are approximate, picked from photos under mixed lighting. Tune them in the viewer.

## Common palette

| Name | Hex | Where |
|---|---|---|
| uc-red (Pantone 485C) | `#DA291C` | Sign colour badge only. UCalgary reserves red for "this is UCalgary". |
| sign-darkgrey (425C) | `#54585A` | Sign text, pictograms, projecting sign field |
| sign-midgrey (422C) | `#9EA2A2` | Sign edges, mounting brackets |
| sign-white | `#F4F4F2` | Interior sign field |
| stainless #4 brushed | `#B5B8BA` | Elevator, kick plates, handrails, corner guards |
| hardware 626 satin chrome | `#B8B8B5` | Levers, hinges, panic bars |
| alu clear anodized | `#A9ACAE` | Entrance door stiles and frames |
| alu medium bronze anodized | `#5A4A3A` | Alternate entrance door finish |
| hollow-metal frame paint | `#4A4D50` | Door frames (dark grey; also common: `#7A6A58` taupe in older blocks) |
| door paint, neutral | `#C9C4B8` | Painted hollow-metal leaf |
| birch veneer, stained | `#B98A5A` | Wood door leaf (newer) |
| dark stained wood | `#6B4A30` | 1960s-70s wood doors and panelling (Science Theatres, older corridors) |
| white oak | `#C8A57A` | Newer stair treads, slats, benches (Taylor Institute, Mathison Hall) |
| concrete, cast/board-form | `#A8A8A3` | Exposed columns |
| column paint, white | `#EDEDEA` | Painted round columns |
| polished concrete / grey terrazzo | `#9C958C` | Newer atria floors (Taylor Institute, MacKimmie) |
| light terrazzo / porcelain | `#DEDAD3` | TFDL, MacEwan Student Centre, Engineering atrium |
| quarry tile, red-brown | `#84452F` (grout `#4A3A32`) | Social Sciences, Science Theatres corridors and stairs |
| face brick | `#8C5A40` | Science Theatres walls |
| split-face block | `#6E625A` | MacEwan Student Centre walls |
| carpet tile, mottled dark | `#4F5250` | Library and study areas |
| rubber base, 102 mm | `#1E1E1E` | Wall base in resilient-floor rooms |
| exit green (ISO 3864 safety green) | `#237F52` | Exit sign field |
| glass | `#9FC4C8`, opacity 0.25-0.35 | Vision lites, guards, entrance doors |
| LED red / amber | `#FF3B30` / `#FFB000` | Elevator button rings, floor indicator digits |

## Trim atlas vs flat colour

Use one 1024x1024 atlas and one material, so each prop is one draw call.

Put these in the **atlas** (texture detail matters at walking distance):
- A row of palette swatches (8x8 px each) for all flat colours above. UV flat-coloured faces into one swatch. Do not use vertex colours plus a second material.
- Wood grain strips: oak and stained birch, with vertical grain for door leaves.
- A brushed steel strip with horizontal grain (elevator doors, kick plates).
- Decals: exit running man, left and right arrow versions; washroom pictograms: men, women, all-gender, family, accessible; stair and elevator pictograms; elevator call button plate; floor indicator face; 2-3 dummy wayfinding sign faces with a red badge and grey text bars; a lecture-seat number plate is not needed (too small)
- Optional: a terrazzo/quarry-tile tile strip, only if the props include floor patches. Floors normally belong to the building mesh.

Keep these **flat colour** (atlas swatch):
- door frames, rails, columns, stair stringers, guards, handrails
- bench and seat shells
- sign backs and edges, push plates, panic bars

Skip completely: hinges, closers, screws, lock cylinders, sprinkler heads, Braille, and bevels under 10 mm.

## 1. Single interior door [U][P]

- Leaf: **0.915 x 2.134 x 0.044 m**. This is the UCalgary standard and minimum size. Max leaf height is 2.44 m. [U 5.5]
- Clearance is 3 mm at head and jambs and a 10 mm undercut. Model a 10 mm gap at the floor only.
- Frame: pressed steel. Face width 50 mm, depth 0.15 m (wall thickness), 16 ga. Frame colour `#4A4D50`.
- Leaf finish: Preferred is hollow metal, painted `#C9C4B8`. Wood leaves use birch veneer, stained `#B98A5A`. Older buildings use a darker stain `#6B4A30`.
- Vision lite: optional narrow lite, 0.10-0.20 x 0.60-0.90 m, at least 150 mm from any edge. A lite must not exceed 40% of the door area. Use tempered glass. Wired glass only appears in fire separations.
- Hardware: Schlage L-series 03B lever, satin chrome 626, centre at 1.0 m. Kick plate in stainless: 0.25 m tall on washroom doors, flat on steel doors.
- UCalgary detail: exit and vestibule doors are painted a colour that contrasts with the walls and with other doors in the same area.
- Recipe (about 150-300 tris): Frame: 3 boxes (2 jambs and a head), or an extruded U profile with a 15 mm stop step. Leaf: 1 box. The lite is 1 inset quad pair plus a glass quad. Lever: 1 thin box for the rose plus 1 box for the lever. Kick plate: 1 quad offset 1 mm. Pivot the leaf at the hinge-side edge so three.js can swing it.

## 2. Double door [U][P]

- Two leaves, each **0.915 x 2.134 m**. Total opening is about 1.83 m.
- Classrooms: each leaf is at least 0.91 m, one leaf is fixed top and bottom, and there is no centre mullion. [U 6.2]
- Security and back-of-house pairs: a key-removable centre mullion, 50 x 100 mm. [U 5.5]
- Corridor cross-doors (fire separations): pairs with narrow vision lites, held open on magnetic hold-opens. The sign over them is type A3/A4.
- Finishes are as for the single door. The right-hand leaf in the direction of exit travel is the active leaf.
- Older corridors (Science Theatres, the unidentified Commons corridor photo): dark wood leaves set in arched or recessed openings.
- Recipe (about 300-500 tris): duplicate the single-door leaf and mirror it. Use one frame spanning 1.83 m. The mullion is an optional box. Each leaf gets its own pivot.

## 3. Glass exterior entrance door [U][P]

- Product: Special-Lite SL-15 **wide-stile aluminium** doors. Finish is **clear `#A9ACAE` or medium bronze `#5A4A3A` anodized** only. [U 5.5]
- Leaf: 0.915 x 2.134 m. Stiles: **125 mm**. Rails: **250 mm** top rail, **300 mm** bottom rail and mid-rail. The mid-rail sits at about 0.9-1.0 m and carries the push bar.
- Exterior exit doors are **singles, each in its own frame**. A "double" entrance is therefore two singles side by side, or a pair with a removable mullion. Build both from one leaf. [U 5.5]
- Sidelights: 150 mm minimum solid base at floor level. Frame 50 x 150 mm.
- Most entrances are a vestibule: two sets of doors about 2-3 m apart.
- Hardware: Von Duprin 98 rim panic bar across the inside, at about 1.0 m. Use a 40 x 60 mm box, satin chrome. D-pull outside. Accessible push plate: 100 mm diameter, blue `#1F5AA6` with a white wheelchair symbol. Mount it on a post or wall at about 1.0 m. Model it as a 0.12 x 1.1 m bollard with an 8-sided disc.
- Photo evidence: MacEwan Student Centre (Students' Union entrance) shows clear-anodized double glass doors with full-height pulls. The Taylor Institute and TFDL show curtain-wall entrances in a dark mullion grey `#3A3D40`.
- Recipe (about 300-600 tris): Leaf: perimeter frame as 4 boxes (or 1 box with an inset), 1 mid-rail box, and 2 glass quads (both sides). Frame and sidelight: boxes. Panic bar: 1 box plus 2 end-cap boxes. Skip the weatherstripping, threshold profile and closer arm.

## 4. Straight stair flight [C][P]

- Code (NBC Part 3, non-dwelling): Riser **0.125-0.18 m**. Use **0.175-0.18**. Tread run **at least 0.28 m**. Use **0.28-0.30**. Nosing about 25 mm. Width: 1.1 m minimum for exit stairs. Use 1.2-1.5 m. Feature stairs are 1.8-3.0 m. Max rise between landings is 3.7 m.
- Handrails: **0.865-0.965 m** above the nosing line. Use 0.92 m. Round rail 38-40 mm in diameter, set 50-60 mm off the wall. Extend 0.30 m level past the top and bottom risers.
- Guards: **1.07 m** on open sides. Openings are under 100 mm.
- Material variants seen on campus: *Quarry tile + wood rail* (Science Theatres, Social Sciences, 1960s-70s): red-brown quarry tile on the treads, a dark wood cap rail `#5A3A24` on a brick or solid wall. *Feature stair* (Taylor Institute, Mathison Hall): steel plate stringers `#4A4D50` or oak-clad stringers, white-oak treads `#C8A57A`, a full-height glass guard with a stainless top cap. Some have a bleacher "social stair" alongside. *Exit stair* (in a stair shaft): concrete `#A8A8A3` or painted steel pans, a painted steel pipe rail (yellow `#D9B23A` or dark grey), and a contrasting nosing strip about 50 mm wide.
- Recipe (about 200-600 tris): Treads/risers: one stepped profile extruded across the width, with ~12 steps as 24 faces per side. Stringers: 2 thin boxes or solid side faces, depending on the variant. Rail: 6-8-sided cylinder along a polyline, plus 4-6 posts as boxes. Glass guard: 1 quad pair. Skip balusters, using a single glass or solid quad instead. Export flights with an 18-step and a 12-step count rather than scaling. Non-uniform Z scaling within ±10% is visually acceptable.

## 5. Switchback stair with railings [C]

- Two opposed flights and a mid landing in one shaft.
- Floor-to-floor is about **3.6-4.2 m**. Use 4.0 m: 22 risers of 0.182 m is over the limit, so use **23 risers of 0.174 m** (11 + 12).
- Shaft about **2.6-2.8 m wide** (2 x 1.2 m flights plus a 0.1-0.3 m well) by **about 5.5 m long**. Length = 11 x 0.28 run + 2 landings of at least 1.2 m (each landing is at least the stair width).
- Rails: Wall rail on the outer side. Inner guard at 1.07 m with a continuous handrail at 0.92 m that wraps the well. Painted steel `#4A4D50`, or yellow `#D9B23A` in service stairs. Pipe infill pickets are typical. Draw them as one quad with an alpha-cut picket strip from the atlas, or skip them.
- Shaft door: a single door (prop 1) with a stair sign, type D3.1.
- Recipe (about 800-1500 tris): 2 stepped extrusions (prop 4 profile) and 2 landing slabs as boxes. Inner rail as a polyline cylinder (6 sides) following flight - landing U-turn - flight. Inner guard as 2 sloped quads and 1 landing quad. Skip the stair shaft walls. The building mesh supplies them. Model one floor-to-floor module and stack it per storey in three.js.

## 6. Elevator front [U][C]

- Finish: **all exposed metal is stainless #4 brushed** `#B5B8BA` (type 304). Lobby-side door skins are stainless. [U 5.15]
- Doors: 2-panel **side-opening (two-speed)** is typical. Centre-opening is common in newer public buildings. Clear opening **1.067 x 2.134 m** (42 x 84 in). Accessible minimum is about 0.915 m. Panels about 0.55 m each. [C]
- Frame: Stainless return frame with 100 mm face and 2.25 m head height. Sill: aluminium threshold `#A9ACAE`, 100 mm deep, flush with the floor. Busy cars have a nickel-silver sill. [U]
- Hall station: **Vandal-proof buttons with red LED illumination**. [U 5.15] One button at terminal landings, up and down at intermediate landings. Faceplate 0.10 x 0.30 m, centre at about **1.05 m** above the floor, 0.3-0.5 m beside the frame. Between twin cars it sits on the shared wall. [C]
- Floor indicator: Hall position indicator (CE GTCH series) above the head: 0.30 x 0.12 m dark face `#1A1A1A` with digits and up/down arrows, centre about 2.40 m. Optional: hall lanterns (up/down arrows) instead of, or beside, the indicator. [U][C]
- Signage: an elevator directory (UCalgary type C9) can sit over the call buttons, between twin doors. Braille floor plates on both jambs at about 1.5 m are too small to model. [U 5.13]
- Car interior (optional, rarely seen in the viewer): Laminate side walls with stainless reveals, flat 2" stainless handrails on 3 walls, and a stainless island ceiling. [U]
- Recipe (about 300-600 tris): Frame: 3 boxes. Doors: 2 boxes with a 5 mm gap between them. Use the brushed-steel atlas strip with grain running vertically. Call panel: 1 thin box, with the button decal from the atlas. Indicator: 1 thin box, digits from the atlas. Sill: 1 quad. Keep the doors as separate meshes so they can slide open. For a twin bank, place two instances 0.3-0.5 m apart with one shared call panel.

## 7. Structural pillar [P]

Variants seen on campus:
- **Round cast concrete**, 0.60 m diameter, `#A8A8A3`, raw formwork finish. Seen in MacKimmie Complex, Mathison Hall and Engineering. Often runs double height.
- **Round painted**, 0.45-0.60 m diameter, `#EDEDEA`. Seen in Social Sciences corridor, TFDL learning commons and MacEwan Student Centre atrium (cream, `#E6DCC6`).
- **Square board-form or cast concrete**, 0.60 x 0.60 m, light concrete `#B9BBB6`. Seen in TFDL lobby.
- **Square painted**, 0.40 x 0.40 m, dark brown `#4A3A30`. Seen in Science Theatres foyer.
- Base: painted pillars get a 102 mm black rubber base `#1E1E1E`. Stainless corner guards (about 1.2 m tall) on square pillars in high-traffic areas.
- Recipe: Round: 12-16-sided open cylinder (24-32 tris) plus an optional 0.10 m base ring. Square: box with no top or bottom (8 tris) plus 4 corner-guard quads. Height = floor-to-ceiling. Ship at 1.0 m tall and scale Z in three.js. Use a world-space or tiling V on a concrete strip so scaling does not stretch it.

## 8. Washroom sign / marker [U]

- On-door or wall sign: Type D1: **0.229 x 0.384 m** with an accessible strip. Type D2: **0.229 x 0.305 m** without one. White aluminium/acrylic field `#F4F4F2`. **Red badge** `#DA291C`: a small square at top-left beside the title. Title ("Men", "Women", "Washroom") and room number in dark grey `#54585A`, Apex New typeface. **Raised dimensional pictogram** in dark grey, with a dark grey bottom band reading "Accessible" with a wheelchair symbol.
- Mounting: on the door, centred horizontally, **1.524 m (60") to panel centre**. Top of sign about 1.68 m. [U 5.13]
- Note: UCalgary gendered multi-stall washrooms preferably have **offset entrances with no doors**. Put the sign on the wall beside the opening at the same height. [U 6.8]
- Projecting sign (type D4), for corridor visibility (best for the viewer): **0.410 x 0.229 m**, double-sided. Dark grey `#54585A` field with a white pictogram, a red tab at the top-left corner, and a mid-grey `#9EA2A2` wall bracket edge. **Bottom edge at 2.438 m (96"), never below 2.286 m (90")**. Variants: men, women, all-gender, family, elevator, stairs.
- Recipe: Flat sign: 1 box, 0.012 m thick, with the face decal from the atlas (12 tris). Projecting sign: 1 box, 0.025 m thick, plus a 0.03 x 0.23 m bracket box (about 24 tris). Skip the relief on the pictogram and Braille.

## 9. Exit sign [C]

- Canada (NBC 2010 onward, ABC 2014): the **green "running man"** pictogram (ISO 7010 E001/E002) replaced the red "EXIT" word. White running man and door on a green field `#237F52`. Arrow variants left, right and down/straight. Internally lit LED. Edge-lit acrylic panels are also common.
- Pre-2014 UCalgary buildings still carry many red "EXIT" text signs (`#C8102E` letters on white or a dark housing). Make this an optional atlas variant.
- Housing about **0.305 x 0.178 x 0.05 m** (12 x 7 in). This size reads up to about 15 m. White thermoplastic `#ECECEA` or extruded aluminium `#A9ACAE`. Wall mount: bottom about 2.0-2.3 m, centred above the exit door head. Ceiling mount: canopy bracket, sign bottom at at least 2.0 m. Double-sided in corridors.
- Recipe: 1 box housing plus 1 face quad per visible side, using the atlas running-man decal (about 20 tris). Optional ceiling stem: 4-sided cylinder. Make the face emissive in three.js (emissiveMap = same atlas region).

## 10. Optional: lecture-hall seating row [U][P]

- Science Theatres (photo): Fixed tiered rows of **blue-grey moulded shell seats** `#5F6B78` on single pedestals. Fold-up **blond wood tablet arms** `#C49A6C`. Steps and tier faces in grey `#8E9196`. Dark stained wood wall panelling `#6B4A30`.
- Newer halls (Mathison Hall) use curved continuous oak tables with mesh task chairs instead.
- Standard [U 6.2]: Seat width at least **0.53 m** (use 0.53-0.56 m centres). 10% of seats have left-hand tablets. Curved table rows spaced 0.75-0.915 m. Halls of 250+ seats are raked.
- Code default for tiers: Row-to-row (back to back) **0.90-1.00 m**. Tier rise **0.15-0.20 m** per row. Aisle steps: 2 per tier, using the prop 4 riser/tread rules. Aisle lights on the step edges.
- Recipe (about 1-1.5k tris for an 8-seat module): One seat = 1 bent shell (seat + back, 2x4-segment plane, thickened) + 1 pedestal box + 1 tablet box. About 60-100 tris. Array the seat ×8 at 0.54 m. Optional 0.2 m tier riser box under the row. Instance rows in three.js with an InstancedMesh.

## 11. Optional: corridor bench [P]

- Seen on campus: Social Sciences corridor: black leather-look upholstered modular benches `#2A2A2A` on chrome legs. TFDL: teal curved upholstered benches `#4FA3A5`. Newer atria: oak slat or block benches.
- Size: **1.8 x 0.50 x 0.45 m** seat height. Square modules are 0.75 x 0.75 m.
- Recipe: Upholstered: 1 box cushion (0.40 m thick) plus 4 thin leg boxes or a recessed plinth box (about 40-60 tris). Oak: 1 box with the oak atlas strip.

## 12. Optional: wayfinding sign [U]

- Wall directional (types B1-B4): **1.2 m or 2.4 m wide**, by **0.30 / 0.36 / 0.45 / 0.60 m** tall. White field, dark grey `#54585A` text and arrows, room numbers on the first line. **Only one red badge per sign**: a small red tab at the right edge. Construction: aluminium flats on aluminium rails, about 20 mm off the wall.
- Mounting: Single-height signs: centre at **1.524 m (60")**, top never above **1.98 m (78")**. Double-height signs: top at 1.98 m. Suspended double-sided signs: bottom at **2.438 m (96"), never below 2.286 m (90")**. Two aluminium panels on a tube core.
- Directory or map pylon (types C7/C8): freestanding, near entrances. The map faces the viewer, it is not north-up.
- Recipe: Wall sign: 1 box, 0.02 m thick, with a dummy face from the atlas (12 tris). Suspended sign: 1 box plus 2 thin hanger cylinders (4 sides). Make the text unreadable on purpose. Grey bars at viewer scale read as "a sign".

## 13. Teaching-room furniture [P]

Built by `teaching/build.py` (`teaching/rm_*.glb`, `teaching.blend`). Source: UCalgary Classroom Search Tool room
photos and furniture definition photos (credit: University of Calgary, Calendar and Scheduling Services). Sizes are
estimates from the photos, fixed by the room-furnishing model contract; nothing was measured. Frame as above; seats and
tables face -Y (glb +z), the chair back and the sitter side of a table are on +Y; wall pieces have their back on +Y.

| Model | Size w x d x h (m) | Colours | Seen in |
|---|---|---|---|
| `rm_table2` training table, 2 seats (w 1.8 = 3) | 1.5 x 0.6 x 0.74 | top `#D4D2CA`, black edge `#2A2A2C`, grey T-legs `#8A8C8E` | definition photo "combination movable", EDC 388, CHE 12 |
| `rm_exam` exam table, 1 seat | 0.75 x 0.5 x 0.74 | mottled grey top `#9C9C98`, chrome edge `#B8B8B5`, splayed black legs `#26272B` | definition photo "examination table", ENF 334 |
| `rm_counter` fixed continuous counter segment (w scales) | 1.2 x 0.5 x 0.74 | white top `#E6E4DE`, grey modesty panel and end brackets `#9A9FA3`, power/data lid `#3A3B3E` | EDC 179, MFH 3340 |
| `rm_chair` poly stacking chair | 0.5 x 0.52, seat 0.46, back 0.85 | shell near white `#EEEEEC` for the viewer tint (black `#2A2A2C`, red `#B8322E`, navy `#23305A` ...), chrome legs | definition photos "combination movable", "movable" |
| `rm_podium` lectern / tech podium | 1.0 x 0.7 x 1.0 | top `#5A5551`, AV rack `#252120`, monitor `#1A1A1A`, document camera `#E6E6E2` | EDC 388, ICT 114, MS 319, AB 628 |
| `rm_screen` wall projection screen | 2.7 x 0.06, bottom 1.0, top 2.6 | case and hem bar `#E8E8E4`, fabric `#F4F4F2`, black border `#1A1A1A` | CHE, EDC, SA front-wall photos |
| `rm_board` whiteboard (w scales) | 2.4 x 0.06, bottom 0.9, 1.2 tall | white `#F4F4F2`, anodized frame and tray `#A9ACAE` | EDC 350, CHE 114 |
| `rm_blackboard` blackboard | as `rm_board` | dark green `#2F3B35`, frame as `rm_board` | AB 628, MS 211 |
| `rm_boardtable` boardroom table (w, d scale) | 3.6 x 1.2 x 0.74 | maple top `#D9B98A`, black pedestals `#2C2C2E` | MFH 3322, ICT 618B |

- Podium: real tops are 0.95-1.05 m with the monitor on an arm above that. The 1.0 m cap puts the top at 0.91 m and
  lays the monitor low, tilted toward the presenter. The podium usually stands at a front corner, angled 20-45 deg.
- Budgets: chair and tables at most 60 triangles; podium, screen and boards at most 400 (built: 24-94).
- Per-room layouts (rows, pitch, aisles, where the front is): `docs/research/rooms.md`.

## 14. Lab furniture [P]

Built by `labs/build.py` (`labs/rm_*.glb`, `labs.blend`). Sources: UCalgary news and Schulich photos of the ABB power
lab, Tom Arban's EEEL chemistry-lab photos (ArchDaily), the IAML AB 659 banner; the computer desk also uses a generic
Carleton photo (links under Sources). Sizes are estimates fixed by the room-furnishing model contract. Frame as in 13:
the sitter or worker is on +Y facing -Y (glb +z); the fume hood has its back on +Y.

| Model | Size w x d x h (m) | Colours | Seen in |
|---|---|---|---|
| `rm_labbench` dry-lab bench | 1.8 x 0.9 x 0.9 | butcher block `#D9A86C`, white steel frame `#EDEDEA` | ABB power lab (Schulich) |
| `rm_island` wet-lab island, both sides worked | 4.0 x 1.5, top 0.92 | epoxy `#C9CCCE`, white cabinets `#F2F2F0`, yellow drawers `#E8C21E`, black kick `#3A3B3D`, steel sinks `#B8BCBF` | EEEL chem labs (EEEL 221) |
| `rm_fumehood` fume hood (wall) | 1.8 x 0.9 x 2.4 | white case `#F2F2F0`, liner `#D3D6D7`, glass sash, epoxy work surface `#C9CCCE` | EEEL chem labs |
| `rm_stool` lab stool | 0.4 x 0.4 x 0.65 | black seat and legs `#222222` | EEEL chem labs |
| `rm_pcdesk` computer desk, 2 stations | 1.5 x 0.75, top 0.74 | laminate `#D9CBB0`, black frame `#2A2A2A`, monitors `#1A1A1A` | Carleton lab (generic), IAML |
| `rm_mmstation` multimedia station, 1 seat | 1.35 x 0.9, top 0.74 | white top `#EEEEEA`, birch base `#D8B98A`, black hood `#1C1C1C`, keyboard `#E6E6E3` | IAML AB 659 |

- Island: the worktop is at 0.92; the service spine reaches 1.0, the turrets 1.1 and the faucets 1.275. One double
  sink at the +X end (the photos also show sinks at both ends).
- Desks: the monitors stand above the 0.74 desk top (pcdesk 1.18, mmstation 1.37). The station's iMac is silver
  (a guess; most in the photo are black under hoods), with an 88-key MIDI keyboard in front.
- Budgets: bench and stool at most 60 triangles, island at most 600, the rest at most 400 (built: 56-268).
- Layouts per room type: `docs/research/rooms.md` "Labs".

## 15. Studio furniture [P]

Built by `studios/build.py` (`studios/rm_*.glb`, `studios.blend`). Sources: the SCPA dance-rooms strip, the Art
Building painting-studio panorama and the drama scene-shop photo (UCalgary); the pianos and the music stand follow
generic U Toronto and U Manitoba practice-room photos. There is no photo of a drafting table (CHD 11). Wall pieces
(upright, barre, mirror) have their back on +Y. The pianist, reader, painter and drafter are on +Y facing -Y.

| Model | Size w x d x h (m) | Colours | Seen in |
|---|---|---|---|
| `rm_upright` upright piano (wall) | 1.5 x 0.6 x 1.25 | black gloss `#111111`, keys `#F2F0EA`, brass pedals `#C9A84C` | U Toronto practice room (generic) |
| `rm_grand` grand piano, lid closed | 1.5 x 1.9 x 1.0 | as the upright | U Toronto, U Manitoba practice rooms (generic) |
| `rm_stand` music stand | 0.5 x 0.4 x 1.1 | black `#1A1A1A` | U Toronto practice rooms (generic) |
| `rm_barre` double ballet barre (wall, w scales) | 2.0 x 0.25, rails at 0.85 and 1.03 | wood `#C8A070`, steel brackets `#9EA3A6` | EDU 067, CHE 011, CHC 002 |
| `rm_mirror` dance mirror (wall, w scales) | 2.0 x 0.03, bottom 0.3, top 2.1 | mirror `#B9C6CC`, sheen `#D6DFE3`, alu edge `#A9ACAE` | same |
| `rm_easel` H-frame studio easel | 0.7 x 0.7 x 1.9 | wood `#B5793A` (some are painted blue `#3A6EA5`) | AB painting studio |
| `rm_partition` movable partition | 2.4 x 0.08 x 2.0 | white `#F2F2F0`, base strip `#C9C9C6` | AB painting studio |
| `rm_worktable` studio worktable | 2.4 x 1.2 x 0.9 | plywood `#C9A36F`, steel legs `#4A4D50` | drama scene shop, painting studio |
| `rm_drafting` drafting table | 1.2 x 0.8 x 0.95, tilted about 11 deg | board `#D8E2D2`, frame `#2A2A2A`, wood ledge (all guessed) | none |

- Grand: the keyboard is on the +Y edge, the straight bass side on +X and the curved side on -X. The low notes are on
  the pianist's left (+X). The case is 0.62-1.0 on three legs.
- The barre's brackets hold it 0.1 m off the wall. The mirror leaves 0.3 m of wall below it.
- Budgets: stand, worktable and drafting table at most 60 triangles; the rest at most 400 (built: 14-216).
- Layouts per room type: `docs/research/rooms.md` "Studios".

## Sources

UCalgary Design Standards:
- 5.5 Doors & Hardware: https://live-ucalgary.ucalgary.ca/sites/default/files/teams/223/Design%20Standards/5.5%20Doors%20%26%20Hardware%20Version%201.0%20August%202023.pdf
- 5.13 Signage & Wayfinding: https://ucalgary.ca/sites/default/files/teams/223/Design%20Standards/5.13%20Signage%20%26%20Wayfinding%20Version%201.0%20August%202023.pdf
- 5.15 Elevators: https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/teams/223/Design%20Standards/5.15%20Elevators%20Version%202.0%20February%202026.pdf
- 5.7 Flooring: https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/teams/223/Design%20Standards/5.7%20Flooring%20Version%201.0%20August%202023.pdf
- 6.2 Instructional Spaces: https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/teams/223/Design%20Standards/6.2-Instructional-Spaces-Version-2.0-August-2026.pdf
- 6.8 Washrooms: https://ucalgary.ca/sites/default/files/teams/223/Design%20Standards/6.8%20Washrooms%20Version%201.0%20August%202023.pdf
- Index: https://ucalgary.ca/facilities/services/standards/design

Photos (reference only, none copied into the repo):
- UCalgary Classroom Search Tool, room photos and furniture definitions (University of Calgary, Calendar and Scheduling Services): https://ucalgary.ca/student-services/calendar-scheduling/general-assignment-rooms/classroom-search-tool, https://ucalgary.ca/student-services/calendar-scheduling/general-assignment-rooms/definitions
- Social Sciences hallway: https://commons.wikimedia.org/wiki/File:Social_Science_Hallway_of_the_University_of_Calgary.jpg
- MacEwan Student Centre, SU entrance: https://commons.wikimedia.org/wiki/File:Students_Union_University_of_Calgary_Offices.jpg
- MacEwan Student Centre atrium: https://commons.wikimedia.org/wiki/File:Goddess_of_Democracy_inside_of_the_University_of_Calgary_in_Calgary,_Canada.jpg
- Science Theatres lecture hall: https://commons.wikimedia.org/wiki/File:UofC_Science_Theatre.jpg
- Science Theatres foyer stair: https://commons.wikimedia.org/wiki/File:Science_Theatres_of_the_University_of_Calgary.jpg
- Corridor, building unidentified: https://commons.wikimedia.org/wiki/File:U_of_C_(28176306742).jpg
- Stair, building unidentified: https://commons.wikimedia.org/wiki/File:U_of_C_(28279883165).jpg
- Taylor Institute: https://taylorinstitute.ucalgary.ca/about/the-building
- TFDL (Kasian): https://kasian.com/project/taylor-family-digital-library
- TFDL learning commons: https://www.constructioncanada.net/hitting-the-books-at-the-taylor-family-digital-library/
- Schulich Engineering atrium: https://www.archdaily.com/874908/schulich-school-of-engineering-redevelopment-and-expansion-diamond-schmitt-architects-plus-gibbs-gage-architects
- MacKimmie Complex (DIALOG): https://dialogdesign.ca/projects/university-of-calgary-mackimmie-complex-2/
- Mathison Hall: https://educationsnapshots.com/projects/383472/university-of-calgarys-haskayne-school-of-business-mathison-hall/
- ICT stairs (exterior only): https://tboake.com/sustain_casestudies/ICT_gallery.html

Lab and studio photos (reference only, none copied into the repo; full list with credits in `docs/research/rooms.md`):
- ABB power lab (Dina Gizatulina / University of Calgary): https://ucalgary.ca/news/schulich-lab-gets-upgrade-abb-canada-donation
- EEEL chemistry labs ((c) Tom Arban via ArchDaily): https://www.archdaily.com/356805/energy-environment-experiential-learning-perkins-will
- IAML AB 659 (University of Calgary, Integrated Arts Media Labs): https://wpsites.ucalgary.ca/iaml/facilities/
- Computer lab, generic (Chamott50, CC BY-SA 4.0): https://commons.wikimedia.org/wiki/File:Arthur_Kroeger_College_Lab_Carleton.jpg
- Dance rooms (University of Calgary, SCPA): https://arts.ucalgary.ca/creative-performing-arts/current-students/undergraduate-music/room-bookings
- Painting studio (University of Calgary, Department of Art & Art History): https://arts.ucalgary.ca/node/817
- Practice rooms, generic (University of Toronto, Faculty of Music): https://music.utoronto.ca/student-resources/student-spaces/practice-rooms
- Practice rooms, generic (University of Manitoba, Desautels Faculty of Music): https://umanitoba.ca/music/facilities

Code and standards:
- Exit pictogram (NBC/ISO 7010 extract): https://tnb.ca.abb.com/en3/brands/emergi-lite/files/EL_NBC%20BUILDING%20CODE_EN.pdf
- Exit sign size and viewing distance: https://www.markhammuseum.ca/sites/default/files/2024-12/Builder%20Tip%20No.%2085%20-%20Visibility%20And%20Illumination%20Of%20Exit%20Signs.pdf
- Guards, 1070 mm: https://accessible.canada.ca/node/454
- Handrail 865-965 mm (Alberta): https://www.cityofgp.com/sites/default/files/docs/inspections/deck_construction_details_sheet.pdf
- Riser 125-180 mm, run 280 mm min, landings, 3.7 m max rise per flight, 300 mm rail extensions: NBC 2019 Alberta Edition, Div. B, 3.4.6. These are from memory of the code text and not verified against a fetched copy.
