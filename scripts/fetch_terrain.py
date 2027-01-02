"""Bare-ground terrain under the main campus -> data/terrain.json (viewer bake.ts and main.ts).

Usage: python3 scripts/fetch_terrain.py   (needs rasterio: pip install rasterio)

Source: NRCan HRDEM 1 m mosaic, bare-earth DTM (LiDAR "Calgary West", 2020), Open Government Licence - Canada.
Only the campus window of the 186 GB cloud-optimised GeoTIFF is read, over HTTP range requests.
- window: x0, z0, nx, nz cells of STEP m (x east, z south, build_layout.py origin); the ground spans the cell centres
- tin: the ground the viewer draws and drapes the map over, an adaptive mesh (rtin.py) on a LAT m lattice of the
  1 m data: small triangles where the ground bends, at most TOL m off it (tighter near the buildings)
- buildings: y of each building's ground floor (models and floors stand on it): measured in data/floor_levels.json,
  else from the 1 m data; the ground within FLAT of a footprint is levelled to it, so the slope does not cut through
  its ground-floor plan, and the steps this leaves between two walls are evened out; the doors listed in data/floor_levels.json get the real ground back
Footprints farther than NEAR from the origin (Spy Hill, downtown, the observatory) are not covered: flat at y = 0.
"""

import json
import os
from datetime import date
from pathlib import Path

import numpy as np
import shapely
from scipy import ndimage
from shapely.geometry import LineString, Point, Polygon, box

import build_layout  # lat/lon -> world metres
import rtin

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
DTM = "/vsicurl/https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/3_3-mosaic-1m-dtm.tif"
NEAR = 2000.0  # m from the origin: main campus, Foothills, the Oval
MARGIN = 450.0  # m past the footprints: fetch_osm.py GROUND_RADIUS (400 m) map, and some
STEP = 16  # m, window cell (the extent fetch_satellite.py and fetch_trees.py cover)
LAT = 2  # m, mesh lattice: each point the mean of LAT x LAT 1 m samples
# m, the mesh's largest height error: TOL[0] within TOL_AT[0] m of a footprint, rising to TOL[1] past TOL_AT[1]
TOL, TOL_AT = (0.2, 1.0), (50.0, 300.0)
TRACK_TOL, TRACK_AT = 0.15, 6.0  # m: the error allowed within TRACK_AT m of a light rail line, so its bed lies on the real ground
RIM = 2.0  # m outside the walls, where the base height is sampled
BASE_PCT = 10  # percentile of the ground around the walls taken as the base
FLAT, RAMP = 4.0, 8.0  # m around a footprint levelled to its base, then m back to the real ground
# m, ground this far below a measured base keeps its height (lower doors: ENG courtyard, SS east B1, CHD);
# 0.75 vs 1.0 at 12 m: 1 m DTM float samples +9, buried samples -422 (local/ground/padexp.py metric)
DROP = 0.75
WALL, EVEN = 2.9, 12  # m from a footprint the levelled ground stays as it is; rounds its steps farther off are evened out in
KINK = (0.25, 0.15, 7.0)  # m a lattice point lies off the line between its neighbours that makes a kink, and that the real ground may there; m round it evened out
SILL = (3.0, 8.0)  # m from a listed door (floor_levels.json) level with its floor, then where the real ground is met
# built over since the 2020 LiDAR: world box (x0, z0, x1, z1) -> finished grade in m above datumM; the DTM there is
# the dig. shortcut: hand-drawn boxes from the dtm1m pit outline and 2026 Street View, redo with a newer DTM
FILLS = {
    "HNSC": ((24, -8, 90, 44), -0.9),  # pit to -5.3; doors at grade -0.6..-1.0
    "MTH": ((326, 64, 406, 166), -2.3),  # pit to -4.9 (SH SE face, MTH; west edge at x 326-352 to -3.5); plaza = SH/MTH floor 01
}
# squares laid since the 2020 LiDAR: world outline -> finished grade in m above datumM, laid over the dig and over the levelling round the walls
SQUARES = {
    # east of Mathison Hall, up to its loop road: 3.8 m over floor 01 by the fitted photos (models/MTH/refpack/REFS.md E0), as is the loop road in the LiDAR (1.5)
    # Runs under the colonnade to the glass and a step into Scurfield Hall, so the steps of the lattice lie behind walls
    "MTH": ([(383.3, 120.4), (372, 101.5), (374.5, 98.4), (381.8, 94), (392.5, 88), (388.3, 81.8), (407.2, 70.8), (410.5, 74), (412, 84), (413, 93), (410, 99), (409, 106), (413, 120),
             (420, 137), (424, 143), (424, 152), (419, 161), (409, 161), (405.4, 159.4), (396.3, 144.4)], 1.5),
    # the lawn behind the wall the way down under MacEwan Student Centre goes through: level in the LiDAR from 1 m behind it, which the lattice makes a slope
    "MSC": ([(-162, -105), (-156, -105), (-156, -89), (-162, -89)], 3.9),
}
# level paving where the levelling round two walls meets, which leaves a step or a spike in it: world outline -> the LiDAR's grade in m above datumM,
# blended over SEAM m into the ground round it
MEETS = {
    "TFDL west door": ([(-24, 66), (-17, 64), (-9, 72), (-14.9, 76.3), (-22.3, 80)], -0.1),  # the box of Craigie Hall G, which has no outline, lies over the square
    "TFDL south wall": ([(13, 118.5), (18, 118.5), (18, 125), (13, 125)], -0.95),
}
SEAM = 6.0
# ways down between two walls, which the lattice makes a gutter with banks: world box (x0, z0, x1, z1) between the walls, and the LiDAR's grade
# along x in m above datumM, [x, y] at its bends. Over the tunnel mouth, (-162, -97) in the routing graph, it has the grade too
DOWN = [((-208, -103, -161, -93), [(-208, 2.7), (-200, 2.3), (-164, 0.4)])]
# the stations' level track (viewer/src/map/ground/rail/survey.ts STATIONS): a point on the platform, m from its ground up to the rail heads,
# the track's ends. The LiDAR smears the platform over the rails beside it.
STATIONS = [((487.8, -232.8), -0.01, (522.9, -160.7), (473.2, -261.1)), ((-146.6, -1020.0), -0.5, (-100.5, -980.4), (-209.8, -1074.1))]
TRENCH = 3.0, 25.0, 0.3  # m from a track's centre, m past its level part, m under the rail heads: the ground there stands no higher


