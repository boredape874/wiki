"""Generate the tones, sound definitions, and swing sound item of the client sound controls."""
from math import pi, sin
from pathlib import Path
from struct import pack
import json
import wave

ROOT = Path(__file__).resolve().parent
BP, RP = ROOT / "bp", ROOT / "rp"
VERSION = [1, 0, 0]
RATE = 22050
TONES = {"first": (220, 0.4, 20), "second": (660, 0.4, 20), "short": (440, 0.4, 3), "steady": (330, 0.8, 60),
         "miss": (300, 0.2, 1), "hit": (500, 0.45, 1), "critical": (800, 0.9, 1)}


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf8", newline="\n")


def tones():
    (RP / "sounds" / "csc").mkdir(parents=True, exist_ok=True)
    for name, (pitch, volume, seconds) in TONES.items():
        with wave.open(str(RP / "sounds" / "csc" / f"{name}.wav"), "wb") as output:
            output.setnchannels(1)
            output.setsampwidth(2)
            output.setframerate(RATE)
            output.writeframes(b"".join(pack("<h", round(32767 * volume * sin(2 * pi * pitch * n / RATE)))
                                        for n in range(RATE * seconds)))


def definitions():
    def sound(name, category, options=None, **extra):
        return {"category": category, **extra, "sounds": [{"name": f"sounds/csc/{name}", **(options or {})}]}
    dump(RP / "sounds" / "sound_definitions.json", {"format_version": "1.20.20", "sound_definitions": {
        **{f"csc.{name}": sound(name, "music", {"stream": True}) for name in ("first", "second", "short")},
        **{f"csc.{name}": sound(name, "player", {"is3D": False}) for name in ("miss", "hit", "critical")},
        "record.cat": sound("steady", "record", {"stream": True}, max_distance=128.0),
        "record.13": sound("steady", "record", {"stream": True}),
        "record.blocks": sound("steady", "record", {"stream": True, "is3D": False})}})


def items():
    sounds = {"attack_miss": "csc.miss", "attack_hit": "csc.hit", "attack_critical_hit": "csc.critical"}
    for name, version in (("swing", "1.26.70"), ("swing_old", "1.21.130")):
        dump(BP / "items" / f"{name}.json", {"format_version": version, "minecraft:item": {
            "description": {"identifier": f"csc:{name}"},
            "components": {"minecraft:icon": "stick", "minecraft:swing_sounds": sounds}}})


def packs():
    ids = ["e2c70b5d-8f13-4b96-a4d7-19c3f05e6b7%d" % index for index in range(1, 6)]
    header = {"description": "Music fades, swing sounds, and jukebox distance", "version": VERSION, "min_engine_version": [1, 26, 70]}
    dump(BP / "manifest.json", {"format_version": 2, "header": {"name": "Client sound controls BP", "uuid": ids[0], **header},
        "modules": [{"type": "data", "uuid": ids[1], "version": VERSION},
                    {"type": "script", "language": "javascript", "uuid": ids[2], "entry": "scripts/main.js", "version": VERSION}],
        "dependencies": [{"module_name": "@minecraft/server", "version": "2.12.0"}, {"uuid": ids[3], "version": VERSION}]})
    dump(RP / "manifest.json", {"format_version": 2, "header": {"name": "Client sound controls RP", "uuid": ids[3], **header},
        "modules": [{"type": "resources", "uuid": ids[4], "version": VERSION}]})


tones()
definitions()
items()
packs()
