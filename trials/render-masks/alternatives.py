"""Pack F: one source pack and its converted versions side by side, live and frozen at two poses.

python alternatives.py OUT LABEL=NAME@RP@SUMMON_TIME@DEATH_TIME[,...] [LEVEL_DAT WORLD TITLE]

Labels that start with source keep the body unclipped.
"""
import copy
import json
from pathlib import Path
import sys
from kit import Kit

CLOCKS = dict(summon="v.void_wake", death="v.void_fade")


def build(packs):
    k = Kit("render-masks-f")
    props = {f"modelling:{p}": dict(type="bool", default=False, client_sync=True) for p in ("dying", "ranged", "attacking")}
    events = {"rdm:die": dict(set_property={"modelling:dying": True})}
    for method, (name, rp, *times) in packs.items():
        rp = Path(rp)
        plain = method.startswith("source")
        own = lambda text: text.replace(name, f"{name}_{method}")
        for f in rp.rglob("*"):
            path = f.relative_to(rp).as_posix()
            if not f.is_file() or path.split("/")[0] in ("entity", "materials", "texts", "manifest.json"):
                continue
            k.files["rp/" + own(path)] = own(f.read_text("utf-8")).encode() if f.suffix == ".json" else f.read_bytes()
        desc = json.loads(own(next((rp / "entity").glob("*.json")).read_text("utf-8")))["minecraft:client_entity"]["description"]
        desc.pop("spawn_egg", None)
        if plain:
            path = next(p for p in k.files if p.startswith("rp/animations/") and f"{name}_{method}" in p)
            clips = json.loads(k.files[path])
            for clip, clock in CLOCKS.items():
                next(a for n, a in clips["animations"].items() if n.endswith("." + clip))["anim_time_update"] = clock
            k.put(path, clips)
        if (rp / "materials").is_dir():
            found = json.loads(own((rp / "materials/entity.material").read_text("utf-8")))["materials"]
            k.materials.update({n: b for n, b in found.items() if n != "version"})

        def add(ident, **changes):
            k.entity(ident, [], properties=props, events=events)
            d = {**copy.deepcopy(desc), "identifier": "rdm:" + ident, **changes}
            k.put(f"rp/entity/{ident}.json", {"format_version": "1.10.0", "minecraft:client_entity": dict(description=d)})

        add(method)
        for (clip, clock), t in zip(CLOCKS.items(), times):
            other = next(c for c in CLOCKS.values() if c != clock)
            still = dict(pre_animation=[f"{clock} = {t}; {other} = {9.0 if other == 'v.void_wake' else 0.0};"], animate=[clip])
            layers = [r for r in desc["render_controllers"] if not next(iter(r)).endswith(".clip_fx")] if not plain else []
            changes = dict(scripts=still, render_controllers=layers)
            changes["scripts"]["initialize"] = desc["scripts"].get("initialize", [])
            if plain:
                path = next(p for p in k.files if p.startswith("rp/render_controllers/") and f"{name}_{method}" in p)
                rcs = json.loads(k.files[path])
                base = desc["render_controllers"][0]
                rcs["render_controllers"][base + ".still"] = {**rcs["render_controllers"][base],
                    "part_visibility": [{"*": True}, {"fx_*": False}, {"portal*": False}]}
                k.put(path, rcs)
                changes["render_controllers"] = [base + ".still"]
            add(f"{method}_{clip}", **changes)
    k.function("clear", ["event entity @e[family=rdm] rdm:gone"])
    return k


if __name__ == "__main__":
    kit = build({p.split("=", 1)[0]: p.split("=", 1)[1].split("@") for p in sys.argv[2].split(",")})
    kit.write(sys.argv[1])
    if len(sys.argv) > 3:
        kit.world(*sys.argv[3:6])