def base(h, x0, z0, ring):
    """Ground-floor y: low percentile of the ground just outside the walls (1 m data, metres above sea level).
    Rounded to the grid's decimetres in main(), so a pad is exactly at its building's base.
    shortcut: a hillside building stands on its downhill side (uphill walls go into the slope), so a building
    entered on 02 from uphill is drawn right but its floor numbers do not say so; data/floor_levels.json overrides it."""
    rim = ring.buffer(RIM).exterior
    pts = [rim.interpolate(d) for d in np.arange(0, rim.length, 1.0)]
    v = [h[int(p.y - z0), int(p.x - x0)] for p in pts if 0 <= p.y - z0 < h.shape[0] and 0 <= p.x - x0 < h.shape[1]]
    v = [x for x in v if np.isfinite(x)]
    return float(np.percentile(v, BASE_PCT)) if v else None


def fill(h, x0, z0, datum):
    """Raise the 1 m ground in FILLS to at least its finished grade (h: metres above sea level, row = z, col = x)."""
    h = h.copy()
    for (a, b, c, d), y in FILLS.values():
        win = h[int(b - z0):int(d - z0), int(a - x0):int(c - x0)]
        win[...] = np.fmax(win, y + datum)
    return h


def lattice(h, nx, nz):
    """The 1 m data (rows z, cols x, from the window corner) averaged onto the mesh lattice, from the first cell centre:
    (nz - 1) * STEP / LAT + 1 rows."""
    w, d, o = (nx - 1) * STEP // LAT + 1, (nz - 1) * STEP // LAT + 1, STEP // 2 - LAT // 2
    return np.nanmean(h[o:o + d * LAT, o:o + w * LAT].reshape(d, LAT, w, LAT), axis=(1, 3))


