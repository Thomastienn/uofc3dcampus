"""Copy the factors of models/_shared/materials/library.json into every .glb under models/ that uses those materials.
The app shares materials by name, so one stale glb can recolour the others. Run after make_materials.py changes a
colour: python3 models/_tools/sync_materials.py   (geometry bytes stay as they are; a second run changes nothing)"""

import json
import struct
from pathlib import Path

MODELS = Path(__file__).resolve().parents[1]


def linear(hexcolor):
    c = [int(hexcolor[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def synced(data, lib):
    """The glb bytes with library factors, or None when they already match."""
    size = struct.unpack_from("<I", data, 12)[0]
    js, rest = json.loads(data[20:20 + size]), data[20 + size:]
    changed = False
    for m in js.get("materials", []):
        d = lib.get(m["name"])
        if not d:
            continue
        pbr = m["pbrMetallicRoughness"]
        want = {"baseColorFactor": [*linear(d["color"]), 1.0], "metallicFactor": d["metallic"], "roughnessFactor": d["roughness"]}
        have = {"baseColorFactor": pbr.get("baseColorFactor", [1, 1, 1, 1]), "metallicFactor": pbr.get("metallicFactor", 1), "roughnessFactor": pbr.get("roughnessFactor", 1)}
        flat = lambda f: [*f["baseColorFactor"], f["metallicFactor"], f["roughnessFactor"]]
        if any(abs(a - b) > 1e-6 for a, b in zip(flat(want), flat(have))):
            pbr.update(want)
            changed = True
    if not changed:
        return None
    chunk = json.dumps(js, separators=(",", ":")).encode()
    chunk += b" " * (-len(chunk) % 4)
    return struct.pack("<4sII", b"glTF", 2, 20 + len(chunk) + len(rest)) + struct.pack("<I4s", len(chunk), b"JSON") + chunk + rest


if __name__ == "__main__":
    lib = json.loads((MODELS / "_shared/materials/library.json").read_text())["materials"]
    for path in sorted(MODELS.glob("*/*.glb")):
        old = path.read_bytes()
        if new := synced(old, lib):
            assert synced(new, lib) is None and new.endswith(old[20 + struct.unpack_from("<I", old, 12)[0]:])
            path.write_bytes(new)
            print(path.relative_to(MODELS))
