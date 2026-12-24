"""Pack D: a baked entity next to its source, live and frozen at two poses.

python portal.py BAKED_RP OUT [LEVEL_DAT WORLD TITLE]
"""
import copy
import json
from pathlib import Path
import sys
from kit import Kit

FROZEN = dict(summon=("v.void_wake", .625), death=("v.void_fade", 1.525))


def build(rp):
    k = Kit("render-masks-d")
    rp = Path(rp)
    for f in rp.rglob("*"):
        if f.is_file() and f.parent.name != "entity" or f.suffix == ".png" or f.name.endswith(".geo.json"):
            if f.is_file() and f.name != "manifest.json" and "texts" not in f.parts and "materials" not in f.parts:
                k.files["rp/" + f.relative_to(rp).as_posix()] = f.read_bytes()
    client = json.loads(next((rp / "entity").glob("*.json")).read_text("utf-8"))
    desc = client["minecraft:client_entity"]["description"]
    k.materials.update({n: b for n, b in json.loads((rp / "materials/entity.material").read_text())["materials"].items() if n != "version"})
    base = next(iter(desc["render_controllers"][0]))
    props = {f"modelling:{p}": dict(type="bool", default=False, client_sync=True) for p in ("dying", "ranged", "attacking")}
    events = {"rdm:die": dict(set_property={"modelling:dying": True})}

    def add(name, **changes):
        k.entity(name, [], properties=props, events=events)
        c = copy.deepcopy(client)
        d = c["minecraft:client_entity"]["description"]
        d.update(identifier="rdm:" + name, **changes)
        d.pop("spawn_egg", None)
        k.put(f"rp/entity/{name}.json", c)

    add("clip")
    add("source", render_controllers=[base])
    for clip, (clock, t) in FROZEN.items():
        other = [c for c, _ in FROZEN.values() if c != clock][0]
        still = dict(pre_animation=[f"{clock} = {t}; {other} = {9.0 if other == 'v.void_wake' else 0.0};"], animate=[clip])
        add("still_" + clip, scripts=still, particle_effects=dict(purple_dust="minecraft:none"),
            render_controllers=[base + ".clip_mask", base + ".clip_body"])
        add("source_" + clip, scripts=still, particle_effects=dict(purple_dust="minecraft:none"), render_controllers=[base + ".source"])
    path = "rp/" + next((rp / "render_controllers").glob("*.json")).relative_to(rp).as_posix()
    rcs = json.loads(k.files[path])
    rcs["render_controllers"][base + ".source"] = {**rcs["render_controllers"][base + ".clip_body"], "materials": [{"*": "Material.default"}]}
    k.put(path, rcs)
    k.function("clear", ["event entity @e[family=rdm] rdm:gone"])
    return k


if __name__ == "__main__":
    kit = build(sys.argv[1])
    kit.write(sys.argv[2])
    if len(sys.argv) > 3:
        kit.world(*sys.argv[3:6])
