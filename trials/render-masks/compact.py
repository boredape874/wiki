"""Small-footprint alternatives to bake.py for hiding the part of a Bedrock entity below a plane.

timemap  two textures whose alpha stores when each texel crosses the plane, compared with a Molang threshold
clamp    every cube gets its own bone that shortens it to the part above the plane
vanish   every cube gets its own bone that shrinks it to nothing as its centre crosses the plane
squash   the whole body flattens onto the plane instead of passing through it

python compact.py METHOD RP_IN RP_OUT NAME SPAWN=CLOCK,DEATH=CLOCK [--plane 0] [--skip fx_,portal] [--density 2] [--slack 0.25]

The clip and clock rules are those of bake.py. Rotation keys that hold Molang are sampled at TURNS angles by timemap
and at 0 by the other methods, so a part that spins freely is cut at its average outline.
"""
import argparse
import copy
import json
from pathlib import Path
import shutil
import numpy as np
from PIL import Image
import model as M
from bake import only, uncap

STEP = 60
KEYS = 20
TURNS = 8


def numeric(anim, angle=0):
    """Replace Molang components with a fixed angle. Returns None when the clip holds none and angle is not 0."""
    found = False

    def fix(value):
        nonlocal found
        if isinstance(value, list):
            return [fix(v) for v in value]
        if isinstance(value, dict):
            return {k: fix(v) for k, v in value.items()}
        if isinstance(value, str):
            found = True
            return angle
        return value
    fixed = {**anim, "bones": fix(anim["bones"])}
    return fixed if found or not angle else None


def crossing(faces, bones, anim, plane, rising, slack):
    """Per face the range of frames in which each texel may switch, and the clock window it covers.

    Frame 0 is never visible and the last frame always visible. Inside a range the texel is within slack of the plane.
    """
    count = round(anim["animation_length"] * STEP)
    times = (np.arange(count) + .5) / STEP
    turns = [a for a in (numeric(anim, 360 * i / TURNS) for i in range(TURNS)) if a]
    quads = np.array([[[q[:, 1] for q in M.posed(faces, M.pose(bones, a, t))] for t in (times[::-1] if rising else times)]
                      for a in turns]) - plane
    frames = np.arange(count + 1)[:, None, None]
    ranges = []
    for f, quad in zip(faces, np.moveaxis(quads, 2, 0)):
        w, h = f["cell"][2:]
        u, v = (np.arange(w) + .5) / w, ((np.arange(h) + .5) / h)[:, None]
        a, b, c, d = (quad[..., k, None, None] for k in range(4))
        height = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v
        cost = np.where(height >= 0, -1, 1).sum(0).cumsum(0)
        best = np.concatenate([np.zeros((1, h, w), int), cost]).argmin(0)
        far = np.abs(height.mean(0)) > slack
        early = np.where(np.concatenate([np.ones((1, h, w), bool), far]) & (frames <= best), frames, 0).max(0)
        late = np.where(np.concatenate([far, np.ones((1, h, w), bool)]) & (frames >= best), frames, count).min(0)
        ranges.append(np.stack([early, best, late]).astype(float))
    return ranges, count


def fit(cell, axis):
    """Fewest texels along an axis whose ranges still overlap. cell is early, best, late x height x width x clip."""
    n = cell.shape[axis]
    fine = np.repeat(np.moveaxis(cell, axis, 1), 4, 1)
    for k in range(1, n):
        start = np.searchsorted(((np.arange(4 * n) + .5) * k / (4 * n)).astype(int), np.arange(k))
        early, late = np.maximum.reduceat(fine[0], start), np.minimum.reduceat(fine[2], start)
        if (early <= late).all():
            size = np.diff(np.append(start, 4 * n)).reshape(-1, *[1] * (fine.ndim - 2))
            return np.moveaxis(np.stack([early, np.add.reduceat(fine[1], start) / size, late]), 1, axis)
    return cell


