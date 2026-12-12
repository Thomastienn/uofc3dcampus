"""Blender's own view transform (AgX, High Contrast) as a 64^3 table, so the browser shows the same colours as the stills."""
import os
import subprocess
import sys
from pathlib import Path
import numpy as np
import PyOpenColorIO as ocio

DATA = Path(__file__).resolve().parents[1] / "data"; N = 64; LO, HI = -12.5, 7.0  # stops around middle grey
root = subprocess.run(["flatpak", "info", "--show-location", "org.blender.Blender"], capture_output=True, text=True, check=True).stdout.strip()
cfg = ocio.Config.CreateFromFile(str(next(Path(root).rglob("colormanagement/config.ocio")))); ocio.SetCurrentConfig(cfg)
look = "AgX - High Contrast"; assert look in cfg.getLookNames()
t = ocio.DisplayViewTransform(src="Linear Rec.709", display="sRGB", view="AgX", looksBypass=False)
p = ocio.LegacyViewingPipeline(); p.setDisplayViewTransform(t); p.setLooksOverrideEnabled(True); p.setLooksOverride(look)
cpu = p.getProcessor(cfg).getDefaultCPUProcessor()
v = (.18 * 2. ** (LO + (HI - LO) * np.arange(N) / (N - 1))).astype("f4")
b, g, r = np.meshgrid(v, v, v, indexing="ij"); a = np.stack([r, g, b], -1).reshape(-1, 3).astype("f4").copy(order="C")
cpu.applyRGB(a); a = np.clip(a, 0, 1)
np.column_stack([a, np.ones(len(a))]).astype("<f2").tofile(DATA / "lut.rgba16f")
m = a.reshape(N, N, N, 3); i = np.argmin(abs(v - .18)); print("look", look, "| grey ->", m[i, i, i], "| white ->", m[-1, -1, -1], "| black ->", m[0, 0, 0])
