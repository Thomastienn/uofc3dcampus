"""models/_surroundings/build.py calm_roofs(): a scanned roof loses its noise and keeps its levels."""
import importlib.util
import sys
import types
from pathlib import Path

import numpy as np

PATH = Path(__file__).resolve().parent.parent / "models" / "_surroundings" / "build.py"


def load(monkeypatch):
    monkeypatch.setitem(sys.modules, "bpy", types.ModuleType("bpy"))
    spec = importlib.util.spec_from_file_location("surroundings_build", PATH)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_levels_come_out_flat_and_apart(monkeypatch):
    n = 20
    x, y = np.meshgrid(np.arange(n) * 2.0, np.arange(n) * 2.0)
    high = x.ravel() >= 20
    z = np.where(high, 9.0, 5.0) + np.random.default_rng(1).normal(0, 0.15, n * n)
    at = np.arange(n * n).reshape(n, n)
    a, b, c, d = (at[i:i + n - 1, j:j + n - 1].ravel() for i, j in ((0, 0), (0, 1), (1, 1), (1, 0)))
    tri = np.r_[np.c_[a, b, c], np.c_[a, c, d]]
    out = load(monkeypatch).calm_roofs(np.c_[x.ravel(), y.ravel(), z], tri)
    for level, height in ((high, 9), (~high, 5)):
        assert abs(out[level].mean() - height) < 0.1
        # what shows is the turn from one face to the next, not the height
        inner = tri[level[tri].all(1)]
        p = np.c_[x.ravel(), y.ravel(), out]
        rough = np.c_[x.ravel(), y.ravel(), z]
        tilt = [np.median(1 - (k := np.cross(q[inner[:, 1]] - q[inner[:, 0]], q[inner[:, 2]] - q[inner[:, 0]]))[:, 2] / np.linalg.norm(k, axis=1)) for q in (p, rough)]
        assert tilt[0] < tilt[1] / 10
