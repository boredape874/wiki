"""Generate three skin packs, a wearable item pack, and a player entity variant.

Usage: generate.py [<official player.entity.json> <format_version> [<min_engine_version>]]
The official file comes from the bedrock-samples resource pack and stays out of the repository.
The variant shrinks the player to 0.7 and enlarges the head to show whether the file applies.
"""
from pathlib import Path
import json
import shutil
import struct
import sys
import zlib

ROOT = Path(__file__).resolve().parent
PACK_ID = "2e9a7c41-58d3-4b06-a1f7-c3d80e5b96%02x"
VERSION = [1, 0, 0]
PARTS = {
    (0, 0, 32, 16): (240, 200, 40), (16, 16, 24, 16): (40, 80, 220), (40, 16, 16, 16): (240, 130, 30),
    (32, 48, 16, 16): (240, 130, 30), (0, 16, 16, 16): (150, 50, 200), (16, 48, 16, 16): (150, 50, 200),
    (16, 32, 24, 16): (40, 200, 60), (9, 11, 2, 2): (0, 0, 0), (13, 11, 2, 2): (0, 0, 0)}


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf8", newline="\n")


def png(path, width, height, parts):
    pixels = [[(0, 0, 0, 0)] * width for _ in range(height)]
    for (left, top, wide, high), color in parts.items():
        for y in range(top, top + high):
            pixels[y][left:left + wide] = [(*color, 255)] * wide
    data = zlib.compress(b"".join(b"\0" + bytes(value for pixel in row for value in pixel) for row in pixels), 9)

    def chunk(kind, body):
        return struct.pack(">I", len(body)) + kind + body + struct.pack(">I", zlib.crc32(kind + body))

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
                     + chunk(b"IDAT", data) + chunk(b"IEND", b""))


def manifest(path, name, kind, index, extra=None):
    dump(path / "manifest.json", {"format_version": 2 if extra else 1, "header": {
        "name": name, "uuid": PACK_ID % index, "version": VERSION, **(extra or {})},
        "modules": [{"type": kind, "uuid": PACK_ID % (index + 1), "version": VERSION}]})


def bone(name, pivot, parent=None, box=None):
    return {"name": name, "pivot": pivot, **({"parent": parent} if parent else {}),
            **({"cubes": [{"origin": box[0], "size": box[1], "uv": box[2]}]} if box else {})}


def boxy():
    return [bone("root", [0, 0, 0]), bone("waist", [0, 12, 0], "root"),
            bone("body", [0, 24, 0], "waist", ([-4, 12, -2], [8, 12, 4], [16, 16])),
            bone("jacket", [0, 24, 0], "body", ([-4, 12, -2], [8, 12, 4], [16, 32])),
            bone("cape", [0, 24, 3], "body"),
            bone("head", [0, 24, 0], "body", ([-8, 24, -8], [16, 16, 16], [0, 0])),
            bone("hat", [0, 24, 0], "head"),
            bone("rightArm", [-5, 22, 0], "body", ([-8, 12, -2], [4, 12, 4], [40, 16])),
            bone("rightSleeve", [-5, 22, 0], "rightArm"), bone("rightItem", [-6, 15, 1], "rightArm"),
            bone("leftArm", [5, 22, 0], "body", ([4, 12, -2], [4, 12, 4], [32, 48])),
            bone("leftSleeve", [5, 22, 0], "leftArm"), bone("leftItem", [6, 15, 1], "leftArm"),
            bone("rightLeg", [-1.9, 12, 0], "root", ([-3.9, 0, -2], [4, 12, 4], [0, 16])),
            bone("rightPants", [-1.9, 12, 0], "rightLeg"),
            bone("leftLeg", [1.9, 12, 0], "root", ([-0.1, 0, -2], [4, 12, 4], [16, 48])),
            bone("leftPants", [1.9, 12, 0], "leftLeg")]


