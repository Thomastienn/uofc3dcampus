"""ERR (Energy Resources Research Building) exterior on archkit (models/_tools/REMODEL.md).
OSM way/23647426 (ODbL). Frame: metres, origin = OSM ring centroid, z = 0 = ground at the N
entrance (LiDAR ground: N +0.8 m over its datum; W/S/E sides about 0.8 m lower, hidden by the ground).
Tags: [lidar] NRCan HRDEM 1 m DSM, [seen] KartaView 242940107 (view only, N wing W face) or Esri
tiles (view only), [plan] floor 01 outline, [inferred]. See refpack/REFS.md.
Old modelkit script: git history.
Entrance (no OSM entrance node within 70 m; none cited): N face of the north bump, [inferred]."""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                         # no committable photo exists (refs/SOURCES.md)
CAMERAS = {                      # eye-level entrance camera, 12 m out
    "ent_N": (((-0.5, 70.5, 1.7), (-1.3, 58.5, 1.6), 24.0), (1024, 640)),
}
VIEWS = {}
LO_MERGE = {"cf_trim_dark": "cf_roof_grey", "cf_rooftop_mech": "cf_roof_grey", "cf_glass_clear": "cf_glass_dark",
            "cf_mullion_silver": "cf_glass_dark", "cf_precast_cream": "cf_brick_red"}

# -------------------------------------------------------------------- BUILD ----
BRICK, CREAM, SLOT, ROOFM, COPE, MECH_M = ("cf_brick_red", "cf_precast_cream", "cf_glass_dark",
                                           "cf_roof_grey", "cf_trim_dark", "cf_rooftop_mech")
TOP = 6.0                        # brick to 6.0 m, 2 storeys [seen kv242 ~7 m to fascia top; lidar roof 7.9 over datum, 7.1 over N ground]
PAR = 1.0                        # beige precast fascia band, wall top = 7.0
W_TOP = 4.0                      # west block (room 121): 1 storey + 0.8 fascia [inferred; lidar 4.3-6 m over datum, mixed cells]
W_PAR = 0.8
MECH = [(mk.rect(14.5, -5.3, 3.4, 9.4), 2.3), (mk.rect(21.7, -9.5, 6.6, 6.6), 1.6)]   # roof plant E block [seen Esri; tops 9.3/8.6 m lidar]
FASCIA = (0.95, 0.9, 0.8)        # beige tint on cream precast [seen kv242]
SLOT_Z = (0.3, TOP - 0.2)        # full-height dark slot windows, 0.8 m wide, cream fin beside each, ~4 m bay [seen kv242 N wing W face; rest inferred]
ENT = (0.4, 2.6)                 # N entrance u range on the bump N face [inferred]; bump = lidar full roof height 7.0 (old script: 4.5 m)


def rings():
    main = [tuple(p) for p in O["osm_footprint"][:-1]]               # OSM ring, last (dup) vertex dropped
    i = main.index((-19.53, 6.94))                                   # swap the W block corners for its junction with the core
    main[i:i + 2] = [(-5.0, 6.9), (-5.0, -5.1)]
    west = [(-8.87, 6.9), (-19.53, 6.94), (-19.53, -5.09), (-13.6, -5.2), (-5.0, -5.1), (-5.0, 6.9)]
    return mk.ring(main), mk.ring(west)


def facade(K, w, par, h, other, ent=None):
    """One wall: slots + fins + fascia if exposed, plain brick above the neighbouring lower roof if not."""
    ztop = h + par
    mid = w.p(w.L / 2, 0.3, 0)
    if ak.inside(mid, other):                                        # faces the other block
        if h > W_TOP:                                                # main wall above the W block roof
            w.quad(K, "lo", BRICK, 0, w.L, W_TOP + 0.1, ztop)
            ak.band(K, w, h, ztop, 0.06, CREAM)
        return
    if ent:
        a, b, top = ent
        for u0, u1 in ((0, a), (b, w.L)):
            w.quad(K, "lo", BRICK, u0, u1, 0, ztop)
        w.quad(K, "lo", BRICK, a, b, top, ztop)
    elif w.L < 4.5:
        w.quad(K, "lo", BRICK, 0, w.L, 0, ztop)
    else:
        ops = [(a, b, SLOT_Z[0], SLOT_Z[1]) for a, b in ak.spaced(w.L, 0.8, 4.0, 1.5)]
        ak.punched(K, w, 0, ztop, BRICK, ops, SLOT, depth=0.2)
        ak.piers(K, w, [o[1] + 0.2 for o in ops], 0.25, SLOT_Z[0], h - 0.1, 0.06, CREAM)
    with K.tinted(FASCIA):
        ak.band(K, w, h, ztop, 0.06, CREAM)


def build():
    K = ak.Kit()
    K.tint[BRICK] = (0.95, 0.9, 0.88)
    main, west = rings()
    mw = ak.walls(main)
    vest = min(mw, key=lambda w: (w.a[0] - 0.19) ** 2 + (w.a[1] - 58.46) ** 2)     # N face of the bump, (0.19,58.46) -> (-2.8,58.5)
    for w in mw:
        facade(K, w, PAR, TOP, west, ENT + (3.0,) if w is vest else None)
    for w in ak.walls(west):
        facade(K, w, W_PAR, W_TOP, main)
    ak.parapet(K, main, TOP, PAR, BRICK, COPE, ROOFM)
    ak.parapet(K, west, W_TOP, W_PAR, BRICK, COPE, ROOFM)
    for r, h in MECH:
        ak.prism(K, mk.ring(r), TOP + PAR, TOP + PAR + h, MECH_M, MECH_M)

    # Main entrance, N face of the bump [inferred: no photo; storefront pair, transom, flat canopy, 2 steps]
    e0, e1 = ENT
    ak.entrance(K, vest, e0, e1, z=0.05, doors=2, leaf=0.95, head=2.4, top=3.0, recess=0.3,
                glass="cf_glass_clear", frame="cf_mullion_silver", wall=CREAM, stone=CREAM,
                canopy=dict(out=1.8, z=3.5, fascia=0.25, u=(e0 - 0.2, e1 + 0.2), mat=COPE),
                steps=dict(ground=-0.3, n=2, run=0.35, landing=1.0, u=(e0, e1)), opener=(e1 + 0.1, 0.8))
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Energy Resources Research Building", storeys=2,
                  notes="Massing from LiDAR (HRDEM 2020) and Esri shadows; facade from one view-only KartaView frame "
                        "(N wing W face), other faces inferred. Entrance inferred (no OSM node, no photo).")


if __name__ == "__main__":
    main()
