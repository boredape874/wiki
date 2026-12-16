import json
import shutil
import struct
import sys
import zlib
from pathlib import Path

ROOT = Path(__file__).parent
RP = ROOT / "rp"
PACK_ID = "4b8e2d17-6c3f-4a95-8e70-9d1f5a2b7c%02d"
VERSION = [1, 0, 0]


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf8", newline="\n")


def cubemap(size=512):
    chunk = lambda kind, data: struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
    for index, color in enumerate([(255, 0, 0), (0, 255, 0), (0, 0, 255), (255, 255, 0), (0, 255, 255), (255, 0, 255)]):
        rows = (b"\0" + bytes((*color, 255)) * size) * size
        path = RP / "textures" / "environment" / "overworld_cubemap" / f"cubemap_{index}.png"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
                         + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b""))


def atmosphere(name, zenith, horizon):
    dump(RP / "atmospherics" / f"{name}.json", {"format_version": "1.21.40", "minecraft:atmosphere_settings": {
        "description": {"identifier": f"cdf:{name}"}, "rayleigh_strength": 5.0,
        "sky_zenith_color": zenith, "sky_horizon_color": horizon}})


def lighting(name, lux, color):
    dump(RP / "lighting" / f"{name}.json", {"format_version": "1.21.80", "minecraft:lighting_settings": {
        "description": {"identifier": f"cdf:{name}"},
        "directional_lights": {"orbital": {"sun": {"illuminance": lux, "color": color},
                                           "moon": {"illuminance": 0.1, "color": color},
                                           "orbital_offset_degrees": 0.0}},
        "ambient": {"color": "#FFFFFF", "illuminance": 0.02}}})


def client_biome(biome, style):
    dump(RP / "biomes" / f"{biome}.client_biome.json", {"format_version": "1.21.120", "minecraft:client_biome": {
        "description": {"identifier": f"minecraft:{biome}"}, "components": {
            "minecraft:atmosphere_identifier": {"atmosphere_identifier": f"cdf:{style}"},
            "minecraft:lighting_identifier": {"lighting_identifier": f"cdf:{style}"}}}})


def main(capability="pbr", light_type="point_light", sky="atmosphere"):
    shutil.rmtree(RP, ignore_errors=True)
    header = {"name": "Client deferred controls RP", "description": "Sky, local light, and pbr capability controls",
              "uuid": PACK_ID % 1, "version": VERSION, "min_engine_version": [1, 26, 70]}
    dump(RP / "manifest.json", {"format_version": 2, "header": header,
                                "modules": [{"type": "resources", "uuid": PACK_ID % 2, "version": VERSION}],
                                **({"capabilities": ["pbr"]} if capability == "pbr" else {})})
    atmosphere("red", [160, 0, 0], [255, 90, 90])
    atmosphere("green", [0, 120, 0], [90, 255, 90])
    lighting("red", 100.0, [255, 120, 120])
    lighting("green", 100.0, [120, 255, 120])
    client_biome("plains", "red")
    client_biome("the_end", "green")
    client_biome("hell", "green")
    dump(RP / "local_lighting" / "local_lighting.json", {"format_version": "1.21.120", "minecraft:local_light_settings": {
        "minecraft:torch": {"light_color": "#00ff00", "light_type": light_type}}})
    if sky == "cubemap":
        cubemap()


main(*sys.argv[1:])
