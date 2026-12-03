"""Calgary CTrain light-rail cars running on the Red Line today, one kind per car type, three LOD tiers.

    flatpak run org.blender.Blender -b --factory-startup --python "$PWD/models/_transit/build_ctrain.py"

Writes models/_transit/<kind>.glb, <kind>_md.glb, <kind>_lo.glb, variants.json, transit.blend and
renders/overview.png (propkit, models/_tools/PROPS.md), then copies the most common kind to ctrain.glb /
ctrain_md.glb / ctrain_lo.glb, the file the viewer loads until it reads variants.json.
Frame: +X along the car, +Y across, +Z up, origin at the car centre on top of rail. Shared geometry:
carbody.py. Liveries are plain colours only (no logos, numbers or ad wraps). Sources: SOURCES.md.
"""

import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
sys.path.insert(0, HERE)
import propkit as pk  # noqa: E402
import propshapes as ps  # noqa: E402
import carbody as cb  # noqa: E402
from carbody import GLASS, SEAM, LAMP  # noqa: E402

ONE = ps.ONE
RED = ("white", (0.85, 0.07, 0.19))           # Calgary Transit red
ROOF = ("grey_mid", ONE)
TAIL = ("white", (0.55, 0.05, 0.06))

# ---------------------------------------------------------------- Siemens SD160 (series 5-8) ----
# Calgary SD160 series 5-7 (2201-2272) and SD160NG series 8 (2301-2338) in the red and cream "wave" livery.
# Datasheet: 24.82 m over couplers, 2.654 m wide, 3.84 m pantograph locked down, floor 0.985 m, 1.8 m
# truck wheelbase; positions below measured off the Siemens SD160 side elevation (51.5 px/m).
SD160 = cb.Car(L=24.82, width=2.654, H=11.62, roof=3.45, panto_top=3.84, floor=0.985, sill=1.75, head=2.86,
               door_top=3.02, doors=(3.15, 9.64), door_w=1.44, truck_x=7.65, cab_x=10.71,
               windows=((0.80, 2.10), (4.18, 5.46), (5.75, 7.06), (7.31, 8.61)),
               skirt_z=0.98, skirt_amp=0.05, red_z=1.40, red_amp=0.07, rake=0.20,
               nose_d=((0.6, 1.0, 0.0), (0.3, 0.985, 0.05), (0.12, 0.955, 0.13), (0.0, 0.92, 0.24)))
CREAM = ("white", (0.99, 0.95, 0.87))
TAN = ("white", (0.68, 0.63, 0.55))


def sd160_side(xm, band):
    if band == "win" and xm > SD160.cab_x:
        return GLASS                                  # cab side window
    return {"tuck": SEAM, "skirt": TAN, "red": RED, "shoulder": RED, "roofside": RED, "roof": ROOF}.get(band, CREAM)


def sd160_front(band):
    return {"tuck": SEAM, "skirt": TAN, "red": RED, "upper": RED, "shoulder": RED, "roofside": RED}.get(band, CREAM)


def sd160(P):
    car = SD160
    rings = draw(P, car, sd160_side, sd160_front, lo_win=GLASS, door_glass=(1.65, 2.75), panto_x=0.45,
                 lo_boxes=((9.0, 10.95, 0.85, 0.38),), md_boxes=((7.2, 8.8, 0.70, 0.25), (4.3, 5.9, 0.60, 0.14)))
    for sign in (1, -1):
        q = lambda band: cb.front_quad(rings, sign, cb.BANDS.index(band))
        ps.patch(P.md, q("win"), 0.07, 0.93, 0.06, 0.97, GLASS)                 # windscreen
        ps.patch(P.hi, q("upper"), 0.22, 0.78, 0.15, 0.85, GLASS)               # destination sign
        for u0, u1, look in ((0.06, 0.15, LAMP), (0.16, 0.21, TAIL), (0.79, 0.84, TAIL), (0.85, 0.94, LAMP)):
            ps.patch(P.hi, q("red"), u0, u1, 0.15, 0.60, look)                  # head and tail lamps
        x0, x1 = sorted((sign * (car.H - 0.06), sign * (car.H + 0.10)))
        ps.box(P.hi, x0, x1, -1.10, 1.10, cb.ZB + 0.03, 0.72, ("metal_light", (0.7, 0.7, 0.7)), bottom=True)   # anti-climber
        for sy in (-1, 1):                                                          # mirror / camera pods
            x0, x1 = sorted((sign * (car.H - 0.75), sign * (car.H - 0.50)))
            ps.box(P.hi, x0, x1, *sorted((sy * (car.W - 0.02), sy * (car.W + 0.14))), 2.92, 3.06, CREAM, bottom=True)