def shrink(cells):
    """Return a signed UV rectangle per cell and a sheet of height x width x clip.

    A face of a cube crosses the plane along straight lines, so most cells need few texels along one axis.
    Equal and mirrored cells share texels.
    """
    unique, uses = {}, []
    for cell in cells:
        early, best, late = fit(fit(cell, 1), 2)
        small = np.rint(best).clip(early, late).astype(int)
        for fy, fx in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
            turned = small[::fy, ::fx]
            key = turned.shape, turned.tobytes()
            if key in unique:
                break
        else:
            fy = fx = 1
            key = small.shape, small.tobytes()
            unique[key] = small
        uses.append((key, fy, fx))
    grow = lambda n: n + 2 * (n > 1)
    order = sorted(unique, key=lambda k: (-k[0][0], -k[0][1]))
    best = None
    for width in (2 ** i for i in range(4, 11)):
        if width < max(grow(k[0][1]) for k in order):
            continue
        x = y = row = 0
        spots = {}
        for key in order:
            h, w = grow(key[0][0]), grow(key[0][1])
            if x + w > width:
                x, y, row = 0, y + row, 0
            spots[key] = x, y
            x, row = x + w, max(row, h)
        height = 2 ** int(np.ceil(np.log2(y + row)))
        if best is None or (width * height, abs(width - height)) < (best[0] * best[1], abs(best[0] - best[1])):
            best = width, height, spots
    width, height, spots = best
    sheet = np.zeros((height, width, cells[0].shape[3]), int)
    for key, (x, y) in spots.items():
        c = unique[key]
        c = np.pad(c, [(int(n > 1),) * 2 for n in c.shape[:2]] + [(0, 0)], "edge")
        sheet[y:y + c.shape[0], x:x + c.shape[1]] = c
    rects = []
    for key, fy, fx in uses:
        rect = []
        for at, n, sign in zip(spots[key], key[0][1::-1], (fx, fy)):
            a, size = (at + 1, n) if n > 1 else (at + .25, .5)
            rect.append((a, size) if sign > 0 else (a + size, -size))
        rects.append((rect[0][0], rect[1][0], rect[0][1], rect[1][1]))
    return rects, sheet


def encode(last, count, rising):
    """Alpha per texel and the clock window it covers. Alpha 128 to 254 is a time, 0 is never and 255 always visible."""
    inside = last[(last > 0) & (last < count)]
    first, final = (inside.min() - 1, inside.max() + 1) if inside.size else (0, count)
    alpha = np.rint(128 + 126 * (last - first) / (final - first)).clip(128, 254)
    alpha[last == 0], alpha[last == count] = 0, 255
    window = [first / STEP, final / STEP]
    if rising:
        window = [(count - final) / STEP, (count - first) / STEP]
    return alpha.astype(np.uint8), window


def threshold(clock, window, rising):
    low, high = window
    passed = f"({high:.4f} - {clock})" if rising else f"({clock} - {low:.4f})"
    return f"math.clamp(0.502 + 0.494 * {passed} / {high - low:.4f}, 0.502, 0.998)"


def split(geo, bones, faces, keep):
    """Give each kept cube a leaf bone at its centre. The leaf carries the cube rotation."""
    leaves, result = [], []
    for name, b in bones.items():
        if not keep(name):
            continue
        result.append({k: v for k, v in b.items() if k != "cubes"})
        for i, c in enumerate(b.get("cubes", [])):
            size = np.array(c["size"], float)
            mid = M.flip(c["origin"]) - [size[0], 0, 0] + size / 2
            turn = c.get("rotation", [0, 0, 0])
            pivot = M.flip(c.get("pivot", [0, 0, 0]))
            centre = M.file_rotation(turn) @ (mid - pivot) + pivot
            cube = {k: v for k, v in c.items() if k not in ("rotation", "pivot")}
            cube["origin"] = [round(float(v), 5) for v in M.flip(centre) - size / 2]
            leaf = f"{name}_q{i}"
            result.append(dict(name=leaf, parent=name, pivot=[round(float(v), 5) for v in M.flip(centre)],
                               rotation=turn, cubes=[cube]))
            leaves.append(dict(name=leaf, bone=name, centre=centre, turn=M.file_rotation(turn),
                               half=size / 2 + c.get("inflate", 0)))
    return result, leaves


def leaf_tracks(leaves, bones, anim, plane, vanish):
    length = anim["animation_length"]
    times = [round(i / KEYS, 4) for i in range(round(length * KEYS) + 1)]
    poses = [M.pose(bones, anim, t) for t in times]
    tracks = {}
    for leaf in leaves:
        rise = np.array([(p[leaf["bone"]][:3, :3] @ leaf["turn"])[1] * leaf["half"] for p in poses])
        mid = np.array([(p[leaf["bone"]] @ np.r_[leaf["centre"], 1])[1] - plane for p in poses])
        near = np.abs(mid).argmin()
        axis = np.abs(rise[near]).argmax()
        scales, shifts = [], []
        for m, r in zip(mid, rise):
            keep = np.clip(.5 + m / (2 * max(abs(r[axis]), 1e-6)), 0, 1)
            if vanish:
                keep = np.clip(.5 + m / max(2 * np.abs(r).sum(), 1e-6), 0, 1)
                scales.append([round(float(keep), 3)] * 3)
                shifts.append([0, 0, 0])
                continue
            scale = np.ones(3)
            scale[axis] = keep
            along = np.zeros(3)
            along[axis] = leaf["half"][axis] * (1 - keep) * np.sign(r[axis] or 1)
            scales.append([0, 0, 0] if keep == 0 else [round(float(v), 3) for v in scale])
            shifts.append([round(float(v), 3) for v in M.flip(leaf["turn"] @ along)])
        track = {}
        for field, values, rest in (("scale", scales, [1, 1, 1]), ("position", shifts, [0, 0, 0])):
            if all(v == rest for v in values):
                continue
            last = len(values) - 1
            kept = {t: v for i, (t, v) in enumerate(zip(times, values))
                    if i in (0, last) or not values[i - 1] == v == values[i + 1]}
            track[field] = {f"{t:.2f}": v for t, v in kept.items()}
        if track:
            tracks[leaf["name"]] = track
    return tracks


