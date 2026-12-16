"""Generate the items, attachables, player properties, and player animations of the client attachable controls."""
from pathlib import Path
from struct import pack
import json
import zlib

ROOT = Path(__file__).resolve().parent
BP, RP = ROOT / "bp", ROOT / "rp"
VERSION = [1, 0, 0]
COLORS = {"red": (255, 0, 0, 255), "green": (0, 255, 0, 255), "blue": (0, 0, 255, 255)}
HAND = "q.item_slot_to_bone_name(c.item_slot)"


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf8", newline="\n")


def png(name, color, size=16):
    def chunk(kind, data):
        return pack(">I", len(data)) + kind + data + pack(">I", zlib.crc32(kind + data))
    rows = b"".join(b"\0" + b"".join(bytes(color(x, y)) for x in range(size)) for y in range(size))
    path = RP / "textures" / "cac" / f"{name}.png"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b""))


def cube(origin, size, column=0):
    face = {"uv": [column * 4 + 1, 1], "uv_size": [2, 2]}
    return {"origin": origin, "size": size,
            "uv": {name: face for name in ("north", "south", "east", "west", "up", "down")}}


def bar(index):
    origin = [index * 4 - 6, 12, 0]
    return {"name": f"bar{index}", "parent": "hold", "pivot": origin, "cubes": [cube(origin, [3, 16, 3], index)]}


def attachable(identifier, bones, textures=("palette",), animate=None, index="0", before=None):
    name = identifier.split(":")[1]
    dump(RP / "models" / "entity" / f"{name}.geo.json", {"format_version": "1.16.0", "minecraft:geometry": [{
        "description": {"identifier": f"geometry.cac.{name}", "texture_width": 16, "texture_height": 16,
                        "visible_bounds_width": 8, "visible_bounds_height": 8}, "bones": bones}]})
    keys = [f"layer{i}" for i in range(len(textures))]
    dump(RP / "render_controllers" / f"{name}.json", {"format_version": "1.8.0", "render_controllers": {
        f"controller.render.cac_{name}": {"arrays": {"textures": {"Array.all": [f"Texture.{key}" for key in keys]}},
            "geometry": "Geometry.default", "materials": [{"*": "Material.default"}], "textures": [f"Array.all[{index}]"]}}})
    description = {"identifier": identifier, "materials": {"default": "entity_alphatest"},
                   "textures": {key: f"textures/cac/{texture}" for key, texture in zip(keys, textures)},
                   "geometry": {"default": f"geometry.cac.{name}"}, "render_controllers": [f"controller.render.cac_{name}"]}
    scripts = {}
    if before:
        scripts["initialize"], scripts["pre_animation"] = before
    if animate:
        posed, condition = animate
        dump(RP / "animations" / f"{name}.json", {"format_version": "1.8.0", "animations": {
            f"animation.cac.{name}": {"loop": True, "bones": posed}}})
        description["animations"] = {"pose": f"animation.cac.{name}"}
        scripts["animate"] = [{"pose": condition}] if condition else ["pose"]
    if scripts:
        description["scripts"] = scripts
    dump(RP / "attachables" / f"{name}.json", {"format_version": "1.10.0",
                                               "minecraft:attachable": {"description": description}})


def item(name):
    dump(BP / "items" / f"{name}.json", {"format_version": "1.21.60", "minecraft:item": {
        "description": {"identifier": f"cac:{name}"},
        "components": {"minecraft:icon": "stick", "minecraft:allow_off_hand": True}}})


def held(name, bones=None, **options):
    item(name)
    attachable(f"cac:{name}", bones or [hold()], **options)


def hold(name="hold", column=0):
    return {"name": name, "pivot": [0, 0, 0], "binding": HAND, "cubes": [cube([-3, 18, -3], [6, 6, 6], column)]}


