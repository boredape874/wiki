"""Pack B: ways to hide the part of one entity below a plane, plus cross-entity order and stencil probes.

python clip.py OUT GEOMETRY ANIMATIONS TEXTURE [LEVEL_DAT WORLD TITLE]
"""
import json
import sys
import numpy as np
from PIL import Image
import model as M
from kit import Kit, face

SKIP = ("fx_", "portal", "bolt", "lid_")
POSES = dict(summon=.6, death=1.5)
RATE = 20


def keep(name):
    return not name.startswith(SKIP)


def png(a):
    return Image.fromarray(a, "RGBA")


def cut(texture, height, plane=0):
    out = texture.copy()
    out[np.nan_to_num(height, nan=1e9) < plane] = 0
    return out


def build(geometry, animations, texture):
    k = Kit("render-masks-b")
    geo, bones, faces = M.load(geometry, keep)
    clips = json.load(open(animations, encoding="utf-8"))["animations"]
    clips = {p: clips[next(n for n in clips if n.endswith("." + p))] for p in POSES}
    base = M.atlas(faces, texture)
    size = (base.shape[1], base.shape[0])
    k.image("textures/entity/toad", png(base))
    k.geometry("toad", M.geometry_bones(bones, faces, keep), size)
    root = next(n for n, b in bones.items() if keep(n) and not b.get("parent"))

    rest = M.heights(faces, M.posed(faces, M.pose(bones)), base.shape)
    low, high = np.nanmin(rest), np.nanmax(rest)
    ramp = np.zeros_like(base)
    ramp[..., :3] = 255
    ramp[..., 3] = np.nan_to_num(np.rint(255 * (.5 + .5 * (rest - low) / (high - low))))
    ramp[base.max(-1) == 0] = 0
    k.image("textures/entity/ramp", png(ramp))

    def threshold(h):
        return f"0.5 / math.clamp(0.5 + 0.5 * (({h}) - ({low:.4f})) / {high - low:.4f}, 0.5, 1.0)"

    anims = {}
    for p, t in POSES.items():
        anims["animation.rdm." + p] = dict(loop="hold_on_last_frame", animation_length=clips[p]["animation_length"],
            anim_time_update=str(t), bones={n: c for n, c in clips[p]["bones"].items() if n in bones and keep(n)})
    anims["animation.rdm.live"] = {**anims["animation.rdm.summon"], "anim_time_update": "q.life_time"}
    anims["animation.rdm.rise"] = dict(loop=True, bones={root: dict(position=[0, "v.rise", 0])})
    k.put("rp/animations/rdm.json", dict(format_version="1.8.0", animations=anims))

    for p, t in POSES.items():
        h = M.heights(faces, M.posed(faces, M.pose(bones, clips[p], t)), base.shape)
        k.image("textures/entity/cut_" + p, png(cut(base, h)))
    frames = round(clips["summon"]["animation_length"] * RATE)
    for i in range(frames):
        h = M.heights(faces, M.posed(faces, M.pose(bones, clips["summon"], (i + .5) / RATE)), base.shape)
        k.image(f"textures/entity/cut{i}", png(cut(base, h)))

    box = dict(origin=[-21, -40, -21], size=[42, 40, 42], uv=[0, 0])
    k.geometry("box", [dict(name="v", pivot=[0, 0, 0], cubes=[box])])
    k.geometry("plane", [dict(name="v", pivot=[0, 0, 0], cubes=[dict(origin=[-21, 0, -21], size=[42, 0, 42],
        uv=dict(up=dict(uv=[0, 0], uv_size=[16, 16]), down=dict(uv=[0, 0], uv_size=[16, 16])))])])
    R, ALWAYS = face("Always", "Replace"), face("Always")
    quiet = ["DisableColorWrite", "DisableDepthWrite", "EnableStencilTest"]
    st = dict(stencilRef=128, stencilReadMask=128, stencilWriteMask=128)
    body = "entity_emissive_alpha"
    k.material("occ", "entity_alphatest", ["DisableColorWrite"])
    k.material("write", "entity_alphatest", quiet, frontFace=R, backFace=R, **st)
    k.material("clear", "entity_alphatest", quiet, frontFace=R, backFace=R, depthFunc="Always", **{**st, "stencilRef": 0})
    k.material("ne", body, ["EnableStencilTest"], frontFace=face("NotEqual"), backFace=face("NotEqual"),
               **{**st, "stencilWriteMask": 0})
    k.material("depthonly", body, ["DisableColorWrite"])
    near = {"depthFunc": "Greater", "frontFace": R, "backFace": R}
    k.materials["rdm_volback:entity_alphatest_one_sided"] = {"+states": quiet + ["InvertCulling"], **near, **st}
    k.materials["rdm_volfront:entity_alphatest_one_sided"] = {"+states": quiet, **near, **st, "stencilRef": 0}
    k.material("ne_equal", body, ["EnableStencilTest"], depthFunc="Equal", frontFace=face("NotEqual"),
               backFace=face("NotEqual"), **{**st, "stencilWriteMask": 0})
    k.material("ramp", "entity_dissolve_layer0", ["DisableCulling"])
    k.material("equal", body, depthFunc="Equal")

    def tint(expr):
        c = dict(r="0.0", g="0.0", b="0.0", a=expr)
        return dict(overlay_color=c, is_hurt_color=c, on_fire_color=c)

    def toad(name, layers, animate, scripts=None, **kw):
        k.entity(name, layers, extra=dict(animations={"a": "animation.rdm." + animate},
                 scripts=dict(animate=["a"], **(scripts or {}))), **kw)

    for p, t in POSES.items():
        lift = -float(M.sample(clips[p]["bones"][root]["position"], t)[1])
        shapes = dict(
            raw=[("toad", body, "toad")],
            depthbox=[("box", "rdm_occ", "white"), ("toad", body, "toad")],
            plane=[("plane", "rdm_occ", "white"), ("toad", body, "toad")],
            stencil=[("box", "rdm_write", "white"), ("toad", "rdm_ne", "toad")],
            isolated=[("box", "rdm_write", "white"), ("toad", "rdm_ne", "toad"), ("box", "rdm_clear", "white")],
            volume=[("toad", "rdm_depthonly", "toad"), ("box", "rdm_volback", "white"), ("box", "rdm_volfront", "white"),
                    ("toad", "rdm_ne_equal", "toad"), ("box", "rdm_clear", "white")],
            frames=[("toad", body, "cut_" + p)],
            dissolve=[("toad", "rdm_ramp", "ramp", tint(threshold(f"{lift:.4f}"))), ("toad", "rdm_equal", "toad")])
        for m, layers in shapes.items():
            toad(f"{m}_{p}", layers, p)
    index = f"math.clamp(math.floor(q.life_time * {RATE}), 0, {frames - 1})"
    arr = dict(arrays=dict(textures={"Array.cut": [f"Texture.t0_{i}" for i in range(frames)]}), textures=[f"Array.cut[{index}]"])
    toad("live_frames", [("toad", body, [f"cut{i}" for i in range(frames)], arr)], "live")
    toad("live_raw", [("toad", body, "toad")], "live")
    pre = dict(pre_animation=["v.rise = -17.3 * (0.5 + 0.5 * math.cos(q.life_time * 90.0));"])
    toad("rise_dissolve", [("toad", "rdm_ramp", "ramp", tint(threshold("-v.rise"))), ("toad", "rdm_equal", "toad")], "rise", pre)
    toad("rise_raw", [("toad", body, "toad")], "rise", pre)

    cube = lambda r: [dict(name="w", pivot=[0, 0, 0], cubes=[dict(origin=[-r, -r, -r], size=[2 * r] * 3, uv=dict(
        (f, dict(uv=[0, 0], uv_size=[16, 16])) for f in M.FACES))])]
    k.geometry("witness", cube(12))
    k.geometry("small", cube(6))
    k.entity("witness", [("witness", "entity_alphatest", "yellow")])
    k.entity("witness_op", [("witness", "entity", "yellow")])
    k.entity("witness_bl", [("witness", "entity_alphablend", "yellow")])
    k.entity("witness_glow", [("witness", body, "yellow")])

    over = {}
    for b, m in dict(op="entity", at="entity_alphatest", bl="entity_alphablend").items():
        for n in "12":
            over[b + n] = k.material(f"over_{b}{n}", m, ["DisableDepthWrite"], depthFunc="Always")
    k.panel("full", -8, -8, 16, 16)
    k.panel("left", -8, -8, 8, 16, z=-.01)
    k.panel("right", 0, -8, 8, 16, z=-.01)
    for b in ("op", "at", "bl"):
        k.entity(f"pair_a_{b}", [("full", over[b + "1"], "red"), ("left", over[b + "1"], "blue")])
        k.entity(f"pair_b_{b}", [("full", over[b + "1"], "yellow"), ("right", over[b + "1"], "cyan")])
        k.entity(f"pair_c_{b}", [("full", over[b + "2"], "yellow"), ("right", over[b + "2"], "cyan")])
    k.entity("pair_a_mix", [("full", over["op1"], "red"), ("left", over["at1"], "blue")])
    k.entity("pair_b_mix", [("full", over["op1"], "yellow"), ("right", over["at1"], "cyan")])

    K = ALWAYS
    k.material("fb_front", "entity_alphatest_one_sided", quiet, frontFace=R, backFace=K, **st)
    k.material("fb_back", "entity_alphatest_one_sided", quiet, frontFace=K, backFace=R, **st)
    k.material("fi_front", "entity_alphatest_one_sided", quiet + ["InvertCulling"], frontFace=R, backFace=K, **st)
    k.material("fi_back", "entity_alphatest_one_sided", quiet + ["InvertCulling"], frontFace=K, backFace=R, **st)
    eq = k.material("eq", body, ["EnableStencilTest"], depthFunc="Always", frontFace=face("Equal"), backFace=face("Equal"),
                    **{**st, "stencilWriteMask": 0})
    for n in ("fb_front", "fb_back", "fi_front", "fi_back"):
        k.entity(n, [("small", "rdm_" + n, "white"), ("full", eq, "green"), ("full", "rdm_clear", "white")])
    for tag, kw in dict(zfail=face("Always", "Keep", zfail="Replace"), zpass=R).items():
        m = k.material(tag, "entity_alphatest", quiet, frontFace=kw, backFace=kw, **st)
        for side, z in (("behind", 6), ("front", -6)):
            k.panel("lh_" + side, -8, -8, 8, 16, z=z)
            k.entity(f"{tag}_{side}", [("full", "entity_alphatest", "gray"), ("lh_" + side, m, "white"), ("full", eq, "green"),
                                      ("full", "rdm_clear", "white")])
    for v in (1, 2, 4, 8, 16, 32, 64, 128):
        q = dict(stencilRef=v, stencilReadMask=v)
        k.material(f"view{v}", body, ["EnableStencilTest", "DisableDepthWrite"], depthFunc="Always", frontFace=face("Equal"),
                   backFace=face("Equal"), stencilWriteMask=0, **q)
        k.panel("screen", -160, -160, 320, 320)
        k.entity(f"view{v}", [("screen", f"rdm_view{v}", "magenta")])
        k.material(f"set{v}", "entity_alphatest", quiet, frontFace=R, backFace=R, stencilWriteMask=v, **q)
        k.material(f"unset{v}", "entity_alphatest", quiet, frontFace=R, backFace=R, stencilWriteMask=v, stencilRef=0, stencilReadMask=v)
        k.panel("patch", -14, -14, 28, 28)
        k.entity(f"set{v}", [("patch", f"rdm_set{v}", "white")])
        k.entity(f"unset{v}", [("patch", f"rdm_unset{v}", "white")])
    k.function("clear", ["event entity @e[family=rdm] rdm:gone"])
    k.function("setup", ["time set noon", "weather clear", "gamerule dodaylightcycle false", "gamerule domobspawning false",
        "gamerule sendcommandfeedback false", "hud @s hide all"])
    k.function("room", ["fill -10 88 -10 10 108 10 lime_concrete hollow", "fill -9 89 -9 9 107 9 light_block_15 hollow",
        "fill -6 92 -6 6 104 6 red_stained_glass hollow"])
    k.function("roomoff", ["fill -10 88 -10 10 108 10 air"])
    return k


if __name__ == "__main__":
    kit = build(*sys.argv[2:5])
    kit.write(sys.argv[1])
    if len(sys.argv) > 5:
        kit.world(*sys.argv[5:8])
