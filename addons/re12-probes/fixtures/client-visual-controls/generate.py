"""Generate the models, textures, particles, entities, and structures of the client visual controls."""
from pathlib import Path
from struct import pack
import json
import zlib

ROOT = Path(__file__).resolve().parent
BP, RP = ROOT / "bp", ROOT / "rp"


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf8", newline="\n")


def png(path, rgb, size=16):
    def chunk(kind, data):
        return pack(">I", len(data)) + kind + data + pack(">I", zlib.crc32(kind + data))
    row = b"\x00" + bytes(rgb) * size
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(row * size)) + chunk(b"IEND", b""))


def string(value):
    data = value.encode("utf8")
    return pack("<H", len(data)) + data


def tag(kind, name, payload):
    return bytes([kind]) + string(name) + payload


def compound(*tags):
    return b"".join(tags) + b"\x00"


def sequence(kind, entries):
    return bytes([kind]) + pack("<i", len(entries)) + b"".join(entries)


def ints(values):
    return sequence(3, [pack("<i", v) for v in values])


def byte(name, value):
    return tag(1, name, pack("<B", value))


def integer(name, value):
    return tag(3, name, pack("<i", value))


def real(name, value):
    return tag(5, name, pack("<f", value))


def saved_entity(identifier, *fields):
    position = sequence(5, [pack("<f", v) for v in (0.5, 0.0, 0.5)])
    return compound(tag(8, "identifier", string(identifier)), tag(9, "Pos", position), *fields)


def structure(name, saved):
    palette = compound(tag(9, "block_palette", sequence(10, [])), tag(10, "block_position_data", compound()))
    body = compound(tag(9, "block_indices", sequence(9, [ints([-1]), ints([-1])])),
                    tag(9, "entities", sequence(10, [saved])),
                    tag(10, "palette", compound(tag(10, "default", palette))))
    path = BP / "structures" / "cvc" / f"{name}.mcstructure"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(tag(10, "", compound(integer("format_version", 1), tag(9, "size", ints([1, 1, 1])),
                                          tag(10, "structure", body), tag(9, "structure_world_origin", ints([0, 0, 0])))))


def cart(*fields):
    gold = compound(tag(8, "name", string("minecraft:gold_block")), tag(10, "states", compound()),
                    integer("version", 18168865))
    return saved_entity("minecraft:minecart", *fields, tag(10, "DisplayBlock", gold))


def cloud(color):
    return saved_entity("minecraft:area_effect_cloud", integer("Duration", 2147483647), real("Radius", 1.5),
                        real("RadiusPerTick", 0.0), real("RadiusOnUse", 0.0), integer("DurationOnUse", 0),
                        integer("ParticleColor", color), integer("ParticleId", 0))


def particle(name, color, extra):
    components = {
        "minecraft:emitter_rate_instant": {"num_particles": 1},
        "minecraft:emitter_lifetime_once": {"active_time": 1},
        "minecraft:emitter_shape_point": {},
        "minecraft:particle_lifetime_expression": {"max_lifetime": 30},
        "minecraft:particle_appearance_billboard": {
            "size": [0.3, 0.3], "facing_camera_mode": "lookat_xyz",
            "uv": {"texture_width": 16, "texture_height": 16, "uv": [0, 0], "uv_size": [16, 16]}},
        "minecraft:particle_appearance_tinting": {"color": color},
        **extra,
    }
    dump(RP / "particles" / f"{name}.json", {"format_version": "1.10.0", "particle_effect": {
        "description": {"identifier": f"cvc:{name}", "basic_render_parameters": {
            "material": "particles_alpha", "texture": "textures/cvc/white"}},
        "components": components}})


def box(identifier, bone):
    return {"description": {"identifier": identifier, "texture_width": 16, "texture_height": 16,
                            "visible_bounds_width": 4, "visible_bounds_height": 4, "visible_bounds_offset": [0, 1, 0]},
            "bones": [{"name": bone, "pivot": [0, 8, 0],
                       "cubes": [{"origin": [-2, 0, -2], "size": [4, 16, 4], "uv": [0, 0]}]}]}


def hand(identifier, bone):
    return {"description": {"identifier": identifier, "texture_width": 16, "texture_height": 16,
                            "visible_bounds_width": 4, "visible_bounds_height": 4, "visible_bounds_offset": [0, 1, 0]},
            "bones": [{"name": bone, "pivot": [0, 8, 0]}]}


