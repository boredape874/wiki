"""Generate the manifests, fogs, entity, and item of the client player controls."""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent
BP, RP = ROOT / "bp", ROOT / "rp"
VERSION = [1, 0, 0]


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf8", newline="\n")


def fog(name, **distance):
    dump(RP / "fogs" / f"{name}.json", {"format_version": "1.16.100", "minecraft:fog_settings": {
        "description": {"identifier": f"cpl:{name}"}, "distance": distance}})


def manifests():
    header = {"description": "Camera, input, fog, and item use", "version": VERSION, "min_engine_version": [1, 26, 70]}
    ids = ["7a3d2f10-4b8e-4c61-8f27-6d0e9b5c2a0%d" % index for index in range(1, 6)]
    dump(BP / "manifest.json", {"format_version": 2,
        "header": {"name": "Client player controls BP", "uuid": ids[0], **header},
        "modules": [{"type": "data", "uuid": ids[1], "version": VERSION},
                    {"type": "script", "language": "javascript", "uuid": ids[2], "entry": "scripts/main.js",
                     "version": VERSION}],
        "dependencies": [{"module_name": "@minecraft/server", "version": "2.12.0"},
                         {"uuid": ids[3], "version": VERSION}]})
    dump(RP / "manifest.json", {"format_version": 2,
        "header": {"name": "Client player controls RP", "uuid": ids[3], **header},
        "modules": [{"type": "resources", "uuid": ids[4], "version": VERSION}]})


limits = {"render_distance_type": "fixed"}
fog("air", air={"fog_start": 4, "fog_end": 12, "fog_color": "#FF0000", **limits})
fog("water", water={"fog_start": 200, "fog_end": 400, "fog_color": "#2060FF", **limits})
dump(BP / "animations" / "director.json", {"format_version": "1.8.0", "animations": {"animation.cpl.director": {
    "animation_length": 8, "timeline": {
        "3.0": ["/camera @a set minecraft:free pos ~ ~12 ~ facing ~ ~ ~0.1", "/scriptevent cpl:log timeline"],
        "6.0": ["/camera @a clear"]}}}})
dump(BP / "entities" / "director.json", {"format_version": "1.21.0", "minecraft:entity": {
    "description": {"identifier": "cpl:director", "is_summonable": True, "runtime_identifier": "minecraft:armor_stand",
                    "animations": {"direct": "animation.cpl.director"}, "scripts": {"animate": ["direct"]}},
    "components": {"minecraft:physics": {"has_gravity": False}}}})
dump(BP / "items" / "hold.json", {"format_version": "1.21.60", "minecraft:item": {
    "description": {"identifier": "cpl:hold"}, "components": {
        "minecraft:icon": "stick", "minecraft:use_animation": "bow",
        "minecraft:use_modifiers": {"use_duration": 3600, "movement_modifier": 1}}}})
manifests()
