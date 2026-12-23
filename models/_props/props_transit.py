"""Transit terminal kinds: stop_post. Sizes and looks: refpack/REFS.md. Frame as propkit (front -Y)."""

import propshapes as ps
from propparts import BLACK_DK, GALV, WHITE, back, front


def stop_post(P):
    """Calgary Transit terminal stop post, 3.95 m: square galvanized post, a white route plate 0.55 x 0.6 m at its top and a smaller
    stop plate under it, each a pair front and back; clamps and a dark timetable case. The viewer writes the route and stop
    number 5 mm in front of the plates (viewer/src/map/ground/stopSigns.ts)."""
    ps.box(P.lo, -0.03, 0.03, -0.03, 0.03, 0, 3.95, GALV)
    for x, z0, z1 in ((0.275, 3.33, 3.93), (0.15, 2.8, 3.2)):
        ps.box(P.lo, -x, x, -0.05, 0.05, z0, z1, WHITE, bottom=True)
        for q in (front(-x, x, z0, z1, -0.05), back(-x, x, z0, z1, 0.05)):
            for u0, u1, v0, v1 in ((0, 0.03, 0, 1), (0.97, 1, 0, 1), (0.03, 0.97, 0, 0.03), (0.03, 0.97, 0.97, 1)):
                ps.patch(P.hi, q, u0, u1, v0, v1, BLACK_DK)                             # thin dark edge of each plate
    ps.box(P.md, -0.09, 0.09, -0.075, -0.03, 1.35, 1.8, BLACK_DK, bottom=True)            # timetable case
    ps.patch(P.hi, front(-0.09, 0.09, 1.35, 1.8, -0.075), 0.1, 0.9, 0.06, 0.94, WHITE)
    for z in (2.9, 3.1, 3.45, 3.8):
        ps.box(P.hi, -0.045, 0.045, -0.049, 0.049, z - 0.02, z + 0.02, GALV, bottom=True)
    ps.box(P.hi, -0.11, 0.11, -0.11, 0.11, 0, 0.02, GALV)                                   # base plate