def entity(name, geometry, animation=None, **description):
    dump(BP / "entities" / f"{name}.json", {"format_version": "1.21.90", "minecraft:entity": {
        "description": {"identifier": f"cvc:{name}", "is_spawnable": False, "is_summonable": True},
        "components": {"minecraft:physics": {}, "minecraft:health": {"value": 20, "max": 20},
                       "minecraft:collision_box": {"width": 0.5, "height": 1}}}})
    client = {"identifier": f"cvc:{name}", "materials": {"default": "entity_alphatest"},
              "textures": {"default": "textures/cvc/orange"}, "geometry": {"default": geometry},
              "render_controllers": ["controller.render.default"], **description}
    if animation:
        client["animations"] = {"pose": animation}
        client["scripts"] = {"animate": ["pose"]}
    dump(RP / "entity" / f"{name}.entity.json", {"format_version": "1.10.0", "minecraft:client_entity": {"description": client}})


def pose(name, bone, rotation):
    dump(RP / "animations" / f"{name}.animation.json", {"format_version": "1.8.0", "animations": {
        f"animation.cvc.{name}": {"loop": True, "bones": {bone: {"rotation": rotation}}}}})


if __name__ == "__main__":
    png(RP / "textures/cvc/white.png", (255, 255, 255))
    png(RP / "textures/cvc/orange.png", (255, 140, 0))

    structure("slime_4", saved_entity("minecraft:slime", byte("Size", 4)))
    structure("slime_80", saved_entity("minecraft:slime", byte("Size", 80)))
    structure("cart_low", cart(byte("CustomDisplayTile", 1), integer("DisplayOffset", 0)))
    structure("cart_high", cart(byte("CustomDisplayTile", 1), integer("DisplayOffset", 32)))
    structure("cart_off", cart(byte("CustomDisplayTile", 0), integer("DisplayOffset", 0)))
    structure("cloud_green", cloud(-16711936))
    structure("cloud_red", cloud(-65536))

    particle("vector", ["variable.dir.x", "variable.dir.y", "variable.dir.z", 1], {})
    particle("plain", [1, 1, 0, 1], {})
    particle("glass", [0, 1, 1, 1], {"minecraft:particle_expire_if_in_blocks": ["minecraft:glass"]})
    particle("parametric", [1, 0, 1, 1], {"minecraft:particle_motion_parametric": {"relative_position": [0, 1.5, 0]}})

    dump(RP / "models/entity/cvc.geo.json", {"format_version": "1.12.0", "minecraft:geometry": [
        box("geometry.cvc.box", "body"), box("geometry.cvc.hangul", "머리"),
        hand("geometry.cvc.hand", "rightItem"), hand("geometry.cvc.hand_lower", "rightitem"),
        hand("geometry.cvc.hand_other", "other"),
        {"description": {"identifier": "geometry.cvc.poly", "texture_width": 16, "texture_height": 16,
                         "visible_bounds_width": 4, "visible_bounds_height": 4, "visible_bounds_offset": [0, 1, 0]},
         "bones": [{"name": "body", "pivot": [0, 0, 0], "poly_mesh": {
             "normalized_uvs": True,
             "positions": [[-8, 0, -8], [8, 0, -8], [8, 0, 8], [-8, 0, 8], [0, 20, 0]],
             "normals": [[0, 1, 0]], "uvs": [[0, 0], [1, 0], [1, 1], [0, 1]],
             "polys": [[[a, 0, 0], [4, 0, 1], [b, 0, 2], [b, 0, 2]]
                       for x, y in ((0, 1), (1, 2), (2, 3), (3, 0)) for a, b in ((x, y), (y, x))]}}]},
    ]})

    pose("still", "body", [0, 0, 0])
    pose("constant", "body", [0, 0, 45])
    pose("statements", "body", [0, 0, "variable.a = 30; return variable.a + 15;"])
    pose("hangul", "머리", [0, 0, 45])
    entity("still", "geometry.cvc.box", "animation.cvc.still")
    entity("constant", "geometry.cvc.box", "animation.cvc.constant")
    entity("statements", "geometry.cvc.box", "animation.cvc.statements")
    entity("hangul", "geometry.cvc.hangul", "animation.cvc.hangul")
    entity("hangul_still", "geometry.cvc.hangul")
    entity("comma", "geometry.cvc.box", "animation.cvc.comma")
    entity("poly", "geometry.cvc.poly")
    entity("hand_on", "geometry.cvc.hand", enable_attachables=True)
    entity("hand_off", "geometry.cvc.hand")
    entity("hand_lower", "geometry.cvc.hand_lower")
    entity("hand_other", "geometry.cvc.hand_other", enable_attachables=True)