# ---------------------------------------------------------------- Siemens S200 ----
# Calgary S200 (2401-2469 and the newer cars of the same type), "The Mask" cab, red/silver/black livery.
# Datasheet: 25.80 m over couplers, 2.654 m wide, 3.854 m pantograph locked down, floor 0.99 m;
# positions measured off the Siemens S200 side elevation (47.5 px/m).
S200 = cb.Car(L=25.80, width=2.654, H=12.04, roof=3.42, panto_top=3.854, floor=0.99, sill=1.62, head=2.84,
              door_top=3.05, doors=(3.0, 7.95), door_w=1.40, truck_x=7.6, cab_x=10.84,
              windows=((1.0, 2.15), (4.1, 5.43), (5.68, 6.9), (8.78, 10.1)),
              skirt_z=1.0, skirt_amp=0.06, red_z=1.30, red_amp=0.10, rake=0.50,
              nose_d=((1.3, 1.0, 0.0), (0.8, 0.99, 0.03), (0.4, 0.965, 0.10), (0.15, 0.935, 0.22), (0.0, 0.90, 0.34)))
SILVER = ("metal_light", (0.85, 0.85, 0.85))
WHITE = ("white", (0.96, 0.96, 0.96))
DARK = ("grey_dark", (0.55, 0.55, 0.55))


def s200_side(xm, band):
    if xm > S200.cab_x:                               # red hood and frame around the cab side window
        return {"tuck": SEAM, "skirt": SILVER, "win": GLASS}.get(band, RED)
    return {"tuck": SEAM, "skirt": SILVER, "red": RED, "belt": WHITE, "roof": ROOF}.get(band, DARK)


def s200_front(band):
    return {"tuck": SEAM, "win": GLASS, "shoulder": RED, "roofside": RED}.get(band, DARK)


def s200(P):
    car = S200
    rings = draw(P, car, s200_side, s200_front, lo_win=DARK, door_glass=(1.40, 2.90), panto_x=0.50,
                 lo_boxes=((4.6, 5.7, 0.80, 0.33),),
                 md_boxes=((6.2, 7.0, 0.60, 0.22), (7.9, 8.7, 0.60, 0.20), (9.3, 10.1, 0.60, 0.20)))
    cb.side_rect(P.hi, car, car.cab_x - 0.12, car.cab_x, car.sill - 0.30, cb.EAVE, RED)   # red frame behind the cab
    for sign in (1, -1):
        q = lambda band: cb.front_quad(rings, sign, cb.BANDS.index(band))
        ps.patch(P.hi, q("upper"), 0.28, 0.72, 0.20, 0.85, GLASS)               # destination sign
        for u0, u1 in ((0.10, 0.27), (0.73, 0.90)):
            ps.patch(P.hi, q("belt"), u0, u1, 0.30, 0.70, LAMP)                 # LED headlamps
        for u0, u1 in ((0.0, 0.16), (0.84, 1.0)):
            ps.patch(P.hi, q("skirt"), u0, u1, 0.0, 1.0, SILVER)                # silver bumper corners
        ps.patch(P.hi, q("red"), 0.30, 0.70, 0.20, 0.80, SEAM)                  # coupler pocket


# ---------------------------------------------------------------- shared drawing ----
def draw(P, car, side, front, lo_win, door_glass, lo_boxes, md_boxes, panto_x):
    """Tiers: lo = shaped body, truck blocks, big roof units; md = lofted livery body, windows, door glass,
    roof equipment, truck blocks, pantograph block; hi = md + door gaps, real trucks and pantograph."""
    cb.body(P.lo_only, car, lambda xm, b: lo_win if b == "win" else side(xm, b),
            lambda b: GLASS if b == "win" else front(b), lo=True)
    for B in (P.lo_only, P.md_only):
        cb.trucks_box(B, car)
    cb.couplers(P.lo, car)
    cb.roof_boxes(P.lo, car, lo_boxes)

    rings = cb.body(P.md, car, side, front)
    cb.windows(P.md, car)
    cb.doors(P.md, car, door_glass)
    cb.roof_boxes(P.md, car, md_boxes)
    ps.box(P.md_only, panto_x - 0.12, panto_x + 2.12, -0.50, 0.50, car.roof - 0.02, car.roof + 0.30, ("grey_dark", ONE))
    ps.box(P.md_only, panto_x + 1.47, panto_x + 1.77, -0.90, 0.90, car.roof + 0.28, car.panto_top, ("grey_dark", ONE),
           bottom=True)                                                       # pantograph block and head

    cb.door_gaps(P.hi, car)
    cb.trucks(P.hi, car)
    cb.pantograph(P.hi, car, panto_x)
    return rings


KINDS = {"sd160": sd160, "s200": s200}
# Fleet share, Dec 2026: SD160 series 5-7 (72) + series 8 (37 after one loss) vs. S200 (69 + the first of
# 40 newer S200-type cars entering service from mid 2026). U2s (32 left, retiring by 2028) are not modelled.
VARIANTS = [{"kind": "sd160", "weight": 109}, {"kind": "s200", "weight": 75}]
LEGACY = "sd160"                                  # copied to ctrain*.glb: the most common car

if __name__ == "__main__":
    pk.run(HERE, KINDS, VARIANTS)
    for tier in pk.ORDER:
        shutil.copyfile(pk.glb_path(HERE, LEGACY, tier), pk.glb_path(HERE, "ctrain", tier))
