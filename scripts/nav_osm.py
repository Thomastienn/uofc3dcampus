"""What OpenStreetMap says about the walk itself, for the nav graph (see build_graph.py): raw tags, as data/osm_all.json has them.

The graph keeps them as facts and the viewer reads them (viewer/src/route/ground.ts): a tag that is not there is unknown.
Only tags about walking are copied, as phones download the graph; data/osm_all.json keeps every tag.
"""

import re

WALKING = re.compile(
    r"highway|footway|surface|smoothness|lit|covered|tunnel|incline|width|informal|winter_service|tactile_paving|wheelchair"
    r"|step_count|handrail(:.*)?|ramp(:.*)?|conveying|kerb|barrier|crossing(:.*)?|traffic_signals(:.*)?|button_operated"
    r"|door|automatic_door|entrance")


def pick(tags):
    """The tags about walking."""
    return {k: v for k, v in tags.items() if WALKING.fullmatch(k)}


def facts(ways, elements):
    """({way id: tags}, {walkway node id of the graph: tags}) for the ways of data/osm_paths.json, from the elements of
    data/osm_all.json. A way that is not in there (off the main campus, or gone since) has the few tags of its osm_paths row.
    An entrance's tags are on its exit node (build_graph.py), not also on the end of the walkway there."""
    every = {e["osm"]: e["tags"] for e in elements}
    way = {w["id"]: pick(every.get(f"w{w['id']}", w)) for w in ways}
    ids = {n for w in ways for n in w["nodes"]}
    node = {f"osm/{o[1:]}": pick(t) for o, t in every.items() if o[0] == "n" and int(o[1:]) in ids and "entrance" not in t}
    return way, {n: t for n, t in node.items() if t}


def ramped(tags):
    """Steps with a ramp for wheelchairs on them. ramp:wheelchair=separate is a way of its own, plain ramp=yes may be for bicycles."""
    return tags.get("ramp:wheelchair") == "yes" and tags.get("wheelchair") != "no"
