"""Stage 6: buildings. Heights and roof massing measured from lidar; facades and house roofs by rule.
Large buildings are in bigbuild.py, houses in house.py, what both use in buildkit.py; the outer city's plain blocks are here."""
import json
import math
import pickle
import random
from collections import Counter
import numpy as np
import shapely
from bigbuild import big
from buildkit import B, BX, Z0, dsm1, dsm4, dtm1, dtm4, flat_top, ground, jit, lin, samp, stat, wall
from config import CACHE, FULL_HALF, INNER_R, SEED
from house import house
from meshkit import boxes, polys
from styles import WALLS

HOUSE = {"house", "detached", "garage", "garages", "shed", "semidetached_house", "bungalow", "cabin", "farm"}


def main():
    osm = pickle.load(open(CACHE / "osm.pkl", "rb"))
    bl = [(i, t, shapely.make_valid(g)) for i, t, g in osm["areas"] if "building" in t and t.get("location") != "underground"]
    src = Counter(); info = []
    for i, tags, g in bl:
        for poly in polys(g):
            if poly.area < 8:
                continue
            cx, cy = poly.centroid.coords[0]
            if max(abs(cx), abs(cy)) > FULL_HALF:
                continue
            rng = random.Random(f"{SEED}{i}")
            r = math.hypot(cx, cy); detail = r < INNER_R
            x0, y0, x1, y1 = poly.bounds; st = 1. if detail else 2.
            G = np.stack(np.meshgrid(np.arange(x0 + st / 2, x1, st), np.arange(y0 + st / 2, y1, st)), -1).reshape(-1, 2)
            G = G[shapely.contains_xy(poly, G[:, 0], G[:, 1])] if len(G) else G
            if not len(G):
                G = np.array([[cx, cy]])
            a, b = (dsm1, dtm1) if detail else (dsm4, dtm4)
            h = samp(a, G[:, 0], G[:, 1]) - samp(b, G[:, 0], G[:, 1])
            m = float(np.percentile(h, 90 if poly.area > 300 else 95)); med = float(np.median(h))
            tag = tags.get("height", "").replace("m", "").strip(); lv = tags.get("building:levels", "")
            th = float(tag) if tag.replace(".", "", 1).isdigit() else float(lv) * 3.5 if lv.replace(".", "", 1).isdigit() else 0
            hover = 0
            site = th > 0 and float(h.max()) > 15 and float((h < 3).mean()) > .35  # bare ground plus crane hits
            if site:
                print("construction site in lidar:", tags.get("name", i), th)
            link = th > 0 and tags["building"] == "bridge"  # a thin link picks up the walls of its tall neighbours
            if site or link or med < 2.0 or (th > 9 and float(h.max()) < .6 * th):  # built after the lidar flight
                if not th and med < 2.0 and m < 2.2 and tags["building"] not in ("garage", "shed"):
                    th = 3.2 if poly.area < 120 else 6. if poly.area < 450 else 9.
                if th:
                    hover = th
            src["osm tag" if hover and (tag or lv) else "default" if hover else "lidar"] += 1
            H = hover or max(m, 2.4)
            info.append((cx, cy, H, poly.area, hover > 0))
            small = tags["building"] in HOUSE or (poly.area < 420 and H < 11 and tags["building"] in ("yes", "residential", "terrace"))
            if small and poly.area < 900:
                house(poly, H, rng, detail, tags)
            elif detail:
                big(shapely.geometry.polygon.orient(poly.simplify(.2)), tags, H, rng, hover)
            else:
                p = poly.simplify(.8)
                for p in polys(p):
                    p = shapely.geometry.polygon.orient(p)
                    e = np.asarray(p.exterior.coords); gg = ground(*e[:, :2].T); zg = float(np.median(gg)); lo = float(gg.min()) - .6
                    col = [*lin(jit(rng.choice(WALLS + [(.45, .52, .58), (.40, .47, .52)] * (4 if H > 45 else 0)), rng)), rng.random()]
                    flat_top(p, zg + H, zg, col, "outroof")
                    for ring in [p.exterior, *p.interiors]:
                        c = np.asarray(ring.coords)
                        for s, f in zip(c[:-1], c[1:]):
                            wall("outwall", s, f, lo, lo, zg + H, zg + H, col, 1, 1, zg)
                stat["blocks"] += 1
            stat["inner" if detail else "outer"] += 1
    for mat, L in BX.items():
        if not L:
            continue
        p, d, t0, t1, z0, z1, dep, back, col = (np.array([x[k] for x in L], "f8") for k in range(9))
        q, uv = boxes(p, d, t0, t1, z0, z1, dep, back)
        B["stucco" if mat == "frame" else mat].bulk(q, uv, 4, np.repeat(col, 6, 0))
    (CACHE / "mesh").mkdir(exist_ok=True)
    tris = {k: b.save(CACHE / "mesh" / f"b_{k}.npz") for k, b in B.items() if b.v}
    np.save(CACHE / "buildings.npy", np.array(info)); json.dump({"z0": Z0}, open(CACHE / "z0.json", "w"))
    print("height source", dict(src)); print(dict(stat)); print("tris", tris, sum(tris.values()))
    assert stat["open_roofs"] == 0, "pitched roof left open"


main()