def pads(lat, gx, gz, near, bases, measured):
    """Level the ground around the footprints (lat: lattice from (gx, gz), bases: metres above datumM): within FLAT m
    of a footprint a point takes the nearest one's base, so touching buildings each stand on their own base up to the
    line between them, then blends back to the real ground over RAMP m. Returns a copy."""
    out, dist, r = lat.copy(), np.full(lat.shape, np.inf), FLAT + RAMP
    for k, y in bases.items():
        x0, z0, x1, z1 = near[k].bounds
        i0, j0 = max(int((x0 - r - gx) // LAT), 0), max(int((z0 - r - gz) // LAT), 0)
        i1, j1 = min(int((x1 + r - gx) // LAT) + 2, lat.shape[1]), min(int((z1 + r - gz) // LAT) + 2, lat.shape[0])
        if i0 >= i1 or j0 >= j1:
            continue
        X, Z = np.meshgrid(gx + np.arange(i0, i1) * LAT, gz + np.arange(j0, j1) * LAT)
        d, real = shapely.distance(near[k], shapely.points(X, Z)), lat[j0:j1, i0:i1]
        w = np.clip((r - d) / RAMP, 0, 1) * (d < dist[j0:j1, i0:i1])
        # a measured base can stand a storey above the real ground on the downhill side: keep that ground, not a
        # plinth over the building's lower doors (an estimated base is the low ground already)
        w = np.where((real < y - DROP) & (k in measured), 0, w)
        out[j0:j1, i0:i1] = np.where(d < dist[j0:j1, i0:i1], real + w * (y - real), out[j0:j1, i0:i1])
        dist[j0:j1, i0:i1] = np.minimum(d, dist[j0:j1, i0:i1])
    return out


def evened(out, lat, gx, gz, near, keep):
    """Take the steps and spikes out of the ground between walls, which pads() leaves where two bases meet and where it stops at low ground. Within
    KINK[2] m of a bend the real ground (lat) lacks, what pads() added to it is spread among the points round about. The ground within WALL m of a
    footprint and where `keep` is stays. Returns a copy."""
    from rasterio import features
    from rasterio.transform import from_origin

    def bend(a):
        p = np.pad(a, 1, mode="edge")
        return np.maximum(abs(a - (p[:-2, 1:-1] + p[2:, 1:-1]) / 2), abs(a - (p[1:-1, :-2] + p[1:-1, 2:]) / 2))

    at = from_origin(gx - LAT / 2, gz - LAT / 2, LAT, -LAT)
    still = (features.rasterize([r.buffer(WALL) for r in near.values()], out_shape=lat.shape, transform=at) > 0) | keep
    kinks = (bend(out) > KINK[0]) & (bend(lat) < KINK[1])
    still |= ndimage.distance_transform_edt(~kinks) * LAT > KINK[2]
    still |= ndimage.maximum_filter(bend(lat), 7) > KINK[0]  # by a bank or a dig of 2020 the sum of the two would bend as the real ground does
    add = out - lat
    for _ in range(EVEN):
        add = np.where(still, add, ndimage.uniform_filter(add, 3, mode="nearest"))
    return lat + add


def squares(out, gx, gz):
    """Lay SQUARES: the ground in each stands no lower than its grade. Changes `out`."""
    X, Z = np.meshgrid(gx + np.arange(out.shape[1]) * LAT, gz + np.arange(out.shape[0]) * LAT)
    for ring, y in SQUARES.values():
        at = shapely.contains_xy(Polygon(ring), X, Z)
        out[at] = np.maximum(out[at], y)


def meets(out, gx, gz):
    """Lay MEETS. Changes `out`."""
    X, Z = np.meshgrid(gx + np.arange(out.shape[1]) * LAT, gz + np.arange(out.shape[0]) * LAT)
    for ring, y in MEETS.values():
        out += np.clip(1 - shapely.distance(Polygon(ring), shapely.points(X, Z)) / SEAM, 0, 1) * (y - out)


def ways_down(out, gx, gz):
    """Lay DOWN: the ground between the walls at the grade of the way. Changes `out`."""
    X, Z = np.meshgrid(gx + np.arange(out.shape[1]) * LAT, gz + np.arange(out.shape[0]) * LAT)
    for (x0, z0, x1, z1), grade in DOWN:
        at = (X >= x0) & (X <= x1) & (Z >= z0) & (Z <= z1)
        out[at] = np.interp(X[at], *zip(*grade))


def sills(out, lat, gx, gz, near, doors):
    """Bring the real ground (lat) back to the doors a pad cut off (floor_levels.json "doors", y in metres above datumM):
    within `reach` m of a door the real ground stands again, met by the door's own floor within SILL m. Inside the walls
    only the ground right behind the door moves, and ground that falls: a hill would cover the ground floor's plan. Changes `out`."""
    X, Z = np.meshgrid(gx + np.arange(lat.shape[1]) * LAT, gz + np.arange(lat.shape[0]) * LAT)
    walls = shapely.unary_union(list(near.values()))
    for q in doors:
        r = np.hypot(X - q["x"], Z - q["z"])
        at = r < q["reach"]
        at[at] = (r[at] < SILL[0]) | (lat[at] < out[at]) | ~shapely.contains_xy(walls, X[at], Z[at])
        d, flat = r[at], np.clip((SILL[1] - r[at]) / (SILL[1] - SILL[0]), 0, 1)
        ground = lat[at] + flat * (q["y"] - lat[at])
        out[at] += np.clip((q["reach"] - d) / RAMP, 0, 1) * (ground - out[at])


def tolerance(shape, gx, gz, near, tracks=()):
    """Per lattice point, the mesh's allowed height error (TOL, TOL_AT) by its distance from the nearest footprint; TRACK_TOL by a track."""
    from rasterio import features
    from rasterio.transform import from_origin
    inside = features.rasterize(near.values(), out_shape=shape, transform=from_origin(gx - LAT / 2, gz - LAT / 2, LAT, -LAT))
    d = ndimage.distance_transform_edt(inside == 0) * LAT
    tol = TOL[0] + (TOL[1] - TOL[0]) * np.clip((d - TOL_AT[0]) / (TOL_AT[1] - TOL_AT[0]), 0, 1)
    if len(tracks):
        by = features.rasterize([t.buffer(TRACK_AT) for t in tracks], out_shape=shape, transform=from_origin(gx - LAT / 2, gz - LAT / 2, LAT, -LAT))
        tol = np.where(by, np.minimum(tol, TRACK_TOL), tol)
    return tol.astype(np.float32)


def tracks():
    """The light rail lines of data/osm_ground.json in world metres."""
    lines = json.loads((DATA / "osm_ground.json").read_text())["lines"]
    return [LineString(build_layout.to_world(l["line"])) for l in lines if l["kind"] == "rail" and l["tags"]["railway"] == "light_rail"]


def trench(out, gx, gz, lines):
    """Lower the ground along the stations' level track under the rails (STATIONS, TRENCH). Changes `out`."""
    X, Z = np.meshgrid(gx + np.arange(out.shape[1]) * LAT, gz + np.arange(out.shape[0]) * LAT)
    near = shapely.distance(shapely.union_all(lines), shapely.points(X, Z)) < TRENCH[0]
    for (x, z), rail, a, b in STATIONS:
        head = out[round((z - gz) / LAT), round((x - gx) / LAT)] + rail
        at = near & (shapely.distance(LineString([a, b]), shapely.points(X, Z)) < 9 + TRENCH[1])  # 9 m: half the width of the two tracks
        out[at] = np.minimum(out[at], head - TRENCH[2])


def tin(lat, tol):
    """Adaptive mesh of the lattice (rtin.py; padded to a power-of-2 square by its edge heights, triangles wholly past
    the lattice dropped): its used points [i, j, dm, ...] (dm: lat in decimetres) and triangles [a, b, c, ...] (indices
    into the points; hypotenuse a-b, right angle c)."""
    d, w = lat.shape
    n = 1 << int(np.ceil(np.log2(max(w, d) - 1)))
    pad = lambda a: np.pad(a, ((0, n + 1 - d), (0, n + 1 - w)), mode="edge")
    t = rtin.mesh(pad(lat), pad(tol), lambda ax, ay, bx, by, cx, cy: (np.minimum(np.minimum(ax, bx), cx) < w - 1) &
                  (np.minimum(np.minimum(ay, by), cy) < d - 1)).reshape(-1, 2)
    hm = pad(np.round(lat * 10).astype(int))
    keys, idx = np.unique(t[:, 1] * (n + 1) + t[:, 0], return_inverse=True)
    i, j = keys % (n + 1), keys // (n + 1)
    return n, np.stack([i, j, hm[j, i]], 1).ravel().tolist(), idx.tolist()


def main():
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.transform import from_origin
    from rasterio.vrt import WarpedVRT

    osm = {b: Polygon(build_layout.to_world(f["ring"])) for b, f in json.loads((DATA / "osm.json").read_text())["buildings"].items()}
    layout = json.loads((DATA / "layout.json").read_text())["buildings"]
    # buildings without an OSM way (Craigie Hall's wings): their layout box
    rings = osm | {b: box(e["center"][0] - e["size"][0] / 2, e["center"][1] - e["size"][1] / 2,
                          e["center"][0] + e["size"][0] / 2, e["center"][1] + e["size"][1] / 2)
                   for b, e in layout.items() if b not in osm and e["status"] == "placed"}
    near = {b: r for b, r in rings.items() if r.centroid.distance(Point(0, 0)) < NEAR}
    b = np.array([r.bounds for r in near.values()])  # minx, minz, maxx, maxz
    x0, z0 = np.floor(b[:, 0].min() - MARGIN), np.floor(b[:, 1].min() - MARGIN)
    nx, nz = int(np.ceil((b[:, 2].max() + MARGIN - x0) / STEP)), int(np.ceil((b[:, 3].max() + MARGIN - z0) / STEP))
    w, hgt = nx * STEP, nz * STEP
    # world metres as a projection: equirectangular about LAT0/LON0 (north up, so z = -y)
    world = (f"+proj=eqc +lat_ts={build_layout.LAT0} +lat_0={build_layout.LAT0} +lon_0={build_layout.LON0} "
             f"+R={build_layout.EARTH_R} +units=m +no_defs")
    os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
    with rasterio.open(DTM) as src, WarpedVRT(src, crs=world, transform=from_origin(x0, -z0, 1, 1), width=w, height=hgt,
                                              resampling=Resampling.bilinear, src_nodata=src.nodata, nodata=np.nan) as vrt:
        h = vrt.read(1, out_dtype="float32")  # row r = world z0 + r + 0.5, column c = x0 + c + 0.5
    print(f"read {w} x {hgt} m, {np.isnan(h).mean():.1%} without data")
    doc = build(h, x0, z0, nx, nz, near, layout)
    (DATA / "terrain.json").write_text(json.dumps(doc, separators=(",", ":")))
    t = doc["tin"]
    print(f"wrote data/terrain.json: {len(t['t']) // 3} triangles on {len(t['v']) // 3} points of a {LAT} m lattice, "
          f"datum {doc['datumM']} m, {len(doc['buildings'])} building bases")


def build(h, x0, z0, nx, nz, near, layout):
    """data/terrain.json from the 1 m data h (metres above sea level, row = world z0 + r + 0.5, col = x0 + c + 0.5)."""
    datum = round(float(h[int(-z0), int(-x0)]), 1)  # ground at the origin is y = 0
    h = fill(h, x0, z0, datum)
    bases = {k: round(v - datum, 1) for k, r in sorted(near.items()) if (v := base(h, x0, z0, r)) is not None}
    # measured floor 01 height -> base: the y of the layout's floor 01 (F01, or F1) lands on it
    file = json.loads((DATA / "floor_levels.json").read_text())
    levels, doors = file["buildings"], file["doors"]
    one = lambda k: next(f["y"] for i, f in layout[k]["floors"].items() if i in (f"{k}/F01", f"{k}/F1"))
    measured = {k: round(v["floor01_y"] - one(k), 1) for k, v in levels.items() if k in near}
    bases |= measured
    gx, gz = x0 + STEP / 2, z0 + STEP / 2  # lattice point (0, 0)
    lat = lattice(h, nx, nz) - datum
    lat = np.where(np.isfinite(lat), lat, 0)  # shortcut: a hole in the LiDAR is drawn at the datum
    sites = {s["name"]: s for s in json.loads((DATA / "worksites_manual.json").read_text())["sites"] if "floor" in s}  # up since the LiDAR, on no plan
    near = near | {k: Polygon(build_layout.to_world(s["roofs"][0])) for k, s in sites.items()}
    ground = pads(lat, gx, gz, near, bases | {k: s["floor"] for k, s in sites.items()}, measured)
    padded = ground.copy()
    sills(ground, lat, gx, gz, near, doors)
    ground = evened(ground, lat, gx, gz, near, ground != padded)
    squares(ground, gx, gz)
    meets(ground, gx, gz)
    ways_down(ground, gx, gz)
    rails = tracks()
    trench(ground, gx, gz, rails)
    n, v, t = tin(ground, tolerance(lat.shape, gx, gz, near, rails))
    return {"source": "NRCan HRDEM 1 m mosaic DTM (LiDAR Calgary West 2020), Open Government Licence - Canada", "fetched": date.today().isoformat(),
            "note": "window: nx x nz cells of step m from (x0, z0), the ground spans their centres; tin: adaptive mesh "
                    "(scripts/rtin.py) on a lattice of step m from (x0, z0), an n x n tile cut to w x h cells, points "
                    "[i, j, decimetres above datumM, ...], triangles [a, b, c, ...] (hypotenuse a-b, right angle c); "
                    "buildings: ground-floor y in metres above datumM",
            "datumM": datum, "x0": x0, "z0": z0, "step": STEP, "nx": nx, "nz": nz, "buildings": bases,
            "tin": {"x0": gx, "z0": gz, "step": LAT, "n": n, "w": lat.shape[1] - 1, "h": lat.shape[0] - 1, "v": v, "t": t}}

if __name__ == "__main__":
    main()
