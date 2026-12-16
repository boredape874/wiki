"""Generate the player entity variants.

Usage: generate.py <official player.entity.json> full|no-spear|as-is
The official file comes from the bedrock-samples resource pack and stays out of the repository.
"""
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parent
RP = ROOT / "rp"
VERSION = [1, 0, 0]


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf8", newline="\n")


def without_spear(lines):
    kept, inside = [], False
    for line in lines:
        inside = inside or line.startswith("(v.melee_spear_equipped)")
        if not inside and "melee_spear" not in line:
            kept.append(line)
        inside = inside and line != "};"
    return kept


def player(source, variant):
    entity = json.loads(Path(source).read_text(encoding="utf8"))
    description = entity["minecraft:client_entity"]["description"]
    scripts = description["scripts"]
    if variant == "no-spear":
        for key in ("initialize", "pre_animation"):
            scripts[key] = without_spear(scripts[key])
        scripts["variables"] = {key: value for key, value in scripts["variables"].items() if "melee_spear" not in key}
    if variant == "full":
        index = next(index for index, line in enumerate(scripts["pre_animation"]) if line.startswith("v.tcos0"))
        scripts["pre_animation"].insert(index + 1,
            "v.tcos0 = query.is_gliding && query.is_item_name_any('slot.weapon.mainhand', 'minecraft:stick') ? 0.0 : v.tcos0;")
        description["animations"]["cpe_combo"] = "controller.animation.cpe.combo"
        scripts["animate"].append({"cpe_combo": "query.is_item_name_any('slot.weapon.mainhand', 'minecraft:blaze_rod')"})
    for number in (1, 2, 3):
        description["animations"][f"cpe_stage_{number}"] = f"animation.cpe.stage_{number}"
    description["animations"]["cpe_window"] = "animation.cpe.window"
    dump(RP / "entity" / "player.entity.json", entity)


def combo():
    scales = {1: 1.5, 2: 2, 3: 2.5}
    dump(RP / "animations" / "combo.animation.json", {"format_version": "1.8.0", "animations": {
        **{f"animation.cpe.stage_{number}": {"loop": "hold_on_last_frame", "animation_length": 0.6,
            "bones": {"head": {"scale": {"0.0": [1, 1, 1], "0.6": [scale] * 3}}}} for number, scale in scales.items()},
        "animation.cpe.window": {"animation_length": 1.6, "bones": {"head": {"rotation": {"0.0": [0, 0, 0], "1.6": [0, 0, 0]}}}}}})
    states = {"default": {"transitions": [{"stage_1": "v.attack_time > 0.0"}]}}
    for number, following in ((1, 2), (2, 3), (3, 1)):
        states[f"stage_{number}"] = {"animations": [f"cpe_stage_{number}", "cpe_window"], "transitions": [
            {f"stage_{following}": "query.any_animation_finished && v.attack_time > 0.0"},
            {"default": "query.all_animations_finished"}]}
    dump(RP / "animation_controllers" / "combo.animation_controllers.json", {"format_version": "1.10.0", "animation_controllers": {
        "controller.animation.cpe.combo": {"initial_state": "default", "states": states}}})


def pack():
    ids = [f"7d41e0a6-3b92-4c58-8f1d-60a9b2c4e7f{index}" for index in (1, 2)]
    dump(RP / "manifest.json", {"format_version": 2, "header": {"name": "Client player entity controls",
        "description": "Attack combo, gliding limbs, and spear variables", "uuid": ids[0], "version": VERSION,
        "min_engine_version": [1, 26, 70]}, "modules": [{"type": "resources", "uuid": ids[1], "version": VERSION}]})


player(*sys.argv[1:])
combo()
pack()
