"""Generate the entities, materials, animations, and particles of the client entity controls."""
from pathlib import Path
from struct import pack
import json
import zlib

ROOT = Path(__file__).resolve().parent
BP, RP = ROOT / "bp", ROOT / "rp"
CLEAR = (0, 0, 0, 0)
SOLIDS = {"red": (255, 0, 0, 255), "green": (0, 255, 0, 255), "blue": (0, 0, 255, 255), "yellow": (255, 255, 0, 255)}
BANDS = [(0, 0, 0, 255), (255, 255, 255, 255), (128, 128, 128, 255), (255, 0, 0, 128)]
BLENDS = {
    "alpha": ("SourceAlpha", "OneMinusSrcAlpha"),
    "add": ("One", "One"),
    "multiply": ("DestColor", "Zero"),
    "opaque": ("One", "Zero"),
    "exclude": ("OneMinusDestColor", "OneMinusSrcColor"),
    "multiply_twice": ("DestColor", "SourceColor"),
    "add_alpha": ("SourceAlpha", "One"),
    "premultiplied": ("One", "OneMinusSrcAlpha"),
    "zero_source_color": ("Zero", "SourceColor"),
    "dest_color_one": ("DestColor", "One"),
    "zero_one": ("Zero", "One"),
    "dest_alpha_zero": ("OneMinusDestAlpha", "Zero"),
    "unknown_one": ("NoSuchFactor", "One"),
    "unknown_zero": ("NoSuchFactor", "Zero"),
}
ALPHAS = {"alpha_one_one": ("One", "One"), "alpha_zero_zero": ("Zero", "Zero")}


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf8", newline="\n")


def png(name, color, size=16):
    def chunk(kind, data):
        return pack(">I", len(data)) + kind + data + pack(">I", zlib.crc32(kind + data))
    rows = b"".join(b"\x00" + b"".join(bytes(color(x, y)) for x in range(size)) for y in range(size))
    path = RP / "textures" / "cec" / f"{name}.png"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b""))


def cube(origin, size, faces=("north", "south", "east", "west", "up", "down"), uv=(0, 0, 16, 16)):
    return {"origin": origin, "size": size,
            "uv": {face: {"uv": list(uv[:2]), "uv_size": list(uv[2:])} for face in faces}}


def bone(name, *cubes, **extra):
    return {"name": name, "pivot": [0, 0, 0], **extra, "cubes": list(cubes)}


def entity(name, bones, texture="red", material="entity_alphatest", bounds=(4, 6), animations=None, scripts=None,
           properties=None, runtime=None, uv_anim=None, shell=None):
    description = {"identifier": f"cec:{name}", "is_spawnable": False, "is_summonable": True}
    if runtime:
        description["runtime_identifier"] = runtime
    if properties:
        description["properties"] = properties
    dump(BP / "entities" / f"{name}.json", {"format_version": "1.21.0", "minecraft:entity": {
        "description": description, "components": {
            "minecraft:physics": {"has_gravity": False, "has_collision": False},
            "minecraft:pushable": {"is_pushable": False, "is_pushable_by_piston": False},
            "minecraft:collision_box": {"width": 0.1, "height": 0.1},
            "minecraft:health": {"value": 20, "max": 20}}}})
    if bones is None:
        return
    dump(RP / "models" / "entity" / f"{name}.geo.json", {"format_version": "1.12.0", "minecraft:geometry": [{
        "description": {"identifier": f"geometry.cec.{name}", "texture_width": 16, "texture_height": 16,
                        "visible_bounds_width": bounds[0], "visible_bounds_height": bounds[1]}, "bones": bones}]})
    controller = {"geometry": "Geometry.default", "materials": [{"*": "Material.default"}],
                  "textures": ["Texture.default"], "ignore_lighting": True}
    if uv_anim:
        controller["uv_anim"] = uv_anim
    controllers = {f"controller.render.cec_{name}": controller}
    if shell:
        controller["part_visibility"] = [{"*": True}, {"shell": False}]
        controllers[f"controller.render.cec_{name}_shell"] = {**controller, "materials": [{"*": "Material.shell"}],
            "textures": ["Texture.shell"], "part_visibility": [{"*": False}, {"shell": True}]}
    dump(RP / "render_controllers" / f"{name}.json", {"format_version": "1.8.0", "render_controllers": controllers})
    names = {key: f"animation.cec.{name}.{key}" for key in animations or {}}
    if animations:
        dump(RP / "animations" / f"{name}.json", {"format_version": "1.8.0", "animations": {
            names[key]: value for key, value in animations.items()}})
    client = {"identifier": f"cec:{name}", "materials": {"default": material},
              "textures": {"default": f"textures/cec/{texture}"}, "geometry": {"default": f"geometry.cec.{name}"},
              "render_controllers": list(controllers), "particle_effects": {"dot": "cec:dot"}}
    if shell:
        client["materials"]["shell"], client["textures"]["shell"] = shell, "textures/cec/green"
    if names:
        client["animations"] = names
    if scripts:
        client["scripts"] = scripts
    dump(RP / "entity" / f"{name}.json", {"format_version": "1.10.0", "minecraft:client_entity": {"description": client}})