def skin_pack(form, index, geometry_version):
    path = ROOT / "skins" / form
    manifest(path, f"csk_{form}", "skin_pack", index)
    shapes = {"plain": "geometry.humanoid.custom", "cape": "geometry.humanoid.custom",
              "slim": "geometry.humanoid.customSlim", "boxy": f"geometry.csk.{form}"}
    dump(path / "skins.json", {"serialize_name": f"csk_{form}", "localization_name": f"csk_{form}", "skins": [
        {"localization_name": name, "geometry": geometry, "texture": "skin.png", "type": "free",
         **({"cape": "cape.png"} if name == "cape" else {})} for name, geometry in shapes.items()]})
    identifier = f"geometry.csk.{form}"
    bounds = {"visible_bounds_width": 2, "visible_bounds_height": 3, "visible_bounds_offset": [0, 1, 0]}
    keyed = {identifier: {"texturewidth": 64, "textureheight": 64, **bounds, "bones": boxy()}}
    listed = {"minecraft:geometry": [{"description": {
        "identifier": identifier, "texture_width": 64, "texture_height": 64, **bounds}, "bones": boxy()}]}
    dump(path / "geometry.json", {"format_version": geometry_version, **(listed if form == "listed" else keyed)})
    png(path / "skin.png", 64, 64, PARTS)
    png(path / "cape.png", 64, 32, {(0, 0, 22, 17): (220, 30, 30)})
    lang = "\n".join([f"skinpack.csk_{form}=csk {form}", *(f"skin.csk_{form}.{name}={form} {name}" for name in shapes)])
    (path / "texts").mkdir(exist_ok=True)
    (path / "texts" / "en_US.lang").write_text(lang + "\n", encoding="utf8", newline="\n")


def wearables():
    bp, rp = ROOT / "bp", ROOT / "rp"
    engine = {"description": "Wearables that keep or hide the jacket layer", "min_engine_version": [1, 26, 70]}
    manifest(bp, "Client skin controls BP", "data", 0x10, engine)
    manifest(rp, "Client skin controls RP", "resources", 0x20, engine)
    dump(rp / "models" / "entity" / "belt.geo.json", {"format_version": "1.12.0", "minecraft:geometry": [{
        "description": {"identifier": "geometry.csk.belt", "texture_width": 64, "texture_height": 64},
        "bones": [bone("body", [0, 24, 0], None, ([-5, 12, -3], [10, 2, 6], [0, 0]))]}]})
    png(rp / "textures" / "csk" / "belt.png", 64, 64, {(0, 0, 64, 64): (255, 255, 255)})
    for name, setup in {"keeps": None, "hides": "variable.chest_layer_visible = 0.0;"}.items():
        dump(bp / "items" / f"{name}.json", {"format_version": "1.21.130", "minecraft:item": {
            "description": {"identifier": f"csk:{name}"}, "components": {
                "minecraft:max_stack_size": 1, "minecraft:wearable": {"slot": "slot.armor.chest"}}}})
        dump(rp / "attachables" / f"{name}.json", {"format_version": "1.10.0", "minecraft:attachable": {"description": {
            "identifier": f"csk:{name}", "materials": {"default": "armor"}, "textures": {"default": "textures/csk/belt"},
            "geometry": {"default": "geometry.csk.belt"}, "render_controllers": ["controller.render.armor"],
            **({"scripts": {"parent_setup": setup}} if setup else {})}}})


def player(source, format_version, engine=None):
    entity = json.loads(Path(source).read_text(encoding="utf8"))
    entity["format_version"] = format_version
    description = entity["minecraft:client_entity"]["description"]
    description.pop("min_engine_version", None)
    description["scripts"]["scale"] = "0.7"
    description["animations"]["csk_big_head"] = "animation.csk.big_head"
    description["scripts"]["animate"].append("csk_big_head")
    dump(ROOT / "rp" / "animations" / "big_head.animation.json", {"format_version": "1.8.0", "animations": {
        "animation.csk.big_head": {"loop": True, "bones": {"head": {"scale": 1.6}}}}})
    if engine:
        description["min_engine_version"] = engine
    dump(ROOT / "rp" / "entity" / "player.entity.json", entity)


for folder in ("skins", "bp", "rp"):
    shutil.rmtree(ROOT / folder, ignore_errors=True)
skin_pack("keyed", 1, "1.10.0")
skin_pack("listed", 3, "1.12.0")
skin_pack("older", 5, "1.8.0")
wearables()
if sys.argv[1:]:
    player(*sys.argv[1:])