def spray(out, name, desc, anims, clips, leaves):
    """Throw shards out of the plane while cubes cross it."""
    ident = f"{desc['identifier'].split(':')[0]}:{name}_shard"
    (out / "particles").mkdir(exist_ok=True)
    (out / f"particles/{name}_shard.json").write_text(json.dumps(dict(format_version="1.10.0", particle_effect=dict(
        description=dict(identifier=ident, basic_render_parameters=dict(material="particles_alpha", texture="textures/particle/particles")),
        components={
            "minecraft:emitter_rate_instant": dict(num_particles=10),
            "minecraft:emitter_lifetime_once": dict(active_time=.1),
            "minecraft:emitter_shape_disc": dict(radius=.75, plane_normal=[0, 1, 0], direction="outwards"),
            "minecraft:particle_lifetime_expression": dict(max_lifetime="math.random(0.25, 0.5)"),
            "minecraft:particle_initial_speed": "math.random(0.5, 1.5)",
            "minecraft:particle_motion_dynamic": dict(linear_acceleration=[0, 4, 0], linear_drag_coefficient=2),
            "minecraft:particle_appearance_billboard": dict(size=["0.07 * (1 - v.particle_age / v.particle_lifetime)"] * 2,
                facing_camera_mode="rotate_xyz", uv=dict(texture_width=128, texture_height=128, uv=[56, 88], uv_size=[8, 8])),
            "minecraft:particle_appearance_tinting": dict(color=["math.random(0.08, 0.3)", 0.03, "math.random(0.15, 0.45)", 1])})), indent=1), "utf-8")
    desc.setdefault("particle_effects", {})["clip_shard"] = ident
    for clip in clips:
        keys = [float(t) for leaf in leaves for t, v in anims[clip]["bones"].get(leaf["name"], {}).get("scale", {}).items()
                if 0 < v[0] < 1]
        effects = anims[clip].setdefault("particle_effects", {})
        for i in range(round(min(keys) * 10), round(max(keys) * 10) + 1):
            key = f"{i / 10:.2f}"
            old = effects.get(key, [])
            effects[key] = (old if isinstance(old, list) else [old]) + [dict(effect="clip_shard")]


