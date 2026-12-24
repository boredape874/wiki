"""Pack C: what decides the draw order of overlapping entities, and stencil lifetime between frames.

python order.py OUT [LEVEL_DAT WORLD TITLE]
"""
import sys
from kit import Kit, face

RED, BLUE = (1, .1, .1), (.1, .2, 1)


def build():
    k = Kit("render-masks-c")
    quad = lambda z=0: [dict(name="p", pivot=[0, 0, 0], cubes=[dict(origin=[-8, -8, z], size=[16, 16, .02],
        uv={f: dict(uv=[0, 0], uv_size=[16, 16]) for f in ("north", "south")})])]
    for n in ("k5", "k2", "k8"):
        k.geometry(n, quad())
    base = dict(at="entity_alphatest", bl="entity_alphablend", op="entity")
    for b, m in base.items():
        for n in ("k5", "k2", "k8"):
            k.material(f"{n}_{b}", m, ["DisableDepthWrite"], ["USE_OVERLAY"], depthFunc="Always")
    pic = k.files["rp/textures/entity/white.png"]
    for n in ("k5", "k2", "k8"):
        k.files[f"rp/textures/entity/{n}.png"] = pic
    paint = lambda c: dict(scripts=dict(pre_animation=[f"v.r = {c[0]}; v.g = {c[1]}; v.b = {c[2]};"]))
    over = dict(overlay_color=dict(r="v.r", g="v.g", b="v.b", a="1.0"), ignore_lighting=True)

    def one(name, colour, bucket, geo="k5", mat="k5", tex="k5", pad=0):
        blank = [("k5", f"rdm_k5_{bucket}", "k5", dict(when="0.0"))] * pad
        k.entity(name, blank + [(geo, f"rdm_{mat}_{bucket}", tex, over)], extra=paint(colour))

    for b in base:
        for attr in ("geo", "mat", "tex"):
            for lo, hi in (("k5", "k2"), ("k2", "k8"), ("k5", "k8")):
                for swap in (0, 1):
                    first, second = (hi, lo) if swap else (lo, hi)
                    one(f"o_{b}_{attr}_{lo}{hi}_{swap}a", RED, b, **{attr: first})
                    one(f"o_{b}_{attr}_{lo}{hi}_{swap}b", BLUE, b, **{attr: second})
        one(f"o_{b}_same_a", RED, b)
        one(f"o_{b}_same_b", BLUE, b)
        k.entity(f"o_{b}_two_a", [("k5", f"rdm_k5_{b}", "white"), ("k5", f"rdm_k5_{b}", "red")])
        k.entity(f"o_{b}_two_b", [("k5", f"rdm_k5_{b}", "blue")])
        k.entity(f"o_{b}_three_a", [("k5", f"rdm_k5_{b}", "white"), ("k5", f"rdm_k5_{b}", "white"), ("k5", f"rdm_k5_{b}", "red")])
        k.entity(f"o_{b}_three_b", [("k5", f"rdm_k5_{b}", "white"), ("k5", f"rdm_k5_{b}", "blue")])

    R = face("Always", "Replace", "Replace", "Replace")
    quiet = ["DisableColorWrite", "DisableDepthWrite", "EnableStencilTest"]
    for v in (2, 128):
        st = dict(stencilRef=v, stencilReadMask=v)
        k.material(f"w{v}", "entity_alphatest", quiet, frontFace=R, backFace=R, depthFunc="Always", stencilWriteMask=v, **st)
        k.material(f"r{v}", "entity", ["EnableStencilTest", "DisableDepthWrite"], frontFace=face("Equal"), backFace=face("Equal"),
                   depthFunc="Always", stencilWriteMask=0, **st)
        k.entity(f"life{v}", [("k5", f"rdm_r{v}", "magenta"), ("k5", f"rdm_w{v}", "white")])
        k.entity(f"next{v}", [("k5", f"rdm_w{v}", "white"), ("k5", f"rdm_rat{v}", "green")])
        k.material(f"rat{v}", "entity_alphatest", ["EnableStencilTest", "DisableDepthWrite"], frontFace=face("Equal"),
                   backFace=face("Equal"), depthFunc="Always", stencilWriteMask=0, **st)
    k.material("w0", "entity_alphatest", quiet, frontFace=R, backFace=R, depthFunc="Always", stencilWriteMask=0, stencilRef=0,
               stencilReadMask=255)
    k.entity("mask_other", [("k5", "rdm_w2", "white"), ("k5", "rdm_w128", "white"), ("k5", "rdm_rat2", "green")])
    k.entity("mask_zero", [("k5", "rdm_w2", "white"), ("k5", "rdm_w0", "white"), ("k5", "rdm_rat2", "green")])
    k.function("clear", ["event entity @e[family=rdm] rdm:gone"])
    return k


if __name__ == "__main__":
    kit = build()
    kit.write(sys.argv[1])
    if len(sys.argv) > 2:
        kit.world(*sys.argv[2:5])
