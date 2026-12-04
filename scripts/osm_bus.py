"""Calgary Transit bus routes from OpenStreetMap route=bus relations (PTv2: one per direction, ways in travel order, then
platforms). fetch_osm.py bus() calls routes(); the viewer bake (viewer/src/life/movers/lines.ts) cuts them to the map.
Check: python3 -m doctest scripts/osm_bus.py"""


def stitch(ways):
    """Member way geometries ([[lat, lon]...]) in member order -> one polyline in travel direction, and how many members did
    not join on (appended at their nearer end). A closed member (roundabout) is ridden on round from where the line enters
    to where the next member leaves.

    >>> stitch([[[0, 1], [0, 0]], [[0, 1], [0, 2]], [[0, 3], [0, 2]]])
    ([[0, 0], [0, 1], [0, 2], [0, 3]], 0)
    >>> stitch([[[0, 0], [0, 1]], [[0, 1], [1, 2], [0, 3], [-1, 2], [0, 1]], [[0, 3], [0, 4]]])
    ([[0, 0], [0, 1], [1, 2], [0, 3], [0, 4]], 0)
    >>> stitch([[[0, 0], [0, 1]], [[5, 5], [0, 2]]])
    ([[0, 0], [0, 1], [0, 2], [5, 5]], 1)
    """
    if not ways:
        return [], 0
    # the first member either way round, whichever joins more of the rest on (its end can touch both ends of the second)
    return min((run(first, ways[1:]) for first in (ways[0], ways[0][::-1])), key=lambda r: r[1])


def run(first, ways):
    """stitch() from the first member as given."""
    line, gaps = list(first), 0
    for i, g in enumerate(ways):
        nxt = ways[i + 1] if i + 1 < len(ways) else None
        end = line[-1]
        if g[0] == g[-1] and end in g[:-1]:
            k = g.index(end)
            ring = g[k:-1] + g[:k + 1]
            j = next((j for j in range(1, len(ring)) if nxt and ring[j] in (nxt[0], nxt[-1])), len(ring) - 1)
            line += ring[1:j + 1]
        elif g[0] == end:
            line += g[1:]
        elif g[-1] == end:
            line += g[::-1][1:]
        else:
            gaps += 1
            d = lambda p: (p[0] - end[0]) ** 2 + (p[1] - end[1]) ** 2
            line += g if d(g[0]) <= d(g[-1]) else g[::-1]
    return line, gaps


def centre(m):
    """A platform member (node, or way with geometry) -> [lat, lon]."""
    pts = m.get("geometry") or [m]
    return [round(sum(p["lat"] for p in pts) / len(pts), 7), round(sum(p["lon"] for p in pts) / len(pts), 7)]


def routes(elements):
    """Overpass route=bus relations (out geom) -> [{osm, ref, name, from, to, ways, line, stops, gaps}] sorted by ref."""
    out = []
    for e in elements:
        t, ms = e.get("tags", {}), e.get("members", [])
        ways = [m for m in ms if m["type"] == "way" and m.get("role", "") == "" and m.get("geometry")]
        line, gaps = stitch([[[p["lat"], p["lon"]] for p in m["geometry"]] for m in ways])
        out.append({"osm": f"relation/{e['id']}", "ref": t.get("ref"), "name": t.get("name"), "from": t.get("from"),
                    "to": t.get("to"), "ways": [m["ref"] for m in ways], "line": line, "gaps": gaps,
                    "stops": [centre(m) for m in ms if m.get("role", "").startswith("platform")]})
    return sorted(out, key=lambda r: (len(r["ref"] or ""), r["ref"] or "", r["osm"]))