def always(**bones):
    return {"loop": True, "bones": bones}


def blends():
    particles, entities = {"version": "1.0.0"}, {"version": "1.0.0"}
    plane = [bone("plane", cube([-8, 0, 0], [16, 16, 0], ("north",)))]
    for name, (source, target) in BLENDS.items():
        factors = {"+states": ["Blending"], "blendSrc": source, "blendDst": target}
        entities[f"cec_{name}:entity_alphablend"] = factors
        particles[f"cec_{name}:particles_blend"] = factors
        entity(f"blend_{name}", plane, "bands", f"cec_{name}")
        particle(name, f"cec_{name}", "bands", size=0.5)
    for name, (source, target) in ALPHAS.items():
        entities[f"cec_{name}:entity_alphablend"] = {"+states": ["Blending"], "blendSrc": "SourceAlpha",
            "blendDst": "OneMinusSrcAlpha", "alphaSrc": source, "alphaDst": target}
        entity(f"blend_{name}", plane, "bands", f"cec_{name}")
    entities["cec_culled:entity_alphatest"] = {"-states": ["DisableCulling"]}
    entities["cec_uv:entity_alphatest"] = {"+defines": ["USE_UV_ANIM"]}
    stencil = lambda test, passed, ref: {"+states": ["EnableStencilTest", "StencilWrite"], "stencilRef": ref,
        **{face: {"stencilFunc": test, "stencilFailOp": "Keep", "stencilDepthFailOp": "Keep", "stencilPassOp": passed}
           for face in ("frontFace", "backFace")}}
    outlined = [bone("body", cube([-8, 0, -8], [16, 16, 16])), bone("shell", cube([-10, -2, -10], [20, 20, 20]))]
    for ref in (1, 2, 32):
        entities[f"cec_body_{ref}:entity_alphatest"] = stencil("Always", "Replace", ref)
        entities[f"cec_shell_{ref}:entity_alphatest"] = stencil("NotEqual", "Keep", ref)
        entity(f"outlined_{ref}", outlined, material=f"cec_body_{ref}", shell=f"cec_shell_{ref}")
    entity("outlined_none", outlined, shell="entity_alphatest")
    entities["cec_mask:entity"] = {"+states": ["DisableColorWrite"]}
    dump(RP / "materials" / "entity.material", {"materials": entities})
    dump(RP / "materials" / "particles.material", {"materials": particles})


def particle(name, material="particles_alpha", texture="green", size=0.2, color=None, life=60):
    components = {
        "minecraft:emitter_rate_instant": {"num_particles": 1}, "minecraft:emitter_lifetime_once": {"active_time": 1},
        "minecraft:emitter_shape_point": {}, "minecraft:particle_lifetime_expression": {"max_lifetime": life},
        "minecraft:particle_appearance_billboard": {"size": [size, size], "facing_camera_mode": "lookat_xyz",
            "uv": {"texture_width": 16, "texture_height": 16, "uv": [0, 0], "uv_size": [16, 16]}}}
    if color:
        components["minecraft:particle_appearance_tinting"] = {"color": color}
    dump(RP / "particles" / f"{name}.json", {"format_version": "1.10.0", "particle_effect": {
        "description": {"identifier": f"cec:{name}", "basic_render_parameters": {
            "material": material, "texture": f"textures/cec/{texture}"}}, "components": components}})