def attachables():
    for name, color in COLORS.items():
        png(name, lambda x, y, color=color: color)
    png("palette", lambda x, y: list(COLORS.values())[min(x // 4, 2)])
    png("shape", lambda x, y: COLORS["red" if y < 8 else "green"] if abs(x - 7.5) + abs(y - 7.5) < 8 else (0, 0, 0, 0))
    attachable("minecraft:stick", [hold()], textures=("green",))
    frame = {"name": "hold", "pivot": [0, 0, 0], "binding": HAND}
    heights = lambda *values: ({f"bar{i}": {"scale": [1, value, 1]} for i, value in enumerate(values)}, None)
    bars = [frame, bar(0), bar(1), bar(2)]
    held("prop", bars, animate=heights("q.property('cac:synced') / 10", "q.property('cac:local') / 10", 1))
    held("cool", bars, animate=heights("q.cooldown_time_remaining('cac_free') / 10",
                                      "q.cooldown_time_remaining / 10", 1))
    held("time", textures=tuple(COLORS), index="math.mod(q.anim_time, 3)")
    held("layer", textures=tuple(COLORS), index="q.property('cac:synced')")
    run = lambda name, value: [f"v.{name} = {value} == v.{name}_last ? v.{name} + 1 : 0;",
                               f"v.{name}_last = {value};", f"v.{name}_max = math.max(v.{name}_max, v.{name});"]
    zero = lambda name: [f"v.{name}{part} = 0;" for part in ("", "_last", "_max")]
    held("step", bars, animate=heights("v.property_max / 10", "v.clock_max / 10", 1),
         before=(zero("property") + zero("clock"), run("property", "q.property('cac:smooth')") + run("clock", "q.life_time")))
    held("slot", bars, animate=heights("c.item_slot == 'main_hand'", "c.item_slot == 'off_hand'", 1))
    for name in ("body", "root"):
        held(name, [hold(name, 1)])
    held("mesh", [{**frame, "texture_meshes": [{"texture": "layer0", "position": [0, 18, 0], "local_pivot": [8, 0, 8]}]}],
         textures=("shape",))


def player():
    integer = lambda sync: {"type": "int", "range": [0, 10], "default": 0, "client_sync": sync}
    dump(BP / "entities" / "player.json", {"format_version": "1.21.0", "minecraft:entity": {
        "description": {"identifier": "minecraft:player", "is_spawnable": False, "is_summonable": False,
                        "properties": {"cac:synced": integer(True), "cac:local": integer(False),
                                       "cac:smooth": {"type": "float", "range": [0.0, 1000.0], "default": 0.0, "client_sync": True}},
                        "animations": {"swing": "controller.animation.cac.swing"}, "scripts": {"animate": ["swing"]}},
        "components": {
            "minecraft:type_family": {"family": ["player"]}, "minecraft:collision_box": {"width": 0.6, "height": 1.8},
            "minecraft:health": {"value": 20, "max": 20}, "minecraft:movement": {"value": 0.1},
            "minecraft:attack": {"damage": 1}, "minecraft:physics": {}, "minecraft:pushable": {},
            "minecraft:breathable": {"total_supply": 15, "suffocate_time": -1},
            "minecraft:can_climb": {}, "minecraft:player.saturation": {"value": 20},
            "minecraft:player.exhaustion": {"value": 0, "max": 20}, "minecraft:player.level": {"value": 0, "max": 24791},
            "minecraft:player.experience": {"value": 0, "max": 1}}}})
    dump(BP / "animation_controllers" / "swing.json", {"format_version": "1.10.0", "animation_controllers": {
        "controller.animation.cac.swing": {"initial_state": "idle", "states": {
            "idle": {"transitions": [{"swinging": "variable.attack_time > 0"}]},
            "swinging": {"on_entry": ["/scriptevent cac:log swing"],
                         "transitions": [{"idle": "variable.attack_time <= 0"}]}}}}})
    still = {"leftarm": {"rotation": [0, 0, 0]}}
    poses = {
        "roll": {"waist": {"rotation": ["q.anim_time * 90", 0, 0]}},
        "block": {"rightitem": {"rotation": [-20, 44, 0], "position": [10.8, 9.84, 10.8], "scale": 2.67}},
        "swing": {"head": {"position": [0, "v.tcos0 * 0.5", 0]}},
        "glide": {"head": {"position": [0, "q.is_gliding * 12", 0]}, **still},
        "delta": {"head": {"position": [0, "100 * math.sqrt(math.pow(q.position_delta(0), 2)"
                                        " + math.pow(q.position_delta(2), 2))", 0]}},
        "fall": {"head": {"position": [0, "-100 * q.position_delta(1)", 0]}},
        "speed": {"head": {"position": [0, "q.ground_speed * 2", 0]}},
        "pivot": {"head": {"position": [0, "(q.get_default_bone_pivot('rightarm', 1) - 21) * 10", 0]}},
    }
    dump(RP / "animations" / "player.json", {"format_version": "1.8.0", "animations": {
        **{f"animation.cac.player.{name}": {"loop": True, "bones": bones} for name, bones in poses.items()},
        "animation.elytra.gliding": {"loop": True, "bones": {
            "leftwing": {"rotation": [0, 0, 60]}, "rightwing": {"rotation": [0, 0, -60]}}}}})


def packs():
    header = {"description": "Held models, cooldowns, player properties, and player animations", "version": VERSION,
              "min_engine_version": [1, 26, 70]}
    ids = ["7c2e5da3-7b46-4f90-a3d8-60e1fb4e2d7%d" % index for index in range(1, 6)]
    dump(BP / "manifest.json", {"format_version": 2,
        "header": {"name": "Client attachable controls BP", "uuid": ids[0], **header},
        "modules": [{"type": "data", "uuid": ids[1], "version": VERSION},
                    {"type": "script", "language": "javascript", "uuid": ids[2], "entry": "scripts/main.js",
                     "version": VERSION}],
        "dependencies": [{"module_name": "@minecraft/server", "version": "2.12.0"}, {"uuid": ids[3], "version": VERSION}]})
    dump(RP / "manifest.json", {"format_version": 2,
        "header": {"name": "Client attachable controls RP", "uuid": ids[3], **header},
        "modules": [{"type": "resources", "uuid": ids[4], "version": VERSION}]})


attachables()
player()
packs()
