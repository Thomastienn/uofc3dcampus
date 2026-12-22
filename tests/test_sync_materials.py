import json
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "models" / "_tools"))
from sync_materials import synced  # noqa: E402

LIB = {"cf_wall": {"color": "#ffffff", "metallic": 0.5, "roughness": 0.25}}
BIN = struct.pack("<I4s", 8, b"BIN\0") + bytes(range(8))


def glb(materials):
    js = json.dumps({"materials": materials}).encode()
    js += b" " * (-len(js) % 4)
    return struct.pack("<4sII", b"glTF", 2, 20 + len(js) + len(BIN)) + struct.pack("<I4s", len(js), b"JSON") + js + BIN


def materials(data):
    return json.loads(data[20:20 + struct.unpack_from("<I", data, 12)[0]])["materials"]


def test_updates_library_factors_and_keeps_the_rest():
    own = {"name": "own", "pbrMetallicRoughness": {"roughnessFactor": 0.9}}
    texture = {"index": 0}
    new = synced(glb([{"name": "cf_wall", "pbrMetallicRoughness": {"baseColorTexture": texture, "baseColorFactor": [0, 0, 0, 1]}}, own]), LIB)
    wall, other = materials(new)
    assert wall["pbrMetallicRoughness"] == {"baseColorTexture": texture, "baseColorFactor": [1, 1, 1, 1], "metallicFactor": 0.5, "roughnessFactor": 0.25}
    assert other == own
    assert new.endswith(BIN)
    assert struct.unpack_from("<I", new, 8)[0] == len(new)


def test_second_run_changes_nothing():
    new = synced(glb([{"name": "cf_wall", "pbrMetallicRoughness": {}}]), LIB)
    assert synced(new, LIB) is None