def shapes():
    triangle = [bone("plane", cube([-8, 0, -8], [16, 0, 16], ("up",)))]
    entity("triangle", triangle, "triangle")
    entity("triangle_culled", triangle, "triangle", "cec_culled")
    entity("arrows", [bone("box", cube([-8, 0, -8], [16, 16, 16]))], "arrow")
    halves = cube([-8, 0, 0], [16, 16, 0], ("north",), (0, 0, 8, 16))
    halves["uv"]["south"] = {"uv": [8, 0], "uv_size": [8, 16]}
    entity("halves", [bone("plane", halves)], "halves")
    entity("halves_culled", [bone("plane", halves)], "halves", "cec_culled")
    pair = [bone("parent"), bone("child", cube([-8, 0, -8], [16, 4, 16]), parent="parent")]
    turn = {"rotation": [0, 45, 0]}
    entity("turned", pair, animations={"pose": always(child=turn)}, scripts={"animate": ["pose"]})
    entity("sheared", pair, animations={"pose": always(parent={"scale": [2.5, 1, 1]}, child=turn)},
           scripts={"animate": ["pose"]})
    scroll = {"offset": [0, 0.5], "scale": [1, 0.25]}
    front = [bone("plane", cube([-8, 0, 0], [16, 16, 0], ("north",)))]
    for name, material, uv_anim in (("uv_plain", "cec_uv", None), ("uv_defined", "cec_uv", scroll),
                                    ("uv_undefined", "entity_alphatest", scroll)):
        entity(name, front, "bands", material, uv_anim=uv_anim)
    box = [bone("box", cube([-8, 0, -8], [16, 16, 16]))]
    entity("box", box)
    entity("mask", box, material="cec_mask")
    tall = [bone("bar", cube([-8, 0, -8], [16, 256, 16]))]
    entity("bounds_small", tall, "red", bounds=(1, 1))
    entity("bounds_large", tall, "green", bounds=(40, 40))


