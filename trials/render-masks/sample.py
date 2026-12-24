"""Write the add-on entity-clip-plane: a small creature that rises through a ring, plain and baked.

python sample.py ADDON_DIR [LEVEL_DAT WORLD TITLE]
"""
import json
import math
from pathlib import Path
import shutil
import sys
import tempfile
import numpy as np
from PIL import Image
from bake import bake
from kit import Kit


def texture():
    im = np.zeros((64, 64, 4), np.uint8)
    rng = np.random.default_rng(7)
    tone = rng.integers(-14, 14, (32, 64, 1))
    im[:32, :, :3] = np.clip(np.array([70, 150, 140]) + tone, 0, 255)
    im[:32, :, 3] = 255
    im[2:6, 40:44, :3] = (250, 230, 120)
    im[2:6, 40:44, 3] = 90
    y, x = np.mgrid[0:32, 0:32] - 15.5
    r = np.hypot(x, y)
    ring = (r > 10) & (r < 15.5)
    im[32:, :32][ring] = (190, 90, 240, 60)
    im[32:, :32][r <= 10] = (40, 15, 60, 255)
    return Image.fromarray(im, "RGBA")


def source(root):
    root = Path(root)
    cube = lambda origin, size, uv: dict(origin=origin, size=size, uv=uv)
    limb = lambda name, x, z: dict(name=name, parent="body", pivot=[x, 6, z], cubes=[cube([x - 2, 0, z - 2], [4, 6, 4], [0, 20])])
    bones = [dict(name="body", pivot=[0, 0, 0], cubes=[cube([-5, 6, -7], [10, 7, 12], [0, 0])]),
             dict(name="head", parent="body", pivot=[0, 11, -7], cubes=[cube([-4, 8, -13], [8, 8, 6], [32, 0])]),
             limb("leg_0", 3, -5), limb("leg_1", -3, -5), limb("leg_2", 3, 3), limb("leg_3", -3, 3),
             dict(name="fx_ring", pivot=[0, 0, 0], cubes=[dict(origin=[-16, 0, -16], size=[32, 0, 32],
                  uv=dict(up=dict(uv=[0, 32], uv_size=[32, 32]), down=dict(uv=[0, 32], uv_size=[32, 32])))])]
    steps = [round(i * .1, 2) for i in range(21)]
    swing = lambda t, s: [round(s * 25 * math.sin(t * math.pi * 2), 2), 0, 0]
    rise = lambda t: round(-18 * (1 - t / 2) ** 2, 3)

    def clip(height):
        tracks = dict(body=dict(position={f"{t:.2f}": [0, height(t), 0] for t in steps},
                                rotation={f"{t:.2f}": [0, 0, round(8 * math.sin(t * math.pi), 2)] for t in steps}))
        for i in range(4):
            tracks[f"leg_{i}"] = dict(rotation={f"{t:.2f}": swing(t, 1 if i in (0, 3) else -1) for t in steps})
        return dict(loop="hold_on_last_frame", animation_length=2.0, bones=tracks)

    put = lambda path, obj: ((root / path).parent.mkdir(parents=True, exist_ok=True), (root / path).write_text(json.dumps(obj, indent=1)))
    put("models/entity/creature.geo.json", {"format_version": "1.12.0", "minecraft:geometry": [dict(description=dict(
        identifier="geometry.clip.creature", texture_width=64, texture_height=64, visible_bounds_width=5, visible_bounds_height=5,
        visible_bounds_offset=[0, 0, 0]), bones=bones)]})
    put("animations/creature.animation.json", dict(format_version="1.8.0", animations={
        "animation.clip.creature.rise": clip(rise), "animation.clip.creature.sink": clip(lambda t: rise(2 - t))}))
    put("render_controllers/creature.json", dict(format_version="1.8.0", render_controllers={"controller.render.clip.creature":
        dict(geometry="Geometry.default", materials=[{"*": "Material.default"}], textures=["Texture.default"])}))
    put("entity/creature.json", {"format_version": "1.10.0", "minecraft:client_entity": dict(description=dict(
        identifier="clip:creature", materials=dict(default="entity_emissive_alpha"), geometry=dict(default="geometry.clip.creature"),
        textures=dict(default="textures/entity/creature"), animations=dict(rise="animation.clip.creature.rise", sink="animation.clip.creature.sink"),
        scripts=dict(initialize=["v.rise = 0.0;", "v.sink = 0.0;"],
                     pre_animation=["v.rise = math.min(9.0, v.rise + q.delta_time);",
                                    "v.sink = q.property('clip:sinking') ? v.sink + q.delta_time : 0.0;"],
                     animate=[dict(rise="!q.property('clip:sinking')"), dict(sink="q.property('clip:sinking')")]),
        render_controllers=["controller.render.clip.creature"]))})
    (root / "textures/entity").mkdir(parents=True, exist_ok=True)
    texture().save(root / "textures/entity/creature.png")


def build():
    k = Kit("entity-clip-plane", colors={}, title="A clip plane for one entity: depth mask pass plus depthFunc Equal")
    with tempfile.TemporaryDirectory() as tmp:
        src, out = Path(tmp, "src"), Path(tmp, "out")
        source(src)
        bake(src, out, "creature", dict(rise="v.rise", sink="v.sink"), 0, 20, ("fx_",))
        props = {"clip:sinking": dict(type="bool", default=False, client_sync=True)}
        for name in ("creature", "plain"):
            k.entity(name, [], prefix="clip", properties=props, events={"clip:sink": dict(set_property={"clip:sinking": True})})
        client = json.loads((out / "entity/creature.json").read_text())
        for f in out.rglob("*"):
            if f.is_file():
                k.files["rp/" + f.relative_to(out).as_posix()] = f.read_bytes()
        k.materials.update({n: b for n, b in json.loads((out / "materials/entity.material").read_text())["materials"].items() if n != "version"})
    client["minecraft:client_entity"]["description"].update(identifier="clip:plain", render_controllers=["controller.render.clip.creature"])
    k.put("rp/entity/plain.json", client)
    return k


if __name__ == "__main__":
    kit = build()
    for part in ("bp", "rp"):
        shutil.rmtree(Path(sys.argv[1], part), ignore_errors=True)
    kit.write(sys.argv[1])
    if len(sys.argv) > 2:
        kit.world(*sys.argv[2:5])
