"""Generate the glyph sheet, cubemaps, blocks, entities, and structures of the client pack controls."""
from pathlib import Path
from struct import pack
import json
import zlib

ROOT = Path(__file__).resolve().parent
BP, RP = ROOT / "bp", ROOT / "rp"
OVERLAY = ROOT.parent / "client-pack-overlay" / "rp"
VERSION = [1, 0, 0]
FACES = ("north", "south", "east", "west", "up", "down")
CLEAR, RED, GREEN, BLUE = (0, 0, 0, 0), (255, 0, 0, 255), (0, 255, 0, 255), (0, 0, 255, 255)
WHITE, YELLOW, GRAY = (255, 255, 255, 255), (255, 255, 0, 255), (90, 90, 90, 255)
PALETTE = {"north": RED, "south": BLUE, "east": GREEN, "west": YELLOW, "up": WHITE, "down": GRAY}


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf8", newline="\n")


def dump(path, value):
    write(path, json.dumps(value, indent=2) + "\n")


def png(path, width, rows):
    def chunk(kind, data):
        return pack(">I", len(data)) + kind + data + pack(">I", zlib.crc32(kind + data))
    body = b"".join(b"\0" + row for row in rows)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", pack(">IIBBBBB", width, len(rows), 8, 6, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(body, 9)) + chunk(b"IEND", b""))


def glyphs(cell=90):
    """The first row holds cells that are filled for 90, 50, and 25 pixels from the left edge."""
    size = cell * 16
    row = b"".join(bytes(color) * width + bytes(cell * 4 - width * 4)
                   for color, width in ((RED, 90), (GREEN, 50), (BLUE, 25)))
    first = row + bytes(size * 4 - len(row))
    png(RP / "font" / "glyph_E5.png", size, [first] * cell + [bytes(size * 4)] * (size - cell))


