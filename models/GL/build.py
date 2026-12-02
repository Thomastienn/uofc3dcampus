"""GL (Glacier Hall) mobile exterior on the shared trim sheet. Sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; runpy.run_path("/abs/models/GL/build.py")["main"]()

Frame and terrain: models/_residence/reskit.py; shared parts: models/_residence/olympic.py.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_residence"))
import reskit as rk  # noqa: E402
import olympic as ol  # noqa: E402

EAVE, TOP = 8.7, 11.5                   # 3 storeys, 11.5 m to the ridge [osm]
# roof ridge: west wing, middle wing, north-east diagonal, east wing [seen aerial]
RIDGE = [(-35.5, -23.0), (-35.5, 2.3), (3.0, 3.2), (33.0, 20.5), (46.8, -3.8)]
HALF = 9.2
ENTRY = (-6.0, -7.1)                    # south face of the middle wing [inferred from the UCalgary photo]


def build(B, site):
    site.plinth(B)
    ol.walls(B, site.ring, EAVE)
    ol.cap(B, site.ring, EAVE)
    ol.roof(B, RIDGE, HALF, EAVE, TOP)
    ol.porch(B, site, ENTRY, (0.0, -1.0))


NOTES = ("OSM: 3 levels, 11.5 m. Bay and window positions are generated from the footprint; the entrance "
         "position is inferred. z=0 is the terrain under the origin; the ground floor is at ground_floor_z.")


def main(render=True):
    meta = rk.run(rk.Site(HERE), build, TOP, name="Glacier Hall", notes=NOTES, render=render)
    print(meta)
    return meta


if __name__ == "__main__":
    main()