def convert(method, src, out, name, clips, plane, skip, density, slack=.25):
    src, out = Path(src), Path(out)
    shutil.copytree(src, out, dirs_exist_ok=True)
    keep = lambda bone: not bone.startswith(skip)
    geo_path, geo_file = only(src / "models/entity")
    anim_path, anim_file = only(src / "animations")
    ent_path, ent_file = only(src / "entity")
    rc_path, rc_file = only(src / "render_controllers")
    desc = ent_file["minecraft:client_entity"]["description"]
    geo, bones, faces = M.load(geo_path, keep)
    base, body = next(iter(rc_file["render_controllers"].items()))
    (spawn, wake), (death, fade) = clips.items()
    anims = {c: next(a for n, a in anim_file["animations"].items() if n.endswith("." + c)) for c in clips}
    source = copy.deepcopy(anims)
    for clip, clock in clips.items():
        anims[clip]["anim_time_update"] = clock
        uncap(desc["scripts"], clock, anims[clip]["animation_length"])
    active = f"{wake} < {anims[spawn]['animation_length']} || {fade} > 0.0"
    solid = [{"*": True}] + [{p + "*": False} for p in skip]
    effects = [{"*": False}] + [{p + "*": True} for p in skip]
    passes = ["body"]

    event = copy.deepcopy(geo)
    event["description"]["identifier"] += "_event"
    if method == "timemap":
        texture = src / (desc["textures"]["default"] + ".png")
        art = M.atlas(faces, texture, density)
        ranges, counts = zip(*(crossing(faces, bones, source[clip], plane, clip == spawn, slack) for clip in clips))
        cells = [np.stack(r, -1) for r in zip(*ranges)]
        for f, cell in zip(faces, cells):
            x, y, w, h = f["cell"]
            cell[:, art[y:y + h, x:x + w, 3] == 0] = 0
        rects, sheet = shrink(cells)
        for f, rect in zip(faces, rects):
            f["cell"] = rect
        event["description"].update(texture_width=sheet.shape[1], texture_height=sheet.shape[0])
        event["bones"] = M.geometry_bones(bones, faces, keep)
        tests = {}
        for i, (clip, clock) in enumerate(clips.items()):
            alpha, window = encode(sheet[..., i], counts[i], clip == spawn)
            image = np.full((*alpha.shape, 4), 255, np.uint8)
            image[..., 3] = alpha
            image[alpha == 0] = 0
            file = f"textures/entity/{name}_{clip}_time"
            Image.fromarray(image, "RGBA").save(out / (file + ".png"), optimize=True)
            desc["textures"][clip + "_time"] = file
            tests[clip] = threshold(clock, window, clip == spawn)
        limit = f"0.5 / ({fade} > 0.0 ? {tests[death]} : {tests[spawn]})"
        tint = dict(r="0.0", g="0.0", b="0.0", a=limit)
        rc_file["render_controllers"][base + ".clip_mask"] = dict(
            geometry="Geometry.clip_event", materials=[{"*": "Material.clip_mask"}],
            textures=[f"{fade} > 0.0 ? Texture.{death}_time : Texture.{spawn}_time"],
            overlay_color=tint, is_hurt_color=tint, on_fire_color=tint)
        rc_file["render_controllers"][base + ".clip_body"] = {**body, "materials": [{"*": "Material.clip_body"}],
                                                              "part_visibility": solid}
        (out / "materials").mkdir(exist_ok=True)
        (out / "materials/entity.material").write_text(json.dumps(dict(materials={
            "version": "1.0.0", f"{name}_clip_mask:entity_dissolve_layer0": {"+states": ["DisableCulling"]},
            f"{name}_clip_body:entity_emissive_alpha": {"depthFunc": "Equal"}}), indent=1), "utf-8")
        desc["materials"].update(clip_mask=f"{name}_clip_mask", clip_body=f"{name}_clip_body")
        passes = ["mask", "body"]
    elif method in ("clamp", "vanish"):
        event["bones"], leaves = split(geo, bones, faces, keep)
        for clip in clips:
            anims[clip]["bones"].update(leaf_tracks(leaves, bones, numeric(source[clip]), plane, method == "vanish"))
        if method == "vanish":
            spray(out, name, desc, anims, clips, leaves)
        rc_file["render_controllers"][base + ".clip_body"] = {**body, "geometry": "Geometry.clip_event"}
    else:
        event["bones"] = [dict(name="clip_squash", pivot=[0, plane, 0])]
        for bone, b in bones.items():
            if keep(bone):
                event["bones"].append({**b, "parent": b.get("parent", "clip_squash")})
        roots = [n for n, b in bones.items() if keep(n) and not b.get("parent")]
        for clip in clips:
            tracks = anims[clip]["bones"]
            sink = tracks[roots[0]]["position"]
            depth = min(v[1] for v in sink.values())
            tracks["clip_squash"] = dict(scale={t: [1, round(max(0, 1 - v[1] / depth), 4), 1] for t, v in sink.items()},
                                         position={t: [0, round(-v[1] * max(0, 1 - v[1] / depth), 4), 0] for t, v in sink.items()})
        rc_file["render_controllers"][base + ".clip_body"] = {**body, "geometry": "Geometry.clip_event"}
    rc_file["render_controllers"][base + ".clip_fx"] = {**body, "part_visibility": effects}
    desc["geometry"]["clip_event"] = event["description"]["identifier"]
    geo_file["minecraft:geometry"].append(event)
    desc["render_controllers"] = [{base: f"!({active})"}] + [{f"{base}.clip_{p}": active} for p in passes + ["fx"]]
    for path, data in ((geo_path, geo_file), (anim_path, anim_file), (ent_path, ent_file), (rc_path, rc_file)):
        (out / path.relative_to(src)).write_text(json.dumps(data, separators=(",", ":")), "utf-8")


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("method", choices=("timemap", "clamp", "vanish", "squash"))
    for n in ("src", "out", "name", "clips"):
        a.add_argument(n)
    a.add_argument("--plane", type=float, default=0)
    a.add_argument("--skip", default="fx_,portal")
    a.add_argument("--density", type=float, default=2)
    a.add_argument("--slack", type=float, default=.25)
    o = a.parse_args()
    convert(o.method, o.src, o.out, o.name, dict(c.split("=") for c in o.clips.split(",")), o.plane, tuple(o.skip.split(",")), o.density, o.slack)
