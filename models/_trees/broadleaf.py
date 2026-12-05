"""Broadleaf species of the tree family (summer foliage). Heights and colours: SOURCES.md.
Each kind draws trunk and limbs first, then crowns.broadleaf fills the hi budget with clumps."""

import random

import crowns
import treeshapes as ts


def stem(P, h, r0, r1, bark, flare=0.25, hi_segs=2, lo_h=None):
    """Trunk per tier: 3-sided open in lo (6 triangles), 5-sided in md, 7-sided with a root flare in hi.
    lo_h: taller lo trunk that reaches the crown when lo drops the limbs."""
    ts.trunk(P.lo_only, lo_h or h, r0, r1, bark, n=3, cap=False)
    ts.trunk(P.md_only, h, r0, r1, bark, n=5, cap=False)       # tops hide in the crown: no cap
    ts.trunk(P.hi, h, r0, r1, bark, n=7, segs=hi_segs, flare=flare, cap=False)


def limbs(P, base, lobes, r0, bark, rng=None, crook=0.0, up=0.6, md=True):
    """A limb from base (inside the trunk) arching up and out to each lobe centre (its tip hides in the lobe)."""
    for c, _ in lobes:
        d = [c[i] - base[i] for i in range(3)]
        j = (lambda: rng.uniform(-crook, crook)) if rng else (lambda: 0.0)
        mid = (base[0] + 0.35 * d[0] + j(), base[1] + 0.35 * d[1] + j(), base[2] + up * d[2])
        ts.limb(P.hi, [base, mid, c], [r0, 0.65 * r0, 0.35 * r0], bark, n=5)
        if md:
            ts.limb(P.md_only, [base, mid, c], [r0, 0.6 * r0, 0.3 * r0], bark, n=3)


def green_ash(P):
    rng = random.Random("green_ash")
    bark, lobes = "#6d655b", ts.ring_lobes(7.0, 2.4, 5, (2.2, 2.2, 1.9), rng) + [((0, 0, 9.6), (2.4, 2.4, 2.3))]
    stem(P, 6.5, 0.26, 0.12, bark)
    limbs(P, (0, 0, 4.2), lobes[:5], 0.13, bark, rng, crook=0.4)
    crowns.broadleaf(P, lobes, "#5d8a3c", "green_ash")


def american_elm(P):
    """Vase: a short trunk forks into steep limbs that fan out to a wide arching top."""
    rng = random.Random("american_elm")
    bark = "#5f574e"
    main = ts.ring_lobes(11.5, 4.0, 5, (2.8, 2.8, 2.4), rng)
    lobes = main + [((0, 0, 13.5), (2.9, 2.9, 2.4))] + ts.ring_lobes(9.6, 5.6, 5, (2.0, 2.0, 1.5), rng, phase=0.5)
    stem(P, 4.2, 0.42, 0.3, bark, flare=0.35, lo_h=10.5)
    limbs(P, (0, 0, 3.4), main, 0.2, bark, rng, crook=0.3, up=0.75)
    crowns.broadleaf(P, lobes, "#557f36", "american_elm")


def trembling_aspen(P):
    """Narrow oval crown high on a slim white trunk, dark rough bark at the foot and dark knots."""
    rng = random.Random("trembling_aspen")
    white = lambda k: "#55504a" if k == 0 else ("#dcdacb", "#c4c3b4")[k % 2]
    lobes = [((0, 0, 7.6), (2.0, 2.0, 1.7)), ((0.3, -0.2, 9.6), (2.2, 2.2, 1.8)), ((-0.2, 0.2, 11.6), (1.6, 1.6, 1.4)),
             ((1.0, 0.85, 8.6), (1.3, 1.3, 1.2)), ((-1.05, -0.55, 9.25), (1.3, 1.3, 1.2))]
    ts.trunk(P.lo_only, 11.0, 0.17, 0.07, "#dcdacb", n=3, cap=False)
    ts.trunk(P.md_only, 11.0, 0.17, 0.07, lambda k: ("#6a655d", "#dcdacb")[k], n=5, segs=2, cap=False)
    ts.trunk(P.hi, 11.0, 0.17, 0.07, white, n=7, segs=6, flare=0.2, cap=False)
    twigs = random.Random("trembling_aspen:limbs")    # own stream: the crown keeps its shape
    limbs(P, (0, 0, 6.8), lobes[3:] + ts.ring_lobes(10.4, 1.3, 3, (1, 1, 1), twigs, phase=0.25), 0.07, "#c4c3b4", twigs,
          crook=0.2, up=0.8)
    crowns.broadleaf(P, lobes, "#7fa64c", "trembling_aspen")


def balsam_poplar(P):
    """Balsam / hybrid poplar: tall upright oval crown, grey trunk, dark glossy leaves."""
    rng = random.Random("balsam_poplar")
    bark, ring = "#7b766b", ts.ring_lobes(12.0, 1.8, 3, (2.8, 2.8, 2.5), rng)
    lobes = [((0, 0, 9.0), (3.2, 3.2, 2.6))] + ring + [((0, 0, 15.6), (2.3, 2.3, 2.4))]
    stem(P, 14.0, 0.34, 0.12, bark)
    limbs(P, (0, 0, 6.5), ring, 0.14, bark, rng, crook=0.3, up=0.7)
    crowns.broadleaf(P, lobes, "#4a7339", "balsam_poplar")


