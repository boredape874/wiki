"""Shared builder for the render mask test packs. Needs Python 3.10+ and Pillow."""
from pathlib import Path
import json
import struct
import uuid
import zipfile
from PIL import Image

COLORS = dict(red=(230, 30, 30), green=(30, 210, 40), blue=(40, 70, 240), yellow=(245, 220, 30),
              magenta=(230, 40, 220), cyan=(30, 220, 230), white=(255, 255, 255), gray=(120, 120, 120))
NS = uuid.UUID("0a8f4f0e-54d4-4f5e-9f0d-6b1c7b6f2a10")


def face(func="Always", passop="Keep", fail="Keep", zfail="Keep"):
    return dict(stencilFunc=func, stencilPassOp=passop, stencilFailOp=fail, stencilDepthFailOp=zfail)


class Kit:
    def __init__(self, name, colors=COLORS, title="RenderDragon depth, stencil and clipping probes"):
        self.name = name
        self.title = title
        self.files = {}
        self.materials = {"version": "1.0.0"}
        self.geometries = []
        self.controllers = {}
        self.functions = {}
        for color, rgb in colors.items():
            self.image("textures/entity/" + color, Image.new("RGBA", (16, 16), rgb + (255,)))

    def uid(self, part):
        return str(uuid.uuid5(NS, self.name + part))

    def image(self, path, im):
        import io
        buf = io.BytesIO()
        im.save(buf, "PNG")
        self.files["rp/" + path + ".png"] = buf.getvalue()

    def put(self, path, obj):
        self.files[path] = json.dumps(obj, indent=1).encode()

    def material(self, name, base, states=(), defines=(), remove=(), **fields):
        body = dict(fields)
        if states:
            body["+states"] = list(states)
        if defines:
            body["+defines"] = list(defines)
        if remove:
            body["-defines"] = list(remove)
        self.materials["rdm_" + name + ":" + base] = body
        return "rdm_" + name

    def geometry(self, name, bones, size=(16, 16), bounds=12):
        self.geometries.append(dict(description=dict(identifier="geometry.rdm." + name, texture_width=size[0],
            texture_height=size[1], visible_bounds_width=bounds, visible_bounds_height=bounds,
            visible_bounds_offset=[0, 0, 0]), bones=bones))

    def panel(self, name, x, y, w, h, z=0, faces=("north", "south"), depth=0.02):
        uv = {f: dict(uv=[0, 0], uv_size=[16, 16]) for f in faces}
        self.geometry(name, [dict(name="p", pivot=[0, 0, 0],
            cubes=[dict(origin=[x, y, z], size=[w, h, depth], uv=uv)])])

    def entity(self, name, layers, properties=None, events=None, extra=None, size=0.3, prefix="rdm"):
        ident = f"{prefix}:{name}"
        desc = dict(identifier=ident, is_spawnable=False, is_summonable=True)
        if properties:
            desc["properties"] = properties
        self.put(f"bp/entities/{name}.json", {"format_version": "1.21.60", "minecraft:entity": dict(description=desc,
            components={"minecraft:physics": dict(has_gravity=False, has_collision=False),
                "minecraft:pushable": dict(is_pushable=False, is_pushable_by_piston=False),
                "minecraft:type_family": dict(family=[prefix]),
                "minecraft:collision_box": dict(width=size, height=size)},
            component_groups={"rdm:gone": {"minecraft:instant_despawn": {}}},
            events={"rdm:gone": dict(add=dict(component_groups=["rdm:gone"])), **(events or {})})})
        client = dict(identifier=ident, geometry={}, materials={}, textures={}, render_controllers=[])
        for i, layer in enumerate(layers):
            geo, mat, tex = layer[:3]
            opts = layer[3] if len(layer) > 3 else {}
            k = str(i)
            client["geometry"]["g" + k] = "geometry.rdm." + geo
            mats = mat if isinstance(mat, list) else [("*", mat)]
            refs = []
            for j, (bone, m) in enumerate(mats):
                client["materials"][f"m{k}_{j}"] = m
                refs.append({bone: f"Material.m{k}_{j}"})
            texs = tex if isinstance(tex, list) else [tex]
            for j, t in enumerate(texs):
                client["textures"][f"t{k}_{j}"] = "textures/entity/" + t
            rc = f"controller.render.rdm.{name}_{k}"
            when = opts.get("when")
            body = dict(geometry="Geometry.g" + k, materials=refs,
                        textures=[f"Texture.t{k}_{j}" for j in range(len(texs))])
            body.update({a: b for a, b in opts.items() if a != "when"})
            self.controllers[rc] = body
            client["render_controllers"].append({rc: when} if when else rc)
        client.update(extra or {})
        self.put(f"rp/entity/{name}.json", {"format_version": "1.10.0",
            "minecraft:client_entity": dict(description=client)})

    def function(self, name, lines):
        self.files[f"bp/functions/rdm/{name}.mcfunction"] = ("\n".join(lines) + "\n").encode()

    def finish(self):
        v = [1, 0, 0]
        for kind, typ in (("rp", "resources"), ("bp", "data")):
            m = dict(format_version=2, header=dict(name=f"[mcbe-dev-wiki]{self.name}-{kind}_v1.0.0",
                description="v1.0.0 - " + self.title, uuid=self.uid(kind), version=v,
                min_engine_version=[1, 21, 60]), modules=[dict(type=typ, uuid=self.uid(kind + "m"), version=v)])
            if kind == "bp":
                m["dependencies"] = [dict(uuid=self.uid("rp"), version=v)]
            self.put(kind + "/manifest.json", m)
        self.put("rp/materials/entity.material", dict(materials=self.materials))
        if self.geometries:
            self.put("rp/models/entity/rdm.geo.json", {"format_version": "1.16.0", "minecraft:geometry": self.geometries})
        if self.controllers:
            self.put("rp/render_controllers/rdm.json", dict(format_version="1.8.0", render_controllers=self.controllers))

    def write(self, root):
        self.finish()
        for name, data in self.files.items():
            p = Path(root) / name
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(data)

    def world(self, level_dat, target, title):
        """Pack a .mcworld. level_dat is any flat creative world with commands enabled."""
        self.finish()
        level = Path(level_dat).read_bytes()
        key = b"\x08\x09\x00LevelName"
        at = level.index(key) + len(key)
        old = struct.unpack_from("<H", level, at)[0]
        text = title.encode()
        level = level[:at] + struct.pack("<H", len(text)) + text + level[at + 2 + old:]
        level = level[:4] + struct.pack("<I", len(level) - 8) + level[8:]
        with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr("level.dat", level)
            z.writestr("levelname.txt", title)
            for name, data in self.files.items():
                folder = "behavior_packs" if name.startswith("bp/") else "resource_packs"
                z.writestr(f"{folder}/{self.name}/{name[3:]}", data)
            for kind, f in (("bp", "world_behavior_packs.json"), ("rp", "world_resource_packs.json")):
                z.writestr(f, json.dumps([dict(pack_id=self.uid(kind), version=[1, 0, 0])]))
