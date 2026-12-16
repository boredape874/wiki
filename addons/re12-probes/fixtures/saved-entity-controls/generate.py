"""Generate one-cell structures whose saved entities differ in a single field."""
from pathlib import Path
from struct import pack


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


def entity(identifier, *fields):
    position = sequence(5, [pack("<f", v) for v in (0.5, 0.0, 0.5)])
    return compound(tag(8, "identifier", string(identifier)), tag(9, "Pos", position), *fields)


def structure(saved):
    palette = compound(tag(9, "block_palette", sequence(10, [])), tag(10, "block_position_data", compound()))
    body = compound(
        tag(9, "block_indices", sequence(9, [ints([-1]), ints([-1])])),
        tag(9, "entities", sequence(10, [saved])),
        tag(10, "palette", compound(tag(10, "default", palette))),
    )
    return tag(10, "", compound(
        integer("format_version", 1),
        tag(9, "size", ints([1, 1, 1])),
        tag(10, "structure", body),
        tag(9, "structure_world_origin", ints([0, 0, 0])),
    ))


def cloud(duration):
    return entity("minecraft:area_effect_cloud", integer("Duration", duration), real("Radius", 2.0),
                  real("RadiusPerTick", 0.0), real("RadiusOnUse", 0.0), integer("DurationOnUse", 0))


VARIANTS = {
    "slime_1": entity("minecraft:slime", byte("Size", 1)),
    "slime_4": entity("minecraft:slime", byte("Size", 4)),
    "slime_80": entity("minecraft:slime", byte("Size", 80)),
    "cloud_short": cloud(60),
    "cloud_long": cloud(2147483647),
    "pig_open": entity("minecraft:pig", byte("Invulnerable", 0)),
    "pig_saved": entity("minecraft:pig", byte("Invulnerable", 1)),
}

if __name__ == "__main__":
    directory = Path(__file__).resolve().parent / "structures" / "re12"
    directory.mkdir(parents=True, exist_ok=True)
    for name, saved in VARIANTS.items():
        (directory / f"saved_{name}.mcstructure").write_bytes(structure(saved))
        print(name)
