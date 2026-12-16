"""Generate the blocks, geometries, textures, and items of the client block controls."""
from pathlib import Path
from struct import pack
import json
import zlib

ROOT = Path(__file__).resolve().parent
BP, RP = ROOT / "bp", ROOT / "rp"
VERSION = [1, 0, 0]
FACES = ("north", "south", "east", "west", "up", "down")
CLEAR, RED, GREEN, BLUE = (0, 0, 0, 0), (255, 0, 0, 255), (0, 255, 0, 255), (0, 0, 255, 255)
TEXTURES, FLIPBOOKS = {}, []


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf8", newline="\n")


def png(path, color, width=16, height=16):
    def chunk(kind, data):
        return pack(">I", len(data)) + kind + data + pack(">I", zlib.crc32(kind + data))
    rows = b"".join(b"\0" + b"".join(bytes(color(x, y)) for x in range(width)) for y in range(height))
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b""))


def texture(name, color, height=16, listed=True):
    png(RP / "textures" / "cbc" / f"{name}.png", color, 16, height)
    if listed:
        TEXTURES[f"cbc_{name}"] = {"textures": f"textures/cbc/{name}"}


def cube(origin, size, faces=FACES, instance=None):
    face = {"uv": [0, 0], "uv_size": [16, 16], **({"material_instance": instance} if instance else {})}
    return {"origin": origin, "size": size, "uv": {name: face for name in faces}}


def geometry(name, bones, **extra):
    dump(RP / "models" / "blocks" / f"{name}.geo.json", {"format_version": "1.21.110", "minecraft:geometry": [{
        "description": {"identifier": f"geometry.cbc.{name}", "texture_width": 16, "texture_height": 16,
                        "visible_bounds_width": 4, "visible_bounds_height": 4},
        "bones": [{"name": bone, "pivot": [0, 0, 0], "cubes": cubes} for bone, cubes in bones.items()], **extra}]})


def block(name, shape=None, look="red", method="opaque", states=None, instances=None, culling=None, bones=None,
          components=None, **shape_extra):
    instances = instances or {"*": look}
    shaped = {"identifier": f"geometry.cbc.{shape}" if shape else "minecraft:geometry.full_block", **shape_extra}
    if culling:
        shaped["culling"] = f"cbc:{culling}"
    if bones:
        shaped["bone_visibility"] = bones
    dump(BP / "blocks" / f"{name}.json", {"format_version": "1.21.110", "minecraft:block": {
        "description": {"identifier": f"cbc:{name}", "menu_category": {"category": "construction"},
                        **({"states": states} if states else {})},
        "components": {"minecraft:geometry": shaped, "minecraft:material_instances": {
            key: {"texture": f"cbc_{value}", "render_method": method} for key, value in instances.items()},
            "minecraft:light_dampening": 0, **(components or {})}}})


def item(name, placed, **extra):
    dump(BP / "items" / f"{name}.json", {"format_version": "1.21.110", "minecraft:item": {
        "description": {"identifier": f"cbc:{name}", "menu_category": {"category": "construction"}},
        "components": {"minecraft:block_placer": {"block": f"cbc:{placed}", **extra}}}})


def arrow(x, y):
    return GREEN if (6 <= x < 10 and y >= 6) or (y < 6 and abs(2 * x - 15) <= 2 * y + 3) else (40, 40, 40, 255)


