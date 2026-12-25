"""The walls of a scanned floor plan, as straight lines in its pixels (used by trace_raster.py)."""

import math

import cv2
import numpy as np
import shapely
from shapely.ops import substring

WALL_M = 1.4  # shortest straight line kept as a wall
COARSE = 0.07  # m per pixel: a scan coarser than this (ENE, LSIH) shows a thin wall in ink as light as FAINT, and its line breaks up
FAINT = 210  # as light are desks and seats there: such a line is a wall only between two spaces
BESIDE_M = 0.5  # looked for this far to each side of it
BREAK_M = 4.0  # longest break in a wall
TURNS = np.radians((0, 1.5, -1.5, 3, -3, 5, -5, 7, -7))  # how far off its wall a short line of coarse pixels runs


def find(dark, faint, owner, mpx):
    """The walls [(x0, y0, x1, y1) px]. dark, faint: bool masks, where the scan has ink dark enough for a wall, and any as light as FAINT;
    owner: pixel -> space, -1 outside the building, 0 for what is no floor (a wall, a desk); mpx: metres per pixel."""
    lines = straight(dark, mpx)
    if mpx <= COARSE:
        return lines
    return mended(lines + parting(straight(faint, mpx), lines, owner, mpx), faint, mpx)


def outside(rings, walls):
    """The walls less what of them lies in the rings. Taken out here, not out of the ink: straight() draws its samples from all the ink,
    so any less of it moves lines anywhere on the floor."""
    left = shapely.difference(shapely.linestrings(np.array(walls, float).reshape(-1, 2, 2)), shapely.union_all([shapely.Polygon(r) for r in rings]))
    return [tuple(np.rint(l.coords).astype(int).ravel().tolist()) for l in shapely.get_parts(left) if l.length >= 1]


def straight(ink, mpx):
    """The straight lines in it, WALL_M or longer."""
    lines = cv2.HoughLinesP(ink.astype(np.uint8) * 255, 1, np.pi / 360, 25, minLineLength=WALL_M / mpx, maxLineGap=2)
    return [] if lines is None else [tuple(map(int, l)) for l in lines.reshape(-1, 4)]


def parting(lines, walls, owner, mpx):
    """Those of `lines` that part two spaces, or one from outside, and are not in `walls` yet."""
    known, out = np.zeros(owner.shape, np.uint8), []
    for x0, y0, x1, y1 in walls:
        cv2.line(known, (x0, y0), (x1, y1), 1, 3)
    for l in lines:
        a, b = np.array(l[:2], float), np.array(l[2:], float)
        at, aside = a + np.linspace(0.1, 0.9, 9)[:, None] * (b - a), (b - a)[::-1] * (1, -1) / math.dist(a, b) * BESIDE_M / mpx
        on, left, right = (m[tuple(np.clip(np.rint(at + s * aside).astype(int)[:, ::-1], 0, np.array(m.shape) - 1).T)]
                           for m, s in ((known, 0), (owner, 1), (owner, -1)))
        if ((left != right) & (left * right != 0)).mean() > 0.8 and on.mean() < 0.5:
            out.append(l)
            cv2.line(known, l[:2], l[2:], 1, 3)
    return out


def mended(walls, ink, mpx):
    """The walls, and the breaks in them: from an end that meets no other wall yet, a line goes on to the next one if there is ink all the
    way there. Left open, a break passes for a door."""
    ink = np.pad(cv2.dilate(ink.astype(np.uint8), np.ones((3, 3), np.uint8)), (0, 1))  # the pad: no ink past any edge, -1 is its last row
    ends, k, out = np.array(walls, float).reshape(-1, 2, 2), np.arange(1, int(BREAK_M / mpx)), []
    tree = shapely.STRtree(shapely.buffer(shapely.linestrings(ends), 1.5))
    for i, wall in enumerate(ends):
        for b, a in (wall, wall[::-1]):
            on = (b - a) / math.dist(a, b)
            here = [j for j in tree.query(shapely.Point(b), "intersects") if j != i]
            ahead, aside = (ends[here] - b) @ on, abs((ends[here] - b) @ (-on[1], on[0]))
            if ((ahead > 3) | (aside > 3 + 0.2 * abs(ahead))).any():  # another wall crosses there or goes on: no open end
                continue
            for t in math.atan2(on[1], on[0]) + TURNS:
                way = b + k[:, None] * (math.cos(t), math.sin(t))
                x, y = np.clip(np.rint(way), -1, (ink.shape[1] - 1, ink.shape[0] - 1)).astype(int).T
                run = np.argmin(np.append(ink[y, x], 0))  # px of ink without a gap
                line = shapely.LineString([b, way[run - 1]]) if run else shapely.Point(b)
                met = [line.intersection(tree.geometries[j]).distance(shapely.Point(b)) for j in tree.query(line, "intersects") if j != i and j not in here]
                if met:
                    out.append(shapely.LineString([b, shapely.line_interpolate_point(line, min(met))]))
                    break
    new = []
    for line in sorted(out, key=lambda l: l.length):  # the short breaks first: a longer one ends at them too
        met = [d for l in new if (d := line.intersection(l.buffer(1.5)).distance(shapely.Point(line.coords[0]))) > 3]
        new.append(substring(line, 0, min(met, default=line.length)))
    return walls + [tuple(np.rint(l.coords).astype(int).ravel().tolist()) for l in new]
