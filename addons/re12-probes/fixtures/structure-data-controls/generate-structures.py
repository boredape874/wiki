"""Write seven small, original little-endian NBT structures for the console probe."""
from pathlib import Path
from struct import pack
import sys

def string(value):
    encoded = value.encode("utf-8")
    return pack("<H", len(encoded)) + encoded

def value(kind, data):
    if kind in (1, 2, 3, 5):
        return pack("<" + {1: "b", 2: "h", 3: "i", 5: "f"}[kind], data)
    if kind == 8:
        return string(data)
    if kind == 9:
        child, entries = data
        return pack("<Bi", child, len(entries)) + b"".join(value(child, x) for x in entries)
    if kind == 10:
        return b"".join(bytes([k]) + string(n) + value(k, v) for n, (k, v) in data.items()) + b"\0"
    raise ValueError(kind)

def entity(identifier, **fields):
    return {
        "identifier": (8, identifier),
        "Pos": (9, (5, [0.5, 0.0, 0.5])),
        "Motion": (9, (5, [0.0, 0.0, 0.0])),
        "Rotation": (9, (5, [0.0, 0.0])),
        **fields,
    }

def structure(entities=(), chest=None):
    palette = []
    data = {}
    if chest is not None:
        palette.append({"name": (8, "minecraft:chest"), "states": (10, {}), "version": (3, 18168865)})
        data["0"] = (10, {"block_entity_data": (10, {
            "id": (8, "Chest"), "x": (3, 0), "y": (3, 0), "z": (3, 0),
            "Items": (9, (10, chest)),
        })})
    return {
        "format_version": (3, 1), "size": (9, (3, [1, 1, 1])),
        "structure_world_origin": (9, (3, [0, 0, 0])),
        "structure": (10, {
            "block_indices": (9, (9, [(3, [0 if chest is not None else -1]), (3, [-1])])),
            "entities": (9, (10, entities)),
            "palette": (10, {"default": (10, {
                "block_palette": (9, (10, palette)), "block_position_data": (10, data),
            })}),
        }),
    }

def main(pack_path):
    dest = Path(pack_path) / "structures" / "nsc"
    dest.mkdir(parents=True)
    stone = {"Name": (8, "minecraft:stone"), "Count": (1, 1), "Damage": (2, 0), "Slot": (1, 0)}
    stone_with_block = {**stone, "Block": (10, {
        "name": (8, "minecraft:stone"), "states": (10, {}), "version": (3, 18168865),
    })}
    variants = {
        "pig_0": structure([entity("minecraft:pig", Invulnerable=(1, 0))]),
        "pig_1": structure([entity("minecraft:pig", Invulnerable=(1, 1))]),
        "slime_0": structure([entity("minecraft:slime", Size=(1, 0))]),
        "slime_3": structure([entity("minecraft:slime", Size=(1, 3))]),
        "chest_empty": structure(chest=[]),
        "chest_name": structure(chest=[stone]),
        "chest_block": structure(chest=[stone_with_block]),
    }
    for name, data in variants.items():
        with (dest / (name + ".mcstructure")).open("xb") as output:
            output.write(b"\x0a\0\0" + value(10, data))

if __name__ == "__main__":
    main(sys.argv[1])
