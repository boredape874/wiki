"""Generate four one-cell Bedrock structures and inspect their serialized list headers."""
from pathlib import Path
from struct import pack, unpack_from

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

def generate(directory):
    directory.mkdir(parents=True, exist_ok=True)
    for palette in ["empty", "stone"]:
        for entity in [False, True]:
            stone = compound(tag(8, "name", string("minecraft:stone")), tag(10, "states", compound()),
                             tag(3, "version", pack("<i", 18168865)))
            stand = compound(tag(8, "identifier", string("minecraft:armor_stand")),
                             tag(9, "Pos", sequence(5, [pack("<f", v) for v in (0.5, 0.0, 0.5)])))
            normal = palette == "stone"
            block_list = tag(9, "block_palette", sequence(10, [stone] if normal else []))
            default = compound(block_list, tag(10, "block_position_data", compound()))
            structure = compound(tag(9, "block_indices", sequence(9, [ints([0 if normal else -1]), ints([-1])])),
                                 tag(9, "entities", sequence(10, [stand] if entity else [])),
                                 tag(10, "palette", compound(tag(10, "default", default))))
            data = tag(10, "", compound(tag(3, "format_version", pack("<i", 1)), tag(9, "size", ints([1,1,1])),
                                        tag(10, "structure", structure), tag(9, "structure_world_origin", ints([0,0,0]))))
            path = directory / f"{palette}_{int(entity)}.mcstructure"
            path.write_bytes(data)
            raw = path.read_bytes()
            for name, expected in [("block_palette", int(normal)), ("entities", int(entity))]:
                header = tag(9, name, bytes([10]))
                assert raw.count(header) == 1
                count = unpack_from("<i", raw, raw.index(header) + len(header))[0]
                assert count == expected
                print(path.name, name, count)

if __name__ == "__main__":
    generate(Path(__file__).resolve().parent / "structures" / "re12")
