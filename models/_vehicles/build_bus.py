"""Calgary Transit 12 m low-floor city bus for the moving traffic (viewer life/movers/buses.ts), three LOD tiers, in two
liveries: the regular Calgary Transit one (city_bus) and the MAX Orange wrap (city_bus_max).

    flatpak run org.blender.Blender -b --factory-startup --python "$PWD/models/_vehicles/build_bus.py"

Writes models/_vehicles/city_bus.glb, city_bus_md.glb, city_bus_lo.glb, bus.blend, renders/bus.png and the same for
city_bus_max (bus_max.blend, renders/bus_max.png) (propkit, models/_tools/PROPS.md). Not in variants.json, so parked
cars and car traffic never pick it. Frame as the cars: +X right, +Y back, +Z up, front -Y, origin on the ground at the
footprint centre. Facing -Y the driver's right is -X: the doors and the side sign are on -X, the kerb (Canada drives on
the right). In the glb (three.js) frame that is front +z, kerb side -x.
Livery (SOURCES.md): Calgary Transit red front, red roof and upper band, white middle, black window band, red stripe
under the windows, warm grey skirt; MAX Orange: the same red front, orange upper body and roof, white lower body and
"MAX" on both sides. No fleet numbers or ads. The route signs are dark panels (SIGNS): the viewer draws their amber text
(viewer/src/life/movers/signs.ts, which keeps the same numbers).
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, "..", "_tools"), HERE]
import propkit as pk  # noqa: E402
import propshapes as ps  # noqa: E402
import carkit as ck  # noqa: E402
from lettering import letters  # noqa: E402

RED = ("white", (0.85, 0.07, 0.19))           # Calgary Transit red, Pantone 186 (#C8102E), as the CTrain (models/_transit)
ORANGE = ("white", (0.98, 0.52, 0.10))        # MAX Orange line colour, from the 2019 MAX Orange wrap
TAUPE = ("grey_mid", (1.0, 0.90, 0.80))       # warm grey skirt
WHITE = ck.PAINT
SIGN = ("grey_dark", (0.30, 0.30, 0.30))      # unlit LED sign face; the viewer lays the text 7 mm in front
ROOF = ("grey_mid", ps.ONE)

# 40 ft low-floor class (New Flyer Xcelsior XD40 / Nova LFS, most of Calgary Transit's fleet): 12.2 x 2.59 x 3.2 m,
# wheelbase 7.1 m, 305/70R22.5 tyres.
BUS = dict(
    W=1.29, r=0.50, tw=0.30, axles=(-3.75, 3.35), shoulder=2.92, arch=0.58, arch_off=0.008,
    body=[(-6.10, 0.40, 2.85, 0.97), (-5.92, 0.32, 3.00, 1.0), (5.92, 0.32, 3.00, 1.0), (6.10, 0.40, 2.95, 0.97)],
    head=(0.60, 0.76, 0.80, 1.16), tail=(0.95, 1.35, 0.98, 1.18), plate=(0.40, 0.58, 1.24),
    lo_ys=(-6.10, 6.10))
KERB = -1                                     # side the doors are on (-X, the driver's right)
DOORS = ((-5.80, -4.70), (0.55, 1.75))        # front and rear door, kerb side only
PANES = (1.32, 2.42)                          # side window band, z
OFF = 0.008                                   # sign panels stand off the body (over the 4 mm livery patches)
# Sign panels (Blender frame, m): front over the windscreen, kerb side behind the front door, rear route number.
SIGNS = dict(front=dict(y=-6.10 - OFF, x=(-1.00, 1.00), z=(2.57, 2.81)),
             side=dict(x=KERB * (1.29 + OFF), y=(-4.44, -3.64), z=(2.16, 2.38)),
             rear=dict(y=6.10 + OFF, x=(-0.42, 0.42), z=(2.46, 2.70)))
# Liveries: body (roof and front colour), side bands (z0, z1, look) along the flat side, rear bands (z0, z1, half
# width, look), rear top colour, lettering on both sides ((text, cap height, y centre, baseline z) or None).
REGULAR = dict(roof=RED, bands=((0.34, 1.09, TAUPE), (1.09, 1.24, RED), (2.60, 2.92, RED)),
               rear=((0.58, 0.95, 1.24, TAUPE), (1.09, 1.24, 0.96, RED)), top=RED, letters=None, lo=RED)  # a wordmark is over the 600-tri budget
MAX = dict(roof=ORANGE, bands=((1.24, PANES[0], ORANGE), (PANES[1], 2.92, ORANGE), (0.62, 0.68, ORANGE)),
           rear=((1.40, 2.76, 1.24, ORANGE),), top=ORANGE, letters=("MAX", 0.40, 3.20, 2.47), lo=ORANGE)


def minus(y0, y1, holes):
    """[y0, y1] with the hole intervals cut out."""
    out = [(y0, y1)]
    for h0, h1 in holes:
        out = [p for a, b in out for p in ((a, min(b, h0)), (max(a, h1), b)) if p[1] - p[0] > 0.05]
    return out


def side(B, s, y0, y1, z0, z1, look, off=0.004):
    x = s * (BUS["W"] + off)
    ps.face(B, [(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)], look, (s, 0, 0))


def end(B, y, x0, x1, z0, z1, look):
    ps.face(B, [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], look, (0, 1 if y > 0 else -1, 0))


def bus(P, L):
    S = dict(BUS, paint=L["lo"])
    ck.lo_block(P.lo_only, S)
    last = len(S["body"]) - 2
    # front cap and front bevel red, roof and tumblehome in the livery's colour, flat sides white
    ck.body(P.md, S, lambda k, i: ck.TRIM if i == 0 else RED if k <= 0 else WHITE if k > last else
            L["roof"] if i in (2, 3, 4) else WHITE)
    for s in (-1, 1):
        doors = DOORS if s == KERB else ()
        for z0, z1, look in L["bands"]:                                   # livery bands, round the doors
            for a, b in minus(-5.92, 5.92, doors):
                side(P.md, s, a, b, z0, z1, look)
        for a, b in minus(-5.85 if s != KERB else -4.55, 5.20, doors):   # one black window band, as the real bus
            side(P.md, s, a, b, *PANES, ck.GLASS)
        for a, b in doors:
            if s == KERB:
                side(P.md, s, a, b, 0.36, 2.62, ck.GLASS)
        if L["letters"]:
            text, h, yc, z = L["letters"]
            letters(P.hi, text, (s * (BUS["W"] + OFF), yc, z), h, right=(0, s), sw="white")
    ck.wheels(P.md_only, S, 8, 3, hub=False)
    ck.wheels(P.hi, S, 12, 5)
    ck.lamps(P.hi, S)
    yf, yr = -6.104, 6.104
    end(P.md, yf, -1.15, 1.15, 1.02, 2.54, ck.GLASS)                                      # windscreen
    end(P.hi, yf, -1.24, 1.24, 0.40, 0.56, ck.TRIM)                                       # front bumper
    for z0, z1, w, look in L["rear"]:
        end(P.hi, yr, -w, w, z0, z1, look)
    x1, x2 = 1.245, 0.94 * 1.29 * 0.97 - 0.005                                           # rear cap top: side, roof edge
    ps.face(P.md, [(-x1, yr, 2.76), (x1, yr, 2.76), (x1, yr, 2.85), (x2, yr, 2.945), (-x2, yr, 2.945), (-x1, yr, 2.85)],
            L["top"], (0, 1, 0))
    f, sd, r = SIGNS["front"], SIGNS["side"], SIGNS["rear"]
    end(P.md, f["y"], *f["x"], *f["z"], SIGN)
    end(P.md, r["y"], *r["x"], *r["z"], SIGN)
    ps.face(P.md, [(sd["x"], y, z) for y, z in ((sd["y"][1], sd["z"][0]), (sd["y"][0], sd["z"][0]),
                                                 (sd["y"][0], sd["z"][1]), (sd["y"][1], sd["z"][1]))], SIGN, (KERB, 0, 0))
    ps.box(P.md, -0.95, 0.95, 2.40, 5.20, 2.98, 3.24, ROOF)                                  # roof HVAC pod
    for s in (-1, 1):                                                                        # mirrors on arms
        ps.box(P.hi, *sorted((s * 1.05, s * 1.36)), -6.26, -6.06, 2.00, 2.06, ck.TRIM)
        ps.box(P.hi, *sorted((s * 1.30, s * 1.42)), -6.32, -6.20, 1.62, 2.08, ck.TRIM, bottom=True)


if __name__ == "__main__":
    pk.run(HERE, {"city_bus": lambda P: bus(P, REGULAR)}, None, family="vehicles", name="bus")
    pk.run(HERE, {"city_bus_max": lambda P: bus(P, MAX)}, None, family="vehicles", name="bus_max")