def cubemap(root, size, colors):
    """Every face has one color, a white border, and a white quarter in its upper left corner."""
    edge = size // 32
    for index, color in enumerate(colors):
        solid = bytes(WHITE) * size
        quarter = bytes(WHITE) * (size // 4)
        plain = bytes(WHITE) * edge + bytes(color) * (size - 2 * edge) + bytes(WHITE) * edge
        marked = quarter + bytes(color) * (size - size // 4 - edge) + bytes(WHITE) * edge
        rows = [solid] * edge + [marked] * (size // 4 - edge) + [plain] * (size - size // 4 - edge) + [solid] * edge
        png(root / "textures" / "environment" / "overworld_cubemap" / f"cubemap_{index}.png", size, rows)


def textures():
    png(RP / "textures" / "cpk" / "palette.png", 16, [b"".join(
        bytes(list(PALETTE.values())[min(x // 2, 5)]) for x in range(16))] * 16)

    def diamond(x, y):
        return (RED if y < 8 else BLUE) if abs(2 * x - 15) + abs(2 * y - 15) <= 15 else CLEAR
    png(RP / "textures" / "cpk" / "diamond.png", 16,
        [b"".join(bytes(diamond(x, y)) for x in range(16)) for y in range(16)])
    dump(RP / "textures" / "terrain_texture.json", {"resource_pack_name": "cpk", "texture_name": "atlas.terrain",
        "padding": 8, "num_mip_levels": 4, "texture_data": {
            f"cpk_{name}": {"textures": f"textures/cpk/{name}"} for name in ("palette", "diamond")}})
    return [(x, y) for x in range(16) for y in range(16) if diamond(x, y) != CLEAR]


def painted(origin, size):
    return {"origin": origin, "size": size, "uv": {
        face: {"uv": [index * 2 + 0.5, 1], "uv_size": [1, 1]} for index, face in enumerate(FACES)}}


def geometry(folder, name, bones):
    dump(RP / "models" / folder / f"{name}.geo.json", {"format_version": "1.21.110" if folder == "blocks" else "1.12.0",
        "minecraft:geometry": [{"description": {"identifier": f"geometry.cpk.{name}", "texture_width": 16,
                                                "texture_height": 16, "visible_bounds_width": 4, "visible_bounds_height": 4},
                                "bones": [{"name": bone, "pivot": [0, 0, 0], "cubes": cubes}
                                          for bone, cubes in bones.items()]}]})


def block(name, texture="palette", method="opaque", description=None, components=None, shape=None, **extra):
    dump(BP / "blocks" / f"{name}.json", {"format_version": "1.26.70", "minecraft:block": {
        "description": {"identifier": f"cpk:{name}", **(description or {})},
        "components": {"minecraft:geometry": {"identifier": f"geometry.cpk.{name}", **(shape or {})},
                       "minecraft:material_instances": {"*": {"texture": f"cpk_{texture}", "render_method": method}},
                       "minecraft:light_dampening": 0, **(components or {})}, **extra}})


def blocks(pixels):
    full = {"uv": [0, 0], "uv_size": [16, 16]}
    geometry("blocks", "flat", {"main": [{"origin": [-8, 0, 0], "size": [16, 16, 0], "uv": {"north": full, "south": full}}]})
    geometry("blocks", "pixels", {"main": [{"origin": [7 - x, 15 - y, -0.5], "size": [1, 1, 1], "uv": {
        face: {"uv": [x, y], "uv_size": [1, 1]} for face in FACES}} for x, y in pixels]})
    for name in ("flat", "pixels"):
        block(name, "diamond", "alpha_test")

    geometry("blocks", "facing", {"main": [painted([-8, 0, -4], [16, 16, 12]), painted([-3, 5, -8], [6, 6, 4])]})
    turns = {"north": [0, 0, 0], "south": [0, 180, 0], "east": [0, -90, 0], "west": [0, 90, 0],
             "down": [-90, 0, 0], "up": [90, 0, 0]}
    block("facing", description={"traits": {"minecraft:placement_direction": {
        "enabled_states": ["minecraft:facing_direction"]}}}, permutations=[
            {"condition": f"q.block_state('minecraft:facing_direction') == '{side}'",
             "components": {"minecraft:transformation": {"rotation": turn}}} for side, turn in turns.items()])

    quarter = {"left_front": [0, 8, -8], "left_back": [0, 8, 0], "right_front": [-8, 8, -8], "right_back": [-8, 8, 0]}
    geometry("blocks", "stairs", {"base": [painted([-8, 0, -8], [16, 8, 16])],
                                  **{name: [painted(origin, [8, 8, 8])] for name, origin in quarter.items()}})
    corner = "q.block_state('minecraft:corner')"

    def stairs(name, left, right):
        block(name, shape={"identifier": "geometry.cpk.stairs", "bone_visibility": {
            "left_front": f"{corner} != 'outer_{right}'",
            "right_front": f"{corner} != 'outer_{left}'",
            "left_back": f"{corner} == 'inner_{left}'",
            "right_back": f"{corner} == 'inner_{right}'"}},
              description={"traits": {
                  "minecraft:placement_position": {"enabled_states": ["minecraft:vertical_half"]},
                  "minecraft:placement_direction": {"enabled_states": ["minecraft:corner_and_cardinal_direction"],
                      "blocks_to_corner_with": [{"tags": "q.any_tag('minecraft:cornerable_stairs')"}]}}},
              components={"minecraft:tags": ["minecraft:cornerable_stairs"]}, permutations=[
                  {"condition": f"q.block_state('minecraft:cardinal_direction') == '{side}' && "
                                f"q.block_state('minecraft:vertical_half') == '{half}'",
                   "components": {"minecraft:transformation": {"rotation": [0, turn, flip]}}}
                  for side, turn in (("north", 0), ("west", 90), ("south", 180), ("east", -90))
                  for half, flip in (("bottom", 0), ("top", 180))])
    stairs("stairs", "left", "right")
    stairs("stairs_swapped", "right", "left")


def entity(name, components=None, **description):
    dump(BP / "entities" / f"{name}.json", {"format_version": "1.21.0", "minecraft:entity": {
        "description": {"identifier": f"cpk:{name}", "is_summonable": True, "is_spawnable": False, **description},
        "components": {"minecraft:physics": {}, "minecraft:health": {"value": 1000, "max": 1000}, **(components or {})}}})
    names = {f"part{index}": f"animation.cpk.{name}_{index}" for index in range(4)} if name == "statements" else {}
    dump(RP / "entity" / f"{name}.entity.json", {"format_version": "1.10.0", "minecraft:client_entity": {"description": {
        "identifier": f"cpk:{name}", "materials": {"default": "entity_alphatest"},
        "textures": {"default": "textures/cpk/palette"}, "geometry": {"default": "geometry.cpk.bars"},
        "render_controllers": ["controller.render.cpk"], **({"animations": names, "scripts": {"animate": list(names)}}
                                                             if names else {})}}})


def entities():
    geometry("entity", "bars", {f"bar{index}": [painted([index * 6 - 11, 0, -2], [4, 16, 4])] for index in range(4)})
    dump(RP / "render_controllers" / "bars.json", {"format_version": "1.8.0", "render_controllers": {
        "controller.render.cpk": {"geometry": "Geometry.default", "materials": [{"*": "Material.default"}],
                                  "textures": ["Texture.default"]}}})
    walk = {"minecraft:movement": {"value": 0.25}, "minecraft:movement.basic": {}, "minecraft:navigation.walk": {},
            "minecraft:jump.static": {}, "minecraft:behavior.random_stroll": {"priority": 1, "interval": 1}}
    entity("walker", walk)
    entity("walker_box", {**walk, "minecraft:collision_box": {"width": 0.8, "height": 1}})
    entity("sync", properties={"cpk:state": {"type": "int", "range": [0, 1000], "default": 0, "client_sync": True}})
    lengths = (40000, 54000, 57000, 70000)
    entity("statements")
    for index, length in enumerate(lengths):
        text = "t.a = 0.5;" * ((length - 9) // 10) + "return 2;"
        dump(RP / "animations" / f"statements_{index}.json", {"format_version": "1.8.0", "animations": {
            f"animation.cpk.statements_{index}": {"loop": True, "bones": {f"bar{index}": {"scale": [1, text, 1]}}}}})


def structures():
    def text(value):
        return pack("<H", len(value)) + value.encode()

    def value(kind, data):
        if kind in (1, 3, 5):
            return pack("<" + {1: "b", 3: "i", 5: "f"}[kind], data)
        if kind == 8:
            return text(data)
        if kind == 9:
            return pack("<Bi", data[0], len(data[1])) + b"".join(value(data[0], entry) for entry in data[1])
        return b"".join(bytes([child]) + text(name) + value(child, entry) for name, (child, entry) in data.items()) + b"\0"

    for name in ("player", "pig"):
        actor = {"identifier": (8, f"minecraft:{name}"), "Pos": (9, (5, [0.5, 0.0, 0.5])),
                 "Motion": (9, (5, [0.0] * 3)), "Rotation": (9, (5, [0.0] * 2)),
                 "CustomName": (8, f"cpk {name}"), "CustomNameVisible": (1, 1)}
        data = {"format_version": (3, 1), "size": (9, (3, [1, 1, 1])), "structure_world_origin": (9, (3, [0, 0, 0])),
                "structure": (10, {"block_indices": (9, (9, [(3, [-1]), (3, [-1])])), "entities": (9, (10, [actor])),
                                   "palette": (10, {"default": (10, {"block_palette": (9, (10, [])),
                                                                     "block_position_data": (10, {})})})})}
        path = BP / "structures" / "cpk" / f"{name}.mcstructure"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(b"\x0a\0\0" + value(10, data))


def packs():
    ids = ["7a2f61d4-0c1b-4e07-9d55-61b2c8e4f3a%d" % index for index in range(1, 8)]
    header = {"name": "pack.name", "description": "pack.description", "version": VERSION, "min_engine_version": [1, 26, 70]}
    dump(BP / "manifest.json", {"format_version": 2, "header": {**header, "uuid": ids[0]},
        "modules": [{"type": "data", "uuid": ids[1], "version": VERSION},
                    {"type": "script", "language": "javascript", "uuid": ids[2], "entry": "scripts/main.js", "version": VERSION}],
        "dependencies": [{"module_name": "@minecraft/server", "version": "2.12.0"}, {"uuid": ids[3], "version": VERSION}]})
    dump(RP / "manifest.json", {"format_version": 2, "header": {**header, "uuid": ids[3]},
        "modules": [{"type": "resources", "uuid": ids[4], "version": VERSION}]})
    dump(OVERLAY / "manifest.json", {"format_version": 2,
        "header": {**header, "name": "Client pack overlay", "description": "Same keys and paths as the base pack", "uuid": ids[5]},
        "modules": [{"type": "resources", "uuid": ids[6], "version": VERSION}]})
    names = {"en_US": ("Client pack controls", "Glyphs, cubemaps, blocks, and structures"),
             "ko_KR": ("클라이언트 팩 대조", "글리프, 큐브맵, 블록, 구조물")}
    for root in (BP, RP):
        dump(root / "texts" / "languages.json", list(names))
        for code, (name, description) in names.items():
            lines = [f"pack.name={name}", f"pack.description={description}"]
            if root == RP:
                lines += ["cpk.layer=base", "cpk.only_base=base", "enchantment.damage.all=§kSharpness"]
            write(root / "texts" / f"{code}.lang", "\n".join(lines) + "\n")
    for code in names:
        write(OVERLAY / "texts" / f"{code}.lang", "cpk.layer=overlay\n")


def beta_packs():
    for index, (name, version) in enumerate((("full", "2.13.0-beta.1.26.70-stable"), ("short", "2.13.0-beta"))):
        root = ROOT.parent / f"client-pack-beta-{name}" / "bp"
        ids = [f"b90e4c17-35d8-4a6e-8f21-0d7c5e9a1{index}{part}0" for part in range(3)]
        dump(root / "manifest.json", {"format_version": 2,
            "header": {"name": f"Client pack beta {name}", "description": version, "uuid": ids[0], "version": VERSION,
                       "min_engine_version": [1, 26, 70]},
            "modules": [{"type": "script", "language": "javascript", "uuid": ids[1], "entry": "scripts/main.js",
                         "version": VERSION}],
            "dependencies": [{"module_name": "@minecraft/server", "version": version}]})
        write(root / "scripts" / "main.js", 'import { system } from "@minecraft/server";\n\n'
              f'system.run(() => console.warn("{name} version string loaded"));\n')


glyphs()
cubemap(RP, 1024, PALETTE.values())
cubemap(OVERLAY, 417, reversed(PALETTE.values()))
blocks(textures())
entities()
structures()
packs()
beta_packs()
