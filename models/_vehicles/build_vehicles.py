"""Parked cars: one model per kind, three LOD tiers, drawn by the viewer as tinted instances.

    flatpak run org.blender.Blender -b --factory-startup --python "$PWD/models/_vehicles/build_vehicles.py"

Writes models/_vehicles/<kind>.glb, <kind>_md.glb, <kind>_lo.glb, variants.json, vehicles.blend and
renders/overview.png (propkit, models/_tools/PROPS.md), then lamps.py adds lamp anchors to variants.json. Frame: +X right, +Y back, +Z up, origin on the
ground at the footprint centre, front -Y. The paint is the near-white `white` swatch, so the viewer's
per-instance colour (variants.json paints) tints it; glass, tyres and trim stay dark under it.
Kinds live in kinds_cars / kinds_suvs / kinds_work / kinds_rare: spec data for carshape.py (the curved body), fitted out with
cartrim.py and carparts.py.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, "..", "_tools"), HERE]
import propkit as pk  # noqa: E402
import kinds_cars as kc  # noqa: E402
import kinds_rare as kr  # noqa: E402
import kinds_suvs as ks  # noqa: E402
import kinds_work as kw  # noqa: E402
from cartrim import smooth  # noqa: E402

# Paint palettes, roughly the 2020s North American mix: mostly white, black, greys and silver; some blue
# and red; green / orange / yellow only on kinds often bought in them. A repeated colour is weighted up.
WHITE, PEARL, BLACK, BLACK2 = "#f2f2f2", "#e6e4dc", "#1e1f22", "#2b2d31"
SILVER, GREY, GUN = "#a7aaad", "#5b5f63", "#3f4347"
BLUE, RED = "#24364f", "#8e1b1b"
BRIGHT_BLUE, ORANGE, YELLOW, GREEN, OLIVE = "#1f5fa8", "#c8601e", "#d9b52a", "#3b5a45", "#5b6340"
CAR = [WHITE, PEARL, BLACK, BLACK2, SILVER, GREY, GUN, BLUE, RED]
TRUCK = [WHITE, WHITE, PEARL, BLACK, BLACK2, SILVER, GREY, GUN, BLUE, RED, "#2f3d33", "#7a6a55"]

KINDS = {
    "pickup_full": kw.pickup_full, "suv_compact": ks.suv_compact, "sedan": kc.sedan, "suv_mid": ks.suv_mid,
    "crossover_sub": ks.crossover_sub, "pickup_mid": kw.pickup_mid, "hatchback": kc.hatchback,
    "suv_full": ks.suv_full, "minivan": ks.minivan, "ev_crossover": ks.ev_crossover, "cargo_van": kw.cargo_van,
    "wagon": kc.wagon, "coupe": kc.coupe, "lifted_4x4": ks.lifted_4x4, "service_pickup": kw.service_pickup,
    "cube_van": kw.cube_van, "security_car": kw.security_car, "utility_cart": kw.utility_cart,
    "convertible": kc.convertible, "microcar": kc.microcar, "muscle_car": kr.muscle_car, "beetle": kr.beetle,
    "camper_van": kw.camper_van, "dinos_car": kr.dinos_car, "gullwing": kr.gullwing,
}
KINDS = {k: smooth(draw) for k, draw in KINDS.items()}

PAINTS = {
    "pickup_full": TRUCK, "suv_compact": CAR + ["#3a4a5c"], "sedan": CAR, "suv_mid": CAR + ["#4a3a33"],
    "crossover_sub": CAR + [BRIGHT_BLUE, ORANGE, GREEN], "pickup_mid": TRUCK + [ORANGE, OLIVE],
    "hatchback": CAR + [BRIGHT_BLUE, "#b0202a"], "suv_full": TRUCK, "minivan": CAR,
    "ev_crossover": [WHITE, WHITE, BLACK, GREY, SILVER, "#2a4e8a", "#9b1c22"],
    "cargo_van": [WHITE] * 6 + [SILVER, BLACK, GREY],
    "wagon": CAR + [GREEN], "coupe": CAR + [BRIGHT_BLUE, YELLOW, ORANGE],
    "lifted_4x4": [BLACK, WHITE, GREY, GUN, RED, ORANGE, OLIVE, YELLOW, BRIGHT_BLUE],
    "convertible": [RED, RED, WHITE, BLACK, SILVER, GREY, BRIGHT_BLUE],
    "microcar": [WHITE, BLACK, SILVER, RED, YELLOW, "#3f8a8a"],
    "muscle_car": [ORANGE, YELLOW, "#2f5a3a", BLACK, RED, "#1f3f8a", WHITE],
    "beetle": ["#e8dcb8", "#8fb3cf", "#a52a2a", "#e0c040", WHITE, "#5f8a5a"],
    "camper_van": [WHITE, "#9aab8a", "#d07a2c", "#3f8a8a", "#e8dcb8"],
}
# Relative frequency: Alberta's truck- and SUV-heavy mix; rare and easter-egg kinds <= 1.
WEIGHTS = {
    "pickup_full": 20, "suv_compact": 18, "sedan": 14, "suv_mid": 10, "crossover_sub": 9, "pickup_mid": 8,
    "hatchback": 6, "suv_full": 5, "minivan": 5, "ev_crossover": 3, "cargo_van": 2.5, "wagon": 1.5, "coupe": 1.5,
    "lifted_4x4": 1.5, "service_pickup": 1.2, "cube_van": 1, "security_car": 1, "utility_cart": 0.8,
    "convertible": 0.8, "microcar": 0.6, "muscle_car": 0.5, "beetle": 0.4, "camper_van": 0.4, "dinos_car": 0.3,
    "gullwing": 0.2,
}
# Kinds without paints are fixed liveries (campus white, cube-van white, Dinos red and gold, bare steel).
VARIANTS = [dict(kind=k, weight=WEIGHTS[k], **({"paints": PAINTS[k]} if k in PAINTS else {})) for k in KINDS]



def finish():
    """propkit's own ending, once every model shows again: draw() hides the earlier ones, whose shade the AO bake would catch."""
    import archkit as ak
    import bpy
    grid = [[bpy.data.objects[f"{k}_{t}"] for t in pk.ORDER] for k in KINDS]
    for o in (o for row in grid for o in row):
        o.hide_render = False
    ak.save_blend(os.path.join(HERE, "vehicles.blend"))
    pk.overview(grid, os.path.join(HERE, "renders", "overview.png"))
    import lamps                    # lamp anchors for the moving cars, into variants.json
    lamps.write(HERE, KINDS)


if __name__ == "__main__":
    pk.run(HERE, KINDS, VARIANTS, render=False)
    if not os.environ.get("PK_ONLY"):
        finish()
