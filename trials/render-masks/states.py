"""Pack A: depth, stencil, ordering and particle probes."""
import sys
from kit import Kit, face

BASES = dict(op="entity", at="entity_alphatest", em="entity_emissive_alpha", bl="entity_alphablend")
BITS = [1, 2, 4, 8, 16, 32, 64, 128]
FUNCS = ["Always", "Equal", "NotEqual", "Less", "Greater", "GreaterEqual", "LessEqual"]
OVER = ["DisableDepthWrite"]


def build():
    k = Kit("render-masks-a")
    k.panel("p", -6, 0, 12, 12)
    k.panel("p2", -6, 0, 12, 12, z=4)
    k.panel("pb", -7, -1, 14, 14, z=6)
    k.panel("pf", -6, 0, 12, 12, z=-4)
    k.panel("half", -9, -3, 9, 18, z=-6)
    k.panel("halfb", -9, -3, 9, 18, z=6)
    k.panel("whole", -9, -3, 18, 18, z=-6)
    k.panel("halfn", -9, -3, 9, 18, z=-6, faces=("north",), depth=0)
    k.panel("halfs", -9, -3, 9, 18, z=-6, faces=("south",), depth=0)
    k.panel("view", -80, -80, 160, 160)
    k.panel("wall", -9, -3, 18, 18)
    uvr, uvb = ({f: dict(uv=[u, 0], uv_size=[8, 16]) for f in ("north", "south")} for u in (0, 8))
    from PIL import Image
    im = Image.new("RGBA", (16, 16), (230, 30, 30, 255))
    im.paste((40, 70, 240, 255), (8, 0, 16, 16))
    k.image("textures/entity/pair", im)
    cube = lambda uv: [dict(origin=[-6, 0, 0], size=[12, 12, 0.02], uv=uv)]
    k.geometry("bones", [dict(name="a", pivot=[0, 0, 0], cubes=cube(uvr)), dict(name="b", pivot=[0, 0, 0], cubes=cube(uvb))])

    names = {}
    scenes = {}

    def add(scene, name, layers, **kw):
        k.entity(name, layers, **kw)
        scenes.setdefault(scene, []).append(name)

    for b, base in BASES.items():
        for n in "12":
            k.material(f"over_{b}{n}", base, OVER, depthFunc="Always")
    for b in BASES:
        m = f"rdm_over_{b}1"
        add("order", f"same_{b}_rb", [("p", m, "red"), ("p", m, "blue")])
        add("order", f"same_{b}_br", [("p", m, "blue"), ("p", m, "red")])
        n = f"rdm_over_{b}2"
        add("order", f"diff_{b}_rb", [("p", m, "red"), ("p", n, "blue")])
        add("order", f"diff_{b}_br", [("p", n, "blue"), ("p", m, "red")])
    pairs = [("op", "at"), ("op", "em"), ("op", "bl"), ("at", "em"), ("at", "bl"), ("em", "bl")]
    for a, b in pairs:
        r, s = ("p", f"rdm_over_{a}1", "red"), ("p", f"rdm_over_{b}1", "blue")
        add("cross", f"cross_{a}{b}_rb", [r, s])
        add("cross", f"cross_{a}{b}_br", [s, r])
    for tag, mats in dict(same_ab=[("a", "at1"), ("b", "at1")], same_ba=[("b", "at1"), ("a", "at1")],
                          diff_ab=[("a", "at1"), ("b", "at2")], diff_ba=[("b", "at2"), ("a", "at1")],
                          swap_ab=[("a", "at2"), ("b", "at1")], opbl=[("b", "op1"), ("a", "bl1")]).items():
        add("cross", "bone_" + tag, [("bones", [(b, "rdm_over_" + m) for b, m in mats], "pair")])

    def write(name, bit, base="entity", ref=None, states=(), front=None, back=None):
        f = front or face("Always", "Replace")
        return k.material(name, base, ["EnableStencilTest", "StencilWrite", "DisableColorWrite", "DisableDepthWrite", *states],
                          frontFace=f, backFace=back or f, stencilRef=bit if ref is None else ref,
                          stencilReadMask=bit, stencilWriteMask=bit)

    def read(name, func, bit, base="entity_emissive_alpha", **kw):
        return k.material(name, base, ["EnableStencilTest"], frontFace=face(func), backFace=face(func),
                          stencilRef=bit, stencilReadMask=bit, stencilWriteMask=0, **kw)

    for b in BITS:
        w, e, n = write(f"w{b}", b), read(f"eq{b}", "Equal", b), read(f"ne{b}", "NotEqual", b)
        add("bits", f"eq{b}", [("half", w, "white"), ("p", e, "green")])
        add("bits", f"ne{b}", [("half", w, "white"), ("p", n, "green")])
        add("bits", f"wo{b}", [("half", w, "white")])
        k.entity(f"writer{b}", [("whole", w, "white")])
        k.entity(f"reader{b}", [("p", e, "green")])
        k.entity(f"cutter{b}", [("p", n, "green")])
        v = k.material(f"view{b}", "entity_emissive_alpha", ["EnableStencilTest", "DisableDepthWrite"], depthFunc="Always",
                       frontFace=face("Equal"), backFace=face("Equal"), stencilRef=b, stencilReadMask=b, stencilWriteMask=0)
        k.entity(f"view{b}", [("view", v, "magenta")])
    w, e, n = "rdm_w128", "rdm_eq128", "rdm_ne128"
    clear = write("clear128", 128, ref=0)

    R, K = face("Always", "Replace"), face("Always", "Keep")
    fr = write("front_only", 128, states=["DisableCulling"], front=R, back=K)
    ba = write("back_only", 128, states=["DisableCulling"], front=K, back=R)
    for tag, m in (("front", fr), ("back", ba)):
        for g in ("halfn", "halfs"):
            add("faces", f"{tag}_{g}", [(g, m, "white"), ("p", e, "green")])
    zf = write("zfail", 128, front=face("Always", "Keep", zfail="Replace"))
    zp = write("zpass", 128)
    sf = k.material("sfail", "entity", ["EnableStencilTest", "StencilWrite", "DisableColorWrite", "DisableDepthWrite"],
                    frontFace=face("NotEqual", "Keep", fail="Replace"), backFace=face("NotEqual", "Keep", fail="Replace"),
                    stencilRef=0, stencilReadMask=64, stencilWriteMask=64)
    sf2 = k.material("sfail_set", "entity", ["EnableStencilTest", "StencilWrite", "DisableColorWrite", "DisableDepthWrite"],
                     frontFace=face("Equal", "Keep", fail="Replace"), backFace=face("Equal", "Keep", fail="Replace"),
                     stencilRef=128, stencilReadMask=128, stencilWriteMask=128)
    add("faces", "zfail_behind", [("wall", "entity_alphatest", "gray"), ("halfb", zf, "white"), ("pf", e, "green")])
    add("faces", "zfail_front", [("wall", "entity_alphatest", "gray"), ("half", zf, "white"), ("pf", e, "green")])
    add("faces", "zpass_behind", [("wall", "entity_alphatest", "gray"), ("halfb", zp, "white"), ("pf", e, "green")])
    add("faces", "zpass_front", [("wall", "entity_alphatest", "gray"), ("half", zp, "white"), ("pf", e, "green")])
    add("faces", "sfail_set", [("half", sf2, "white"), ("p", e, "green")])
    nw = k.material("nowrite", "entity", ["EnableStencilTest", "DisableColorWrite", "DisableDepthWrite"], frontFace=R, backFace=R,
                    stencilRef=128, stencilReadMask=128, stencilWriteMask=128)
    nt = k.material("notest", "entity", ["StencilWrite", "DisableColorWrite", "DisableDepthWrite"], frontFace=R, backFace=R,
                    stencilRef=128, stencilReadMask=128, stencilWriteMask=128)
    add("faces", "no_stencilwrite", [("half", nw, "white"), ("p", e, "green")])
    add("faces", "no_enabletest", [("half", nt, "white"), ("p", e, "green")])
    add("faces", "clear_after", [("half", w, "white"), ("half", clear, "white"), ("p", e, "green")])
    add("faces", "read_clear", [("half", w, "white"), ("p", n, "green"), ("half", clear, "white")])
    add("faces", "read_first", [("p", n, "green"), ("half", w, "white")])
    for op in ("Zero", "Increment", "IncrementSaturate", "Decrement", "Invert"):
        m = write("op_" + op.lower(), 128, front=face("Always", op))
        add("faces", "op_" + op.lower(), [("half", m, "white"), ("p", e, "green")])
    k.entity("isolated", [("whole", w, "white"), ("p", n, "green"), ("whole", clear, "white")])
    k.entity("leaky", [("whole", w, "white"), ("p", n, "green")])

    for f in FUNCS:
        m = k.material("df_" + f.lower(), "entity_alphatest", ["DisableDepthWrite"], depthFunc=f)
        for g, t in (("half", "front"), ("halfb", "behind")):
            add("depth", f"df_{f.lower()}_{t}", [("p", "entity_alphatest", "gray"), (g, m, "yellow")])
    for tag, st, kw in (("normal", [], {}), ("nowrite", ["DisableDepthWrite"], {}), ("notest", ["DisableDepthTest"], {}),
                        ("always", [], dict(depthFunc="Always"))):
        m = k.material("dw_" + tag, "entity_alphatest", st, **kw)
        add("depth", "dw_front_" + tag, [("p", m, "red"), ("pb", "entity_alphatest", "blue")])
        add("depth", "dw_back_" + tag, [("p", "entity_alphatest", "blue"), ("pb", m, "red")])
    for tag, v in (("100000", 100000.0), ("-100000", -100000.0), ("s100", None)):
        kw = dict(depthBias=v) if v else dict(slopeScaledDepthBias=100.0)
        m = k.material("bias_" + tag, "entity_alphatest", **kw)
        add("depth", "bias" + tag.replace("-", "n"), [("p", "entity_alphatest", "gray"), ("p2", m, "yellow")])

    occ = {b: k.material("occ_" + b, base, ["DisableColorWrite"]) for b, base in BASES.items()}
    for b, m in occ.items():
        k.entity("mask_" + b, [("whole", m, "white")])
        k.entity("over_" + b, [("whole", f"rdm_over_{b}1", "yellow")])
        k.entity("solid_" + b, [("whole", BASES[b], "gray")])
    k.entity("plain", [("p", "entity_alphatest", "green")])
    for a, c in (("a", "red"), ("b", "blue")):
        for b in BASES:
            k.entity(f"over_{b}_{c}", [("p", f"rdm_over_{b}1", c)])

    for mat in ("alpha", "blend", "add", "opaque", "effects", "random_test", "base"):
        k.put(f"rp/particles/{mat}.json", dict(format_version="1.10.0", particle_effect=dict(
            description=dict(identifier="rdm:" + mat, basic_render_parameters=dict(material="particles_" + mat,
                texture="textures/entity/cyan")), components={
                "minecraft:emitter_rate_instant": dict(num_particles=1),
                "minecraft:emitter_lifetime_once": dict(active_time=20),
                "minecraft:emitter_shape_point": {},
                "minecraft:particle_lifetime_expression": dict(max_lifetime=20),
                "minecraft:particle_appearance_billboard": dict(size=[0.3, 0.3], facing_camera_mode="rotate_xyz",
                    uv=dict(texture_width=16, texture_height=16, uv=[0, 0], uv_size=[16, 16]))})))

    for mat in ("alpha", "blend", "add", "opaque"):
        k.put(f"rp/animations/emit_{mat}.json", dict(format_version="1.8.0", animations={"animation.rdm.emit_" + mat:
            dict(loop="hold_on_last_frame", animation_length=.1, particle_effects={"0.0": dict(effect="e", locator="l")})}))
        k.entity("emit_" + mat, [("emitter", "entity_alphatest", "gray")], extra=dict(particle_effects=dict(e="rdm:" + mat),
            animations=dict(a="animation.rdm.emit_" + mat), scripts=dict(animate=["a"])))
    k.geometry("emitter", [dict(name="p", pivot=[0, 0, 0], locators=dict(l=[0, 0, 0]),
        cubes=[dict(origin=[-1, -8, 0], size=[2, 1, 1], uv=[0, 0])])])

    k.function("clear", ["event entity @e[family=rdm] rdm:gone"])
    k.function("setup", ["time set noon", "weather clear", "gamerule dodaylightcycle false", "gamerule domobspawning false",
        "gamerule sendcommandfeedback false", "hud @s hide all", "fill -20 68 -8 20 95 -8 light_gray_concrete",
        "fill -20 68 -7 20 68 -4 light_gray_concrete"])
    grid = {}
    for scene, items in scenes.items():
        lines = []
        for i, n in enumerate(items):
            x, y = -9.75 + 1.5 * (i % 14), 78 - 1.6 * (i // 14)
            grid[n] = [scene, x, round(y, 3)]
            lines.append(f"summon rdm:{n} {x} {y:.2f} 0 0 0")
        k.function(scene, lines)
    return k, grid


if __name__ == "__main__":
    import json
    k, grid = build()
    k.write(sys.argv[1])
    json.dump(grid, open(sys.argv[1] + "/grid.json", "w"))
    if len(sys.argv) > 3:
        k.world(sys.argv[2], sys.argv[3], sys.argv[4])
    print(len(grid), "probes")
