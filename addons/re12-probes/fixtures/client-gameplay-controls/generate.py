"""Generate the items, entities, dialogue, camera preset, and gauges of the client gameplay controls."""
from pathlib import Path
from struct import pack
import json
import zlib

ROOT = Path(__file__).resolve().parent
BP, RP = ROOT / "bp", ROOT / "rp"
VERSION = [1, 0, 0]
COLORS = ((255, 0, 0, 255), (0, 255, 0, 255), (0, 0, 255, 255), (255, 255, 255, 255))


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf8", newline="\n")


def palette():
    def chunk(kind, data):
        return pack(">I", len(data)) + kind + data + pack(">I", zlib.crc32(kind + data))
    row = b"\0" + b"".join(bytes(COLORS[x // 4]) for x in range(16))
    path = RP / "textures" / "cgp" / "palette.png"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", pack(">IIBBBBB", 16, 16, 8, 6, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(row * 16)) + chunk(b"IEND", b""))


def item(name, **components):
    dump(BP / "items" / f"{name}.json", {"format_version": "1.21.120", "minecraft:item": {
        "description": {"identifier": f"cgp:{name}"},
        "components": {"minecraft:icon": "stick", "minecraft:max_stack_size": 16,
                       **{f"minecraft:{key}": value for key, value in components.items()}}}})


def items():
    eat = {"use_animation": "eat", "use_modifiers": {"use_duration": 0.5, "movement_modifier": 1}}
    always = {"nutrition": 0, "saturation_modifier": 0, "can_always_eat": True}
    item("empty_food", food={}, **eat)
    item("plain_food", food={"nutrition": 1, "saturation_modifier": 0, "can_always_eat": False}, **eat)
    for kind in ("attack", "use"):
        item(f"{kind}_cooldown", food=always, cooldown={"category": f"cgp_{kind}", "duration": 3, "type": kind}, **eat)
    reach = {"min": 0, "max": 5}
    for name, conditions in (("lance", {"damage_conditions": {"max_duration": 200, "min_relative_speed": 4}}),
                             ("hook", {"dismount_conditions": {"max_duration": 200, "min_speed": 9}})):
        item(name, use_modifiers={"use_duration": 600, "movement_modifier": 1},
             kinetic_weapon={"delay": 2, "reach": reach, "creative_reach": reach, "hitbox_margin": 0.25,
                             "damage_multiplier": 1, **conditions})


def entity(identifier, **options):
    description = {"identifier": identifier, "is_summonable": True, "is_spawnable": False,
                   **options.pop("description", {})}
    components = {"minecraft:physics": {}, "minecraft:health": {"value": 1000, "max": 1000},
                  "minecraft:collision_box": {"width": 0.8, "height": 1.8}, **options.pop("components", {})}
    name = identifier.split(":")[1]
    dump(BP / "entities" / f"{name}.json", {"format_version": "1.21.0", "minecraft:entity": {
        "description": description, "components": components, **options}})


def entities():
    entity("cgp:target")
    entity("cgp:seat", components={"minecraft:rideable": {"seat_count": 1, "family_types": ["cgp_rider"],
                                                         "seats": {"position": [0, 0.5, 0]}}})
    entity("cgp:rider", components={"minecraft:type_family": {"family": ["cgp_rider"]}})
    entity("minecraft:ender_dragon")
    entity("cgp:pair", description={"properties": {name: {"type": "int", "range": [0, 1], "default": 0, "client_sync": True}
                                                  for name in ("cgp:state", "cgp:twin")}},
           component_groups={f"cgp:look{i}": {"minecraft:variant": {"value": i}, "minecraft:mark_variant": {"value": i}}
                             for i in range(2)},
           events={f"cgp:look{i}": {"remove": {"component_groups": [f"cgp:look{1 - i}"]},
                                    "add": {"component_groups": [f"cgp:look{i}"]},
                                    "set_property": {"cgp:state": i, "cgp:twin": i}} for i in range(2)})
    face = {"uv": [1, 1], "uv_size": [2, 2]}

    def bar(index):
        uv = {**face, "uv": [index * 4 + 1, 1]}
        return {"name": f"bar{index}", "pivot": [index * 6 - 9, 0, 0], "cubes": [{
            "origin": [index * 6 - 11, 0, -2], "size": [4, 16, 4],
            "uv": {side: uv for side in ("north", "south", "east", "west", "up", "down")}}]}
    dump(RP / "models" / "entity" / "gauge.geo.json", {"format_version": "1.12.0", "minecraft:geometry": [{
        "description": {"identifier": "geometry.cgp.gauge", "texture_width": 16, "texture_height": 16,
                        "visible_bounds_width": 4, "visible_bounds_height": 4},
        "bones": [bar(index) for index in range(4)]}]})
    dump(RP / "render_controllers" / "gauge.json", {"format_version": "1.8.0", "render_controllers": {
        "controller.render.cgp_gauge": {"geometry": "Geometry.default", "materials": [{"*": "Material.default"}],
                                        "textures": ["Texture.default"]}}})
    gauges = {
        "pair": ("v.twin / 60", "v.variant / 60", "v.mark / 60"),
        "target": ("v.between / math.max(v.frames, 1)", "q.cape_flap_amount", "q.modified_move_speed"),
        "seat": (1, 1, 1), "rider": (1, 0, 0), "ender_dragon": (1, 1, 1),
    }
    before = {
        "pair": ["v.twin = v.twin + (q.property('cgp:twin') != q.property('cgp:state'));", "v.variant = v.variant + (q.variant != q.property('cgp:state'));",
                 "v.mark = v.mark + (q.variant != q.mark_variant);"],
        "target": ["t.moved = math.abs(q.position(0) - v.last) > 0.001;", "v.seen = t.moved ? q.life_time : v.seen;",
                   "v.frames = v.frames + (q.life_time - v.seen < 0.1);", "v.between = v.between + t.moved;",
                   "v.last = q.position(0);"],
    }
    for name, heights in gauges.items():
        dump(RP / "animations" / f"{name}.json", {"format_version": "1.8.0", "animations": {
            f"animation.cgp.{name}": {"loop": True, "bones": {
                f"bar{index}": {"scale": [1, height, 1]} for index, height in enumerate((*heights, 1))}}}})
        scripts = {"animate": ["pose"]}
        if name in before:
            scripts["initialize"] = ["v.frames = 0;", "v.variant = 0;", "v.mark = 0;", "v.twin = 0;", "v.between = 0;", "v.seen = -1;",
                                     "v.last = q.position(0);"]
            scripts["pre_animation"] = before[name]
        identifier = "minecraft:ender_dragon" if name == "ender_dragon" else f"cgp:{name}"
        dump(RP / "entity" / f"{name}.entity.json", {"format_version": "1.10.0", "minecraft:client_entity": {
            "description": {"identifier": identifier, "materials": {"default": "entity_alphatest"},
                            "textures": {"default": "textures/cgp/palette"}, "geometry": {"default": "geometry.cgp.gauge"},
                            "render_controllers": ["controller.render.cgp_gauge"], "scripts": scripts,
                            "animations": {"pose": f"animation.cgp.{name}"}}}})


def player_gauges():
    rate = "v.cgp_rate = math.lerp(v.cgp_rate ?? 60, 1 / math.max(q.delta_time, 0.001), 0.02); return v.cgp_rate / 10;"
    worst = "v.cgp_worst = math.max((v.cgp_worst ?? 0) * 0.995, q.delta_time); return v.cgp_worst * 100;"
    dump(RP / "animations" / "player.json", {"format_version": "1.8.0", "animations": {
        "animation.cgp.player.fps": {"loop": True, "bones": {
            "head": {"position": [0, rate, 0]}, "rightArm": {"position": [0, worst, 0]}}}}})


def scenes():
    close = {"self": "/dialogue open @initiator @initiator cgp_self", "npc": "/dialogue open @e[type=npc,c=1] @initiator cgp_npc"}
    dump(BP / "dialogue" / "loop.json", {"format_version": "1.17", "minecraft:npc_dialogue": {"scenes": [{
        "scene_tag": f"cgp_{name}", "npc_name": name, "text": "Close this with Escape",
        "on_close_commands": [f"/scriptevent cgp:log closed {name}",
                              command],
        "buttons": [{"name": "Stop", "commands": ["/kill @initiator"]}]} for name, command in close.items()]}})
    dump(BP / "cameras" / "presets" / "orbit.json", {"format_version": "1.21.0", "minecraft:camera_preset": {
        "identifier": "cgp:orbit", "inherit_from": "minecraft:follow_orbit", "radius": 4, "view_offset": [2, 1]}})


def packs():
    header = {"description": "Food, cooldowns, kinetic weapons, entity sync, dialogue, and cameras", "version": VERSION,
              "min_engine_version": [1, 26, 70]}
    ids = ["5d1c7f1e-9a40-4c55-8f0b-3b6a1f27c8d%d" % index for index in range(1, 6)]
    dump(BP / "manifest.json", {"format_version": 2,
        "header": {"name": "Client gameplay controls BP", "uuid": ids[0], **header},
        "modules": [{"type": "data", "uuid": ids[1], "version": VERSION},
                    {"type": "script", "language": "javascript", "uuid": ids[2], "entry": "scripts/main.js",
                     "version": VERSION}],
        "dependencies": [{"module_name": "@minecraft/server", "version": "2.12.0"}, {"uuid": ids[3], "version": VERSION}]})
    dump(RP / "manifest.json", {"format_version": 2,
        "header": {"name": "Client gameplay controls RP", "uuid": ids[3], **header},
        "modules": [{"type": "resources", "uuid": ids[4], "version": VERSION}]})


palette()
items()
entities()
player_gauges()
scenes()
packs()