def textures():
    for name, color in (("red", RED), ("green", GREEN), ("blue", BLUE), ("magenta", (255, 0, 255, 255)),
                        ("smoke", (0, 0, 0, 15))):
        texture(name, lambda x, y, color=color: color)
    texture("arrow", arrow)
    texture("frame", lambda x, y: (255, 255, 255, 255) if min(x, y) < 1 or max(x, y) > 14 else CLEAR)
    texture("mesh", lambda x, y: RED if (x // 2 + y // 2) % 2 else CLEAR)
    frames = lambda x, y: RED if y < 16 else GREEN
    for name, order in (("flip_even", [0, 1]), ("flip_repeat", [0, 0, 0, 1])):
        texture(name, frames, 32)
        FLIPBOOKS.append({"flipbook_texture": f"textures/cbc/{name}", "atlas_tile": f"cbc_{name}",
                          "ticks_per_frame": 40, "frames": order, "blend_frames": False})
    texture("flip_ghost", frames, 32, listed=False)
    FLIPBOOKS.append({"flipbook_texture": "textures/cbc/flip_ghost", "atlas_tile": "cbc_flip_ghost", "ticks_per_frame": 40})
    dump(RP / "textures" / "terrain_texture.json", {"resource_pack_name": "cbc", "texture_name": "atlas.terrain",
                                                    "padding": 8, "num_mip_levels": 4, "texture_data": TEXTURES})
    dump(RP / "textures" / "flipbook_textures.json", FLIPBOOKS)


def blocks():
    for name in ("flip_even", "flip_repeat", "flip_ghost"):
        block(name, look=name)
    for width, left in ((30, -15), (31, -15), (32, -16)):
        geometry(f"wide_{width}", {"main": [cube([left, 0, -2], [width, 8, 4])]})
        block(f"wide_{width}", f"wide_{width}")
    for reach in (13, 14, 15):
        geometry(f"reach_{reach}", {"main": [cube([-8, 0, -2], [16 + reach, 8, 4])]})
        block(f"reach_{reach}", f"reach_{reach}", "blue")

    rule = lambda side, bone="main": {"direction": side, "condition": "same_block",
                                      "geometry_part": {"bone": bone, "cube": 0, "face": side}}
    for name, rules in (("same", [rule("east"), rule("west")]),
                        ("hidden", [rule("east"), rule("west"), rule("east", "extra")])):
        dump(RP / "block_culling" / f"{name}.json", {"format_version": "1.21.80", "minecraft:block_culling_rules": {
            "description": {"identifier": f"cbc:{name}"}, "rules": rules}})
    geometry("glass", {"main": [cube([-8, 0, -8], [16, 16, 16])]})
    geometry("glass_extra", {"main": [cube([-8, 0, -8], [16, 16, 16])], "extra": [cube([-4, 4, -10], [8, 8, 2])]})
    sides = {"*": "frame", "east": "magenta", "west": "magenta"}
    block("glass_plain", "glass", method="alpha_test", instances=sides)
    block("glass_culled", "glass", method="alpha_test", instances=sides, culling="same")
    block("glass_hidden", "glass_extra", method="alpha_test", instances=sides, culling="hidden", bones={"extra": False})

    geometry("flag", {"base": [cube([-8, 0, -8], [16, 4, 16])], "flag": [cube([-2, 4, -2], [4, 12, 4])]})
    block("flag", "flag", states={"cbc:on": [False, True]}, bones={"flag": "q.block_state('cbc:on')"})
    corners = {f"part{i}": [cube([-8 + 8 * (i & 1), 8 * (i >> 1 & 1), -8 + 8 * (i >> 2)], [8, 8, 8])] for i in range(8)}
    geometry("parts", corners)
    half = lambda state, low: "math.mod(math.floor(q.block_state('%s') / %d), 2) == 1" % (state, low)
    block("parts", "parts", "arrow", states={"cbc:low": list(range(16)), "cbc:high": list(range(16))},
          bones={f"part{i}": half("cbc:low" if i < 4 else "cbc:high", 1 << i % 4) for i in range(8)})

    for method in ("alpha_test", "alpha_test_single_sided", "alpha_test_single_sided_to_opaque"):
        block(f"far_{method}", "glass", "mesh", method)
    geometry("named", {"main": [cube([-8, 0, -8], [8, 16, 16], instance="cbc_named"), cube([0, 0, -8], [8, 16, 16])]})
    block("named", "named", instances={"*": "red", "cbc_named": "blue"})
    for name, gap in (("gap_0", 0), ("gap_25", 0.025)):
        geometry(name, {"back": [cube([-8, 0, -7], [16, 16, 0], ("north",), "back")],
                        "front": [cube([-6.3, 1.7, -7 - gap], [11, 13, 0], ("north",), "front")]})
        block(name, name, instances={"*": "red", "back": "blue", "front": "red"})
    turned = {"minecraft:transformation": {"rotation": [0, 0, 90]}}
    block("turned_plain", "glass", "arrow")
    block("turned_free", "glass", "arrow", components=turned)
    block("turned_locked", "glass", "arrow", components=turned, uv_lock=True)
    geometry("smoke", {"main": [cube([-8, 0, 7.8 - 0.35 * i], [16, 16, 0], ("north",)) for i in range(40)]})
    block("smoke", "smoke", "smoke", "blend")


def items():
    flat = {"rotation": [0, 0, 0], "translation": [0, 0, 0], "scale": [1, 1, 1]}
    transforms = {"gui": {**flat, "fit_to_frame": False}, "firstperson_righthand": {**flat, "scale": [0.2, 0.2, 0.2]}}
    geometry("shown", {"main": [cube([-8, 0, -8], [16, 16, 16])]}, item_display_transforms=transforms)
    block("shown", "shown", "arrow")
    item("flip_item", "flip_even")
    item("locked_item", "named", use_on=["minecraft:reserved6"])


def packs():
    header = {"description": "Block models, culling, textures, and block items", "version": VERSION,
              "min_engine_version": [1, 26, 70]}
    ids = ["7b1d4c92-6a35-4e8f-b2c7-5f0e9a3d1c6%d" % index for index in range(1, 6)]
    dump(BP / "manifest.json", {"format_version": 2,
        "header": {"name": "Client block controls BP", "uuid": ids[0], **header},
        "modules": [{"type": "data", "uuid": ids[1], "version": VERSION},
                    {"type": "script", "language": "javascript", "uuid": ids[2], "entry": "scripts/main.js",
                     "version": VERSION}],
        "dependencies": [{"module_name": "@minecraft/server", "version": "2.12.0"}, {"uuid": ids[3], "version": VERSION}]})
    dump(RP / "manifest.json", {"format_version": 2,
        "header": {"name": "Client block controls RP", "uuid": ids[3], **header},
        "modules": [{"type": "resources", "uuid": ids[4], "version": VERSION}]})


textures()
blocks()
items()
packs()