def motions():
    sides = [bone("left", cube([-14, 0, -4], [8, 8, 8])), bone("right", cube([6, 0, -4], [8, 8, 8]))]
    raised = {"position": [0, 16, 0]}
    lasting = lambda **bones: {"animation_length": 1000000, "loop": True, "bones": bones}
    entity("sides", sides, animations={
        "left": lasting(left=raised), "right": lasting(right=raised), "timeless": always(left=raised),
        "once": {"animation_length": 1, "bones": {"left": raised}},
        "hold": {"animation_length": 1, "loop": "hold_on_last_frame", "bones": {
            "left": {"position": {"0.0": [0, 0, 0], "1.0": [0, 16, 0]}}}}})
    entity("stand", sides, "yellow", runtime="minecraft:armor_stand")
    entity("crystal", None, runtime="minecraft:ender_crystal")
    entity("variables", [bone("left", cube([-14, 0, -2], [4, 16, 4]), pivot=[-12, 0, 0]),
                         bone("right", cube([10, 0, -2], [4, 16, 4]), pivot=[12, 0, 0])],
           animations={"pose": always(left={"rotation": [0, 0, "v.rx ?? 0"]},
                                      right={"rotation": [0, 0, "v.uhead.xrot"]}),
                       "none": {"animation_length": 0.1, "bones": {"left": {"rotation": [0, 0, 0]}}}},
           scripts={"animate": ["pose"]})
    bars = [bone(key, cube([x, 0, -2], [4, 4, 4])) for key, x in (("life", -10), ("delta", -2), ("anim", 6))]
    entity("clocks", bars, "blue", animations={"pose": always(
        life={"position": [0, "q.life_time * 4", 0]}, delta={"position": [0, "v.acc * 4", 0]},
        anim={"position": [0, "v.seen * 4", 0]})},
        scripts={"initialize": ["v.acc = 0;", "v.seen = 0;"], "animate": ["pose"],
                 "pre_animation": ["v.acc = v.acc + q.delta_time;", "v.seen = q.anim_time;"]})
    number = lambda top, sync=True: {"type": "int", "range": [0, top], "default": 0, "client_sync": sync}
    entity("dice", [bone("needle", cube([-2, 0, -2], [4, 24, 4]))], "green", properties={"cec:p": number(90)},
           animations={"roll": {"animation_length": 8, "loop": "hold_on_last_frame", "bones": {"needle": {
               "rotation": {"0.0": [0, 0, 0], "8.0": [0, 0, "q.property('cec:p')"]}}}}})
    emit = {"loop": True, "animation_length": 1, "particle_effects": {"0.0": {
        "effect": "dot", "locator": "up", "pre_effect_script": "v.got = q.property('cec:p') / 16;"}}}
    entity("synced", [{**bone("bar", cube([-4, 0, -4], [8, 8, 8])), "locators": {"up": [0, 40, 0]}}], "blue",
           properties={"cec:p": number(16), "cec:u": number(16, False)},
           animations={"emit": emit, "pose": always(bar={"position": [0, "q.property('cec:p')", 0]})},
           scripts={"animate": ["emit", "pose"]})
    entity("unsynced", [bone("bar", cube([-4, 0, -4], [8, 8, 8]))], "red",
           properties={"cec:p": number(16), "cec:u": number(16, False)},
           animations={"pose": always(bar={"position": [0, "q.property('cec:u')", 0]})}, scripts={"animate": ["pose"]})
    entity("bits", [bone(f"b{bit}", cube([17 - bit * 2, 0, 0], [1.6, 4, 1])) for bit in range(18)], "yellow",
           properties={"cec:w": number(262143)},
           animations={"pose": always(**{f"b{bit}": {"position": [
               0, f"math.mod(math.floor(q.property('cec:w') / {2 ** bit}), 2) * 8", 0]} for bit in range(18)})},
           scripts={"animate": ["pose"]})
    far = {"front": [0, 24, 192], "back": [0, 24, -192]}
    for name, flag in (("offscreen_on", True), ("offscreen_off", False)):
        effects = [{"effect": "dot", "locator": key, "pre_effect_script": f"v.got = {int(flag)};"} for key in far]
        entity(name, [{**bone("bar", cube([-4, 0, -4], [8, 8, 8])), "locators": far}], "blue", bounds=(1, 1),
               animations={"emit": {"loop": True, "animation_length": 1, "particle_effects": {"0.0": effects}}},
               scripts={"animate": ["emit"], "should_update_bones_and_effects_offscreen": flag})


def textures():
    for name, color in SOLIDS.items():
        png(name, lambda x, y, color=color: color)
    png("white", lambda x, y: (255, 255, 255, 255))
    png("bands", lambda x, y: BANDS[y // 4])
    png("halves", lambda x, y: SOLIDS["red"] if x < 8 else SOLIDS["blue"])
    png("triangle", lambda x, y: SOLIDS["red"] if abs(x - 7.5) <= y / 2 + 0.5 else CLEAR)
    png("arrow", lambda x, y: SOLIDS["red"] if (y < 8 and abs(x - 7.5) <= y + 0.5) or (y >= 8 and 5 < x < 10)
        else SOLIDS["blue"] if x < 3 else (255, 255, 255, 255))


def manifests():
    version = [1, 0, 0]
    header = {"description": "Entity materials, shapes, animations, and properties", "version": version,
              "min_engine_version": [1, 26, 70]}
    ids = ["5c1c4b52-7c0e-4f0f-9a55-1f3f6f3b1d0%d" % index for index in range(1, 6)]
    dump(BP / "manifest.json", {"format_version": 2,
        "header": {"name": "Client entity controls BP", "uuid": ids[0], **header},
        "modules": [{"type": "data", "uuid": ids[1], "version": version},
                    {"type": "script", "language": "javascript", "uuid": ids[2], "entry": "scripts/main.js",
                     "version": version}],
        "dependencies": [{"module_name": "@minecraft/server", "version": "2.12.0"},
                         {"uuid": ids[3], "version": version}]})
    dump(RP / "manifest.json", {"format_version": 2, "capabilities": ["pbr"],
        "header": {"name": "Client entity controls RP", "uuid": ids[3], **header},
        "modules": [{"type": "resources", "uuid": ids[4], "version": version}]})


textures()
blends()
shapes()
motions()
particle("dot", "particles_alpha", "white", 0.25, ["1 - v.got", "v.got", 0, 1], 1)
manifests()