def columnar_aspen(P):
    """Swedish columnar aspen: a slim 2 m wide column of leaves from near the ground."""
    lobes = [((0, 0, z), (r, r, rz)) for z, r, rz in
             ((2.3, 0.85, 1.4), (3.8, 1.0, 1.5), (5.3, 1.05, 1.5), (6.8, 1.0, 1.5), (8.3, 0.9, 1.4), (9.7, 0.65, 1.3))]
    stem(P, 9.5, 0.14, 0.06, "#b8b6a2", flare=0.15)
    twigs = random.Random("columnar_aspen:limbs")
    for z in (2.0, 3.8, 5.6, 7.4):    # short steep limbs all the way up the column
        limbs(P, (0, 0, z), ts.ring_lobes(z + 1.4, 0.75, 3, (1, 1, 1), twigs, phase=z), 0.045, "#b8b6a2", twigs,
              crook=0.1, up=0.8, md=z < 5)
    crowns.broadleaf(P, lobes, "#6c9845", "columnar_aspen")


def bur_oak(P):
    """Short stout trunk, crooked spreading limbs, broad rugged crown of dark leaves."""
    rng = random.Random("bur_oak")
    bark, ring = "#4d4238", ts.ring_lobes(6.4, 3.6, 5, (2.6, 2.6, 2.2), rng, jit=0.2)
    lobes = ring + ts.ring_lobes(8.2, 1.8, 3, (2.4, 2.4, 2.1), rng, phase=0.3, jit=0.2) + [((0, 0, 9.0), (2.0, 2.0, 2.0))]
    stem(P, 4.4, 0.46, 0.34, bark, flare=0.3, lo_h=6.5)
    limbs(P, (0, 0, 3.6), ring, 0.2, bark, rng, crook=0.9, up=0.4)
    crowns.broadleaf(P, lobes, "#3e6331", "bur_oak")


def amur_maple(P):
    """Small multi-stem tree: three stems lean out of a short base into a rounded crown."""
    rng = random.Random("amur_maple")
    bark, ring = "#6b6052", ts.ring_lobes(3.0, 1.2, 3, (1.6, 1.6, 1.3), rng)
    lobes = ring + [((0, 0, 3.8), (1.5, 1.5, 1.2))]
    stem(P, 2.4, 0.2, 0.1, bark, flare=0.2, hi_segs=1, lo_h=3.0)
    for c, _ in ring:
        top = (0.6 * c[0], 0.6 * c[1], 2.7)
        ts.limb(P.hi, [(0, 0, 0.35), (0.3 * c[0], 0.3 * c[1], 1.4), top], [0.1, 0.08, 0.06], bark, n=5)
        ts.limb(P.md_only, [(0, 0, 0.35), top], [0.1, 0.06], bark, n=3)
    crowns.broadleaf(P, lobes, "#6a9a40", "amur_maple")


def littleleaf_linden(P):
    """Dense pyramidal oval of small dark leaves on a straight trunk."""
    rng = random.Random("littleleaf_linden")
    lobes = [((0, 0, 4.6), (2.8, 2.8, 1.9))] + ts.ring_lobes(5.8, 1.3, 4, (2.0, 2.0, 1.8), rng) + \
        [((0, 0, 7.4), (2.1, 2.1, 1.8)), ((0, 0, 9.0), (1.2, 1.2, 1.0))]
    stem(P, 7.0, 0.26, 0.12, "#5a5148")
    limbs(P, (0, 0, 3.6), lobes[1:5], 0.12, "#5a5148", random.Random("littleleaf_linden:limbs"), crook=0.3, up=0.7)
    crowns.broadleaf(P, lobes, "#3b6634", "littleleaf_linden")


def schubert_chokecherry(P):
    """Small oval tree whose leaves turn deep purple-maroon by early summer."""
    rng = random.Random("schubert_chokecherry")
    lobes = ts.ring_lobes(4.0, 1.02, 3, (1.6, 1.6, 1.6), rng) + [((0, 0, 5.6), (1.45, 1.45, 1.4))]
    stem(P, 4.0, 0.15, 0.09, "#4c403b")
    limbs(P, (0, 0, 2.6), lobes[:3], 0.08, "#4c403b", random.Random("chokecherry:limbs"), crook=0.25, up=0.6)
    crowns.broadleaf(P, lobes, "#5e2c3c", "chokecherry")


def crabapple(P):
    """Flowering crabapple: low rounded spreading crown, small red fruit by late summer."""
    rng = random.Random("crabapple")
    lobes = ts.ring_lobes(3.0, 1.6, 4, (1.7, 1.7, 1.3), rng) + [((0, 0, 4.1), (1.8, 1.8, 1.4))]
    stem(P, 3.0, 0.17, 0.1, "#574a40", hi_segs=1)
    limbs(P, (0, 0, 1.7), lobes[:4], 0.08, "#574a40", rng, crook=0.2, up=0.5, md=False)
    crowns.broadleaf(P, lobes, "#4b7536", "crabapple", accent=("#b3302c", 0.1))


def mountain_ash(P):
    """European mountain ash (rowan): upright oval, feathery leaves, orange berry clusters."""
    rng = random.Random("mountain_ash")
    lobes = ts.ring_lobes(5.0, 1.3, 3, (2.0, 2.0, 1.8), rng) + [((0, 0, 6.6), (1.7, 1.7, 1.4))]
    stem(P, 5.0, 0.18, 0.09, "#6e675c")
    limbs(P, (0, 0, 3.2), lobes[:3], 0.09, "#6e675c", random.Random("mountain_ash:limbs"), crook=0.25, up=0.65)
    crowns.broadleaf(P, lobes, "#5a8a3c", "mountain_ash", accent=("#e0662a", 0.1))


KINDS = {f.__name__: f for f in (green_ash, american_elm, trembling_aspen, balsam_poplar, columnar_aspen, bur_oak,
                                  amur_maple, littleleaf_linden, schubert_chokecherry, crabapple, mountain_ash)}
