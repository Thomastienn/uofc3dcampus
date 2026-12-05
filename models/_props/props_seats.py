"""Seating kinds: bench, bench_backless, picnic_table, shelter_bench, patio_table, lounger, beach_umbrella. Sizes and looks: refpack/REFS.md.
Frame as propkit (front -Y: the way a sitter faces)."""

import propshapes as ps
from propparts import BLACK, RED, SH_FRAME, SH_WOOD, WHITE, WOOD, WOOD_DK, slats, tilted_slats

FRAME_X = (-0.75, 0.75)
BACK = ((0.203, 0.569), (0.271, 0.892))       # back boards: lower and upper edge (y, z), in front of the frame upright


def _side_plate(B, x, pts, look, t=0.05):
    """Lo stand-in for a side frame: a convex (y, z) outline extruded t along X, no face on the ground."""
    ring = lambda xx: [(xx, y, z) for y, z in pts]
    ps.solid(B, [ring(x - t / 2), ring(x + t / 2)], lambda k, i: None if i == 0 else look, caps=(True, True))


def _bench(P, back):
    """Campus bench 1.8 m: wooden boards on two black steel frames, seat top 0.46 m; with `back` a three-board back
    leaning 10 degrees and armrests (south courtyard), without it heavier planks (Swann Mall)."""
    seat_z = (0.42, 0.46) if back else (0.42, 0.47)
    outline = [(-0.22, 0), (0.2, 0), (0.34, 0.9), (0.29, 0.9), (-0.22, 0.42)] if back else \
        [(-0.22, 0), (0.2, 0), (0.2, 0.43), (-0.22, 0.43)]
    ps.box(P.lo_only, -0.9, 0.9, -0.24, 0.22, *seat_z, WOOD, bottom=True)
    for x in FRAME_X:
        _side_plate(P.lo_only, x, outline, BLACK)
    ps.box(P.md_only, -0.9, 0.9, -0.24, 0.22, *seat_z, WOOD, bottom=True)
    if back:
        tilted_slats(P.lo_only, -0.9, 0.9, *BACK, 0.03, 1, 0)
        tilted_slats(P.md_only, -0.9, 0.9, *BACK, 0.03, 1, 0)
        tilted_slats(P.hi, -0.9, 0.9, *BACK, 0.03, 3, 0.025)
        slats(P.hi, -0.9, 0.9, -0.24, 0.22, *seat_z, 4, 0.02)
    else:
        slats(P.hi, -0.9, 0.9, -0.24, 0.22, *seat_z, 3, 0.02)
    for x in FRAME_X:
        if back:
            ps.tube(P.md, [(-0.2, 0), (-0.2, 0.40), (0.18, 0.40), (0.24, 0.50), (0.32, 0.88)], 0.05, BLACK, x=x,
                    caps=(False, True))
            ps.tube(P.md, [(0.18, 0), (0.18, 0.42)], 0.045, BLACK, x=x)
            ps.tube(P.hi, [(-0.2, 0.40), (-0.2, 0.64), (0.12, 0.66), (0.26, 0.62)], 0.04, BLACK, x=x + (0.02 if x > 0 else -0.02),
                    caps=(True, True))                                                     # armrest
        else:
            ps.tube(P.md, [(-0.2, 0), (-0.2, 0.40), (0.2, 0.40), (0.2, 0)], 0.05, BLACK, x=x)
        for y in (-0.2, 0.18 if back else 0.2):
            ps.box(P.hi, x - 0.04, x + 0.04, y - 0.05, y + 0.05, 0, 0.012, BLACK)          # foot pads


def bench(P):
    _bench(P, True)


def bench_backless(P):
    _bench(P, False)


def _strut(B, x, a, b, t, look):
    """Slanted square leg in the YZ plane at x from a (y, z) on the ground to b, with horizontal ends."""
    sq = lambda y, z: [(x - t / 2, y - t * 0.65, z), (x + t / 2, y - t * 0.65, z), (x + t / 2, y + t * 0.65, z),
                       (x - t / 2, y + t * 0.65, z)]
    ps.solid(B, [sq(*a), sq(*b)], look, caps=(False, False))


