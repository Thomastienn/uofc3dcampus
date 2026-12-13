"""Facade rules. Name table = general knowledge of the campus; everything else is seeded by type."""
# style: bay m, pier m, spandrel m, depth m, cladding material, rgb (sRGB), glass tint rgb
S = dict(
    precast=(3.0, 0.7, 1.7, .40, "concrete", (.74, .69, .61), (.30, .36, .40)),
    ribbon=(9.0, 0.6, 1.9, .35, "concrete", (.72, .67, .60), (.26, .32, .36)),
    punched=(2.8, 1.4, 1.7, .30, "concrete", (.70, .66, .60), (.28, .33, .37)),
    brick=(3.2, 1.6, 1.6, .25, "brick", (.56, .38, .29), (.28, .33, .37)),
    curtain=(1.5, .09, .30, .14, "metal", (.78, .80, .82), (.36, .50, .60)),
    silver=(3.0, .25, 1.1, .25, "metal", (.80, .81, .82), (.34, .46, .54)),
    fins=(1.3, .22, .60, .50, "concrete", (.80, .77, .71), (.26, .33, .38)),
    blind=(7.0, 5.4, 3.0, .20, "concrete", (.73, .69, .62), (.24, .28, .32)),
    panel=(6.0, 4.6, 2.8, .12, "metal", (.74, .74, .72), (.24, .28, .32)),
    stucco=(3.0, 1.3, 1.5, .25, "stucco", (.80, .75, .67), (.30, .35, .40)),
    parkade=(8.0, .6, 1.2, .30, "concrete", (.70, .68, .64), (.03, .03, .03)),
)
NAMES = [  # substring of OSM name -> style, colour override
    ("MacKimmie Tower", "curtain", (.86, .88, .90)), ("Hunter Student", "curtain", (.82, .84, .86)),
    ("Taylor Family", "curtain", (.84, .85, .85)), ("Taylor Institute", "curtain", (.70, .62, .50)),
    ("Social Sciences", "punched", (.72, .68, .62)), ("Education Tower", "precast", (.75, .71, .64)),
    ("Education Block", "blind", None), ("Earth Sciences", "ribbon", (.68, .62, .54)),
    ("Biological", "ribbon", (.70, .64, .56)), ("Science Theatres", "blind", (.68, .62, .54)),
    ("Science A", "precast", (.70, .64, .55)), ("Science B", "ribbon", (.70, .64, .55)),
    ("Mathematical", "ribbon", (.71, .66, .58)), ("Craigie", "precast", (.73, .68, .60)),
    ("Murray Fraser", "precast", (.70, .60, .50)), ("Professional Fac", "precast", (.73, .66, .57)),
    ("Scurfield", "brick", (.60, .46, .36)), ("Mathison", "curtain", (.66, .56, .44)),
    ("Energy Environment", "curtain", (.82, .84, .85)), ("Information and Comm", "silver", None),
    ("Innovative Tech", "silver", None), ("Engineering Block", "precast", (.68, .64, .58)),
    ("Mechanical Eng", "precast", (.68, .64, .58)), ("Kinesiology", "blind", (.76, .72, .66)),
    ("Olympic Oval", "fins", (.84, .82, .78)), ("Parkade", "parkade", None), ("Hall", "brick", (.60, .44, .34)),
    ("International House", "silver", (.72, .60, .46)), ("MacEwan", "blind", (.74, .66, .56)),
    ("Administration", "precast", (.73, .68, .60)), ("Rozsa", "blind", (.64, .48, .38)),
    ("Theatre", "blind", (.68, .60, .52)), ("Heating Plant", "panel", None), ("Physical Plant", "panel", None),
    ("Cancer", "silver", (.88, .88, .87)), ("McCaig", "silver", None), ("Childrens", "silver", (.80, .70, .58)),
    ("Arena", "panel", None), ("Innovation Hub", "silver", None),
]
TYPES = dict(university=["precast", "ribbon"], apartments=["stucco", "brick", "stucco", "punched"], residential=["stucco", "brick"],
             commercial=["panel", "blind", "silver"], retail=["panel", "blind"], hospital=["silver", "precast"], school=["brick", "blind"],
             office=["silver", "ribbon"], church=["brick", "blind"], hotel=["stucco", "punched"], motel=["stucco"], construction=["silver"],
             industrial=["panel"], warehouse=["panel"], parking=["parkade"], terrace=["stucco"], yes=["panel", "blind", "ribbon", "brick"])
WALLS = [(.83, .80, .74), (.77, .73, .66), (.70, .70, .68), (.62, .66, .68), (.74, .66, .56), (.86, .85, .82), (.60, .55, .49), (.66, .62, .55), (.55, .60, .56)]


def pick(tags, rng):
    n = tags.get("name", "")
    for k, s, c in NAMES:
        if k in n:
            return s, c
    s = rng.choice(TYPES.get(tags.get("building"), TYPES["yes"]))
    c = None
    if s == "stucco":
        c = rng.choice(WALLS)
    elif s == "brick":
        c = rng.choice([(.56, .38, .29), (.62, .48, .38), (.48, .34, .28), (.66, .56, .46)])
    return s, c
