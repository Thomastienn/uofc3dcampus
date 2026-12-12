"""Stage 9: CC0 sky and surface textures from Poly Haven."""
import requests
from config import CACHE, UA
D = CACHE / "assets"; D.mkdir(exist_ok=True)


def get(url, name):
    p = D / name
    if not p.exists():
        r = requests.get(url, headers=UA, timeout=120); r.raise_for_status(); p.write_bytes(r.content)
    print(name, p.stat().st_size)


def files(a):
    r = requests.get(f"https://api.polyhaven.com/files/{a}", headers=UA, timeout=30); r.raise_for_status(); return r.json()


get(files("kloofendal_48d_partly_cloudy_puresky")["hdri"]["4k"]["hdr"]["url"], "sky.hdr")
for slug, name in (("brick_wall_12", "brick"), ("concrete_wall_006", "concrete"), ("beige_wall_001", "stucco"), ("gravel_concrete", "gravel")):
    f = files(slug)
    for k, o in (("Diffuse", "diff"), ("nor_gl", "nor"), ("Rough", "rough")):
        if k in f:
            get(f[k]["1k"]["jpg"]["url"], f"{name}_{o}.jpg")
