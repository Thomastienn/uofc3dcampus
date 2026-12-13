"""Stage 2: cut the Geofabrik extract into layers, in local metres."""
import pickle
import osmium
import osmium.geom
import shapely
from shapely import wkb
from shapely.ops import transform
from config import CACHE, FULL_HALF
from geo import to_local, to_lonlat

W, S = to_lonlat(-FULL_HALF, -FULL_HALF)
E, N = to_lonlat(FULL_HALF, FULL_HALF)
PBF = CACHE / "alberta.osm.pbf"
KEEP = ("building", "building:part", "highway", "railway", "waterway", "natural", "landuse", "leisure", "amenity", "barrier")
fab = osmium.geom.WKBFactory()
box = shapely.box(-FULL_HALF, -FULL_HALF, FULL_HALF, FULL_HALF)
out = {"areas": [], "lines": [], "points": []}


def add(kind, obj, hexwkb):
    g = transform(to_local, wkb.loads(hexwkb, hex=True))
    if g.intersects(box):
        out[kind].append((f"{obj.type_str()}{obj.id}", dict(obj.tags), g))


fp = osmium.FileProcessor(PBF).with_locations().with_areas().with_filter(osmium.filter.KeyFilter(*KEEP))
bad = 0
for o in fp:
    try:
        if o.is_area():
            x = next(iter(o.outer_rings()))[0]
            if W - .05 < x.lon < E + .05 and S - .05 < x.lat < N + .05:
                add("areas", o, fab.create_multipolygon(o))
        elif o.is_way():
            x = o.nodes[0]
            if W - .05 < x.lon < E + .05 and S - .05 < x.lat < N + .05 and ("highway" in o.tags or "railway" in o.tags or "waterway" in o.tags or "barrier" in o.tags):
                add("lines", o, fab.create_linestring(o))
        elif o.is_node() and W < o.lon < E and S < o.lat < N:
            add("points", o, fab.create_point(o))
    except (RuntimeError, StopIteration, osmium.InvalidLocationError):  # broken geometry in the extract
        bad += 1
pickle.dump(out, open(CACHE / "osm.pkl", "wb"))
b = [a for a in out["areas"] if "building" in a[1]]
print({k: len(v) for k, v in out.items()}, "buildings", len(b), "height", sum("height" in a[1] for a in b),
      "levels", sum("building:levels" in a[1] for a in b), "parts", sum("building:part" in a[1] for a in out["areas"]), "skipped", bad)
