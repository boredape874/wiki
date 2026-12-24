"""Bake a two-pass clip plane for a Bedrock entity.

The mask pass draws the posed body with DisableColorWrite and per-frame alpha masks, so only fragments above the
plane reach the depth buffer. The body pass keeps its geometry, UVs and textures and draws with depthFunc Equal.

python bake.py RP_IN RP_OUT NAME CLIP=CLOCK[,CLIP=CLOCK...] [--plane 0] [--rate 20] [--skip fx_,portal]

RP_IN holds one geometry, one animation file, one client entity and one render controller.
The first CLIP is the spawn clip: its CLOCK counts from 0 at spawn and stays past the clip length afterwards.
Every later CLIP has a CLOCK that is 0 until the clip starts and counts its seconds from there.
A pre_animation cap written as math.min(N, CLOCK + ...) is raised to the clip length when it is shorter.
"""
import argparse
import copy
import json
from pathlib import Path
import re
import shutil
import numpy as np
from PIL import Image
import model as M


def only(folder):
    files = list(Path(folder).glob("*.json"))
    assert len(files) == 1, f"{folder}: {len(files)} files"
    return files[0], json.loads(files[0].read_text("utf-8"))


def uncap(scripts, clock, length):
    cap = re.compile(rf"math\.min\(([\d.]+), {re.escape(clock)} \+")
    raised = lambda m: f"math.min({max(float(m[1]), length)}, {clock} +"
    scripts["pre_animation"] = [cap.sub(raised, line) for line in scripts.get("pre_animation", [])]


def bake(src, out, name, clips, plane, rate, skip):
    src, out = Path(src), Path(out)
    shutil.copytree(src, out, dirs_exist_ok=True)
    keep = lambda bone: not bone.startswith(skip)
    geo_path, geo_file = only(src / "models/entity")
    _, anim_file = only(src / "animations")
    ent_path, ent_file = only(src / "entity")
    rc_path, rc_file = only(src / "render_controllers")
    desc = ent_file["minecraft:client_entity"]["description"]
    texture = src / (desc["textures"]["default"] + ".png")
    geo, bones, faces = M.load(geo_path, keep)
    art = M.atlas(faces, texture)
    size = art.shape

    mask_geo = copy.deepcopy(geo)
    ident = f"{geo['description']['identifier']}_mask"
    mask_geo["description"].update(identifier=ident, texture_width=size[1], texture_height=size[0])
    mask_geo["bones"] = M.geometry_bones(bones, faces, keep)
    geo_file["minecraft:geometry"].append(mask_geo)
    (out / geo_path.relative_to(src)).write_text(json.dumps(geo_file, indent=1), "utf-8")
    desc["geometry"]["clip_mask"] = ident

    arrays, picks = {}, []
    folder = f"textures/entity/{name}_mask"
    (out / folder).mkdir(parents=True, exist_ok=True)
    for clip, clock in clips.items():
        anim = next(a for n, a in anim_file["animations"].items() if n.endswith("." + clip))
        anim["anim_time_update"] = clock
        uncap(desc["scripts"], clock, anim["animation_length"])
        count = round(anim["animation_length"] * rate)
        for i in range(count):
            h = M.heights(faces, M.posed(faces, M.pose(bones, anim, (i + .5) / rate)), size)
            mask = np.zeros(size, np.uint8)
            mask[(np.nan_to_num(h, nan=-1e9) >= plane) & (art[..., 3] > 0)] = 255
            Image.fromarray(mask, "RGBA").save(out / folder / f"{clip}_{i}.png", optimize=True)
            desc["textures"][f"{clip}_mask_{i}"] = f"{folder}/{clip}_{i}"
        arrays[f"Array.{clip}_mask"] = [f"Texture.{clip}_mask_{i}" for i in range(count)]
        picks.append((clock, anim["animation_length"], f"Array.{clip}_mask[math.clamp(math.floor({clock} * {rate}), 0, {count - 1})]"))
    (out / "animations" / only(src / "animations")[0].name).write_text(json.dumps(anim_file, indent=1), "utf-8")

    materials = {"version": "1.0.0", f"{name}_clip_mask:entity_emissive_alpha": {"+states": ["DisableColorWrite"]},
                 f"{name}_clip_body:entity_emissive_alpha": {"depthFunc": "Equal"}}
    (out / "materials").mkdir(exist_ok=True)
    (out / "materials/entity.material").write_text(json.dumps(dict(materials=materials), indent=1), "utf-8")
    desc["materials"].update(clip_mask=f"{name}_clip_mask", clip_body=f"{name}_clip_body")

    base, body = next(iter(rc_file["render_controllers"].items()))
    fx = [{"*": False}] + [{p + "*": True} for p in skip]
    solid = [{"*": True}] + [{p + "*": False} for p in skip]
    pick = picks[0][2]
    for clock, _, expr in picks[1:]:
        pick = f"{clock} > 0.0 ? {expr} : ({pick})"
    rc_file["render_controllers"].update({
        base + ".clip_mask": dict(geometry="Geometry.clip_mask", materials=[{"*": "Material.clip_mask"}],
                                  arrays=dict(textures=arrays), textures=[pick]),
        base + ".clip_body": {**body, "materials": [{"*": "Material.clip_body"}], "part_visibility": solid},
        base + ".clip_fx": {**body, "part_visibility": fx}})
    (out / rc_path.relative_to(src)).write_text(json.dumps(rc_file, indent=1), "utf-8")
    active = " || ".join([f"{picks[0][0]} < {picks[0][1]}"] + [f"{clock} > 0.0" for clock, _, _ in picks[1:]])
    desc["render_controllers"] = [{base: f"!({active})"}] + [{f"{base}.clip_{p}": active} for p in ("mask", "body", "fx")]
    (out / ent_path.relative_to(src)).write_text(json.dumps(ent_file, indent=1), "utf-8")


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    for n in ("src", "out", "name", "clips"):
        a.add_argument(n)
    a.add_argument("--plane", type=float, default=0)
    a.add_argument("--rate", type=int, default=20)
    a.add_argument("--skip", default="fx_,portal")
    o = a.parse_args()
    bake(o.src, o.out, o.name, dict(c.split("=") for c in o.clips.split(",")), o.plane, o.rate, tuple(o.skip.split(",")))