def picnic_table(P):
    """Wooden picnic table: 1.8 m top at 0.76 m, two boards a side at 0.46 m, A-frame legs, seat bearers, braces."""
    ps.box(P.lo_only, -0.9, 0.9, -0.38, 0.38, 0.71, 0.76, WOOD, bottom=True)
    for s in (-1, 1):
        ps.box(P.lo_only, -0.9, 0.9, *sorted((s * 0.34, s * 0.71)), 0.42, 0.46, WOOD, bottom=True)
        ps.box(P.md_only, -0.9, 0.9, *sorted((s * 0.45, s * 0.71)), 0.42, 0.46, WOOD, bottom=True)
        slats(P.hi, -0.9, 0.9, *sorted((s * 0.45, s * 0.71)), 0.42, 0.46, 2, 0.02, (WOOD_DK, WOOD))
    ps.box(P.md_only, -0.9, 0.9, -0.38, 0.38, 0.71, 0.76, WOOD, bottom=True)
    slats(P.hi, -0.9, 0.9, -0.38, 0.38, 0.71, 0.76, 5, 0.015)
    for x in (-0.65, 0.65):
        for s in (-1, 1):
            _strut(P.lo_only, x, (s * 0.72, 0), (s * 0.12, 0.73), 0.07, lambda k, i: WOOD_DK if i in (1, 3) else None)
            _strut(P.md, x, (s * 0.72, 0), (s * 0.12, 0.73), 0.07, WOOD_DK)
        ps.box(P.md, x - 0.03, x + 0.03, -0.75, 0.75, 0.36, 0.425, WOOD_DK, bottom=True)    # seat bearer
        ps.box(P.md, x - 0.03, x + 0.03, -0.36, 0.36, 0.66, 0.715, WOOD_DK, bottom=True)    # top cleat
        ps.box(P.hi, x - 0.02, x + 0.02, -0.04, 0.04, 0.42, 0.68, WOOD_DK)                  # centre brace


def shelter_bench(P):
    """Bench inside a bus shelter (bus_shelter), drawn at the shelter's origin as viewer/src/map/ground/dressing.ts:
    2.2 x 0.4 m seat 0.49 m high against the back wall (y 0.25..0.65), three boards on two steel pedestals."""
    ps.box(P.lo_only, -1.1, 1.1, 0.25, 0.65, 0.41, 0.49, SH_WOOD, bottom=True)
    ps.box(P.md_only, -1.1, 1.1, 0.25, 0.65, 0.41, 0.49, SH_WOOD, bottom=True)
    slats(P.hi, -1.1, 1.1, 0.25, 0.65, 0.44, 0.49, 3, 0.02, (SH_WOOD,))
    for x in (-0.8, 0.8):
        ps.box(P.lo, x - 0.03, x + 0.03, 0.38, 0.52, 0, 0.42, SH_FRAME)
        ps.box(P.hi, x - 0.025, x + 0.025, 0.26, 0.64, 0.40, 0.445, SH_FRAME, bottom=True)   # seat rail
        ps.box(P.hi, x - 0.02, x + 0.02, 0.62, 0.67, 0.30, 0.45, SH_FRAME, bottom=True)      # wall bracket
        ps.box(P.hi, x - 0.08, x + 0.08, 0.32, 0.58, 0, 0.012, SH_FRAME)                     # foot plate


COMPOSITE = ("white", (0.62, 0.62, 0.61))       # grey composite patio furniture (Scurfield Hall)
COMPOSITE_DK = ("white", (0.52, 0.52, 0.51))


