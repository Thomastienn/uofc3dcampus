# East of the campus (x 60..420, z -100..200)

Everything is read from the City aerial of Sep 2026 (0.09 m/px, `Pictometry_Calgary_Web_2026`), placed by eye to about 0.3 m; no new photos were taken.

- Lamps: the foot is the lower end of the post and its shadow, 4 to 5 m to the north of it is the head. The survey in `data/lamps.json` was read off an older aerial and lacks these.
- Roofs: compared with the height of the building models there, so what a model draws (fans of Professional Faculties, Murray Fraser Hall and Science A, vents of Education Classrooms, three fans of Mathison Hall) is not placed again. What a small white box on a roof is (vent, fan, hood) is a guess from its size and shadow.
- Child Care Centre yard (`details_east.py`): grey hip-roofed shelters 4.2 m square, red-roofed playhouses, loose tires. The walls of the playhouses and the heights are guessed. The climbing frames are drawn with `play_tower`, whose colours differ.
- Unsure: which way the sign at the entry of lot 10 and the directory at (108, 197) face; the seat at (159.7, 40.3) is known by its shadow; feet of the lamps at (162.6, -11.4), (146.8, 53.7) and (153, 175.3) are partly hidden.

## Second look over x 60..420 (checker, 2027-01-01)
All off the City aerial of Sep 2026 (0.09 m a pixel): the yards, islands between stall rows, play yards (viewer/src/map/ground/paint/paving.ts), seat walls,
rails and booms (barriers/east.ts). Heights of walls, rails and the store are guesses from the shadows. Left out: what was there for a day (yellow steps and
edging at Science A's bed, boats and machinery behind Science B), road signs whose face is not seen, and the crate at (262.8, 46).
Unsure: the ground between Mathison Hall and its loop road drops 4 m (scripts/fetch_terrain.py FILLS "MTH"), the aerial shows paving right up to the kerb.
