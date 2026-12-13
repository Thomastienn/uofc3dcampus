"""One projection for every layer: transverse Mercator centred on the anchor."""
from pyproj import CRS, Transformer
from config import ANCHOR

LOCAL = CRS.from_proj4(f"+proj=tmerc +lat_0={ANCHOR[0]} +lon_0={ANCHOR[1]} +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +units=m")
_to = Transformer.from_crs(4326, LOCAL, always_xy=True)
_from = Transformer.from_crs(LOCAL, 4326, always_xy=True)


def to_local(lon, lat):
    return _to.transform(lon, lat)


def to_lonlat(x, y):
    return _from.transform(x, y)