def patio_table(P):
    """Scurfield Hall patio table (Street View 2023, Esri aerial): grey composite top 4.8 x 0.8 m at 0.76 m on three
    leg frames, and a separate 4.8 m backless bench 0.35 m wide each side, seat 0.46 m."""
    ps.box(P.lo_only, -2.4, 2.4, -0.4, 0.4, 0.71, 0.76, COMPOSITE, bottom=True)
    ps.box(P.md_only, -2.4, 2.4, -0.4, 0.4, 0.71, 0.76, COMPOSITE, bottom=True)
    slats(P.hi, -2.4, 2.4, -0.4, 0.4, 0.71, 0.76, 5, 0.015, (COMPOSITE, COMPOSITE_DK))
    for s in (-1, 1):
        y0, y1 = sorted((s * 0.6, s * 0.95))
        ps.box(P.lo_only, -2.4, 2.4, y0, y1, 0.41, 0.46, COMPOSITE, bottom=True)
        ps.box(P.md_only, -2.4, 2.4, y0, y1, 0.41, 0.46, COMPOSITE, bottom=True)
        slats(P.hi, -2.4, 2.4, y0, y1, 0.41, 0.46, 2, 0.015, (COMPOSITE, COMPOSITE_DK))
        for x in (-2.0, 0.0, 2.0):
            ps.box(P.md, x - 0.04, x + 0.04, y0 + 0.05, y1 - 0.05, 0, 0.41, COMPOSITE_DK)        # bench leg
    for x in (-2.0, 0.0, 2.0):
        ps.box(P.lo_only, x - 0.04, x + 0.04, -0.3, 0.3, 0, 0.71, lambda k, i: COMPOSITE_DK if i in (1, 3) else None)
        ps.box(P.md, x - 0.04, x + 0.04, -0.3, 0.3, 0, 0.71, COMPOSITE_DK)                       # table leg frame


def lounger(P):
    """Scurfield Hall patio lounger (Street View 2023, Esri aerial): grey composite reclining chair 2.0 x 0.7 m, flat bed
    at 0.36 m on two side rails, backrest at the +Y end raised to 0.95 m; front -Y is the way the sitter faces."""
    ps.box(P.lo_only, -0.35, 0.35, -1.0, 0.35, 0.3, 0.36, COMPOSITE, bottom=True)
    ps.box(P.md_only, -0.35, 0.35, -1.0, 0.35, 0.3, 0.36, COMPOSITE, bottom=True)
    slats(P.hi, -0.35, 0.35, -1.0, 0.35, 0.3, 0.36, 6, 0.02, (COMPOSITE, COMPOSITE_DK))
    tilted_slats(P.lo, -0.35, 0.35, (0.35, 0.36), (0.85, 0.95), 0.05, 1, 0, (COMPOSITE,))
    for x in (-0.31, 0.31):
        ps.box(P.lo_only, x - 0.03, x + 0.03, -0.95, 0.8, 0, 0.3, lambda k, i: COMPOSITE_DK if i in (1, 3) else None)
        ps.box(P.md, x - 0.03, x + 0.03, -0.95, 0.8, 0, 0.3, COMPOSITE_DK)                       # side rail


def beach_umbrella(P):
    """Open beach umbrella 2.1 m (Bermuda Shorts Day, life/seasonal.ts): canopy 2 m across in red and white
    stripes on a dark pole; the viewer tints the white stripes per instance."""
    look = lambda k, i: WHITE if i < 0 else (RED, WHITE)[i % 2]
    for B, n in ((P.lo_only, 8), (P.md_only, 12), (P.hi, 16)):
        ps.cyl(B, 0, 0, [(1.0, 1.74), (0.03, 2.02)], look, n=n, caps=(True, True))                # canopy
    ps.cyl(P.lo_only, 0, 0, [(0.02, 0), (0.02, 1.74)], BLACK, n=4, caps=(False, False))
    ps.cyl(P.md, 0, 0, [(0.02, 0), (0.02, 1.74)], BLACK, n=6, caps=(False, False))               # pole
    ps.cyl(P.md, 0, 0, [(0.012, 2.02), (0.012, 2.1)], BLACK, n=6)                                 # finial
