"""Generate the particles, textures, and manifests of the client particle controls."""
from pathlib import Path
from struct import pack
import json
import zlib

ROOT = Path(__file__).resolve().parent
BP, RP = ROOT / "bp", ROOT / "rp"
WHITE, STRIPES, ARROW = "white", "stripes", "arrow"
GREEN, YELLOW, MAGENTA = [0, 1, 0, 1], [1, 1, 0, 1], [1, 0, 1, 1]
STRIPE_COLORS = [(255, 0, 0), (0, 255, 0), (0, 0, 255), (255, 255, 0)]


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf8", newline="\n")


def png(name, width, height, color):
    def chunk(kind, data):
        return pack(">I", len(data)) + kind + data + pack(">I", zlib.crc32(kind + data))
    rows = b"".join(b"\x00" + b"".join(bytes(color(x, y)) for x in range(width)) for y in range(height))
    path = RP / "textures" / "cpc" / f"{name}.png"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b""))


def billboard(size, mode="lookat_xyz", uv=(0, 0), uv_size=(16, 16), width=16, **extra):
    return {"size": size, "facing_camera_mode": mode, **extra,
            "uv": {"texture_width": width, "texture_height": 16, "uv": list(uv), "uv_size": list(uv_size)}}


def particle(name, color=GREEN, size=(0.3, 0.3), texture=WHITE, look=None, events=None, tint_first=False,
             material="particles_alpha", **components):
    tint = {"minecraft:particle_appearance_tinting": {"color": color}}
    look = {"minecraft:particle_appearance_billboard": look or billboard(list(size))}
    defaults = {"emitter_rate_instant": {"num_particles": 1}, "emitter_lifetime_once": {"active_time": 1},
                "emitter_shape_point": {}, "particle_lifetime_expression": {"max_lifetime": 60}}
    for group in ("emitter_rate", "emitter_lifetime_once"):
        if any(key.startswith(group) for key in components):
            defaults = {key: value for key, value in defaults.items() if not key.startswith(group)}
    parts = {f"minecraft:{key}": value for key, value in {**defaults, **components}.items()}
    parts.update({**tint, **look} if tint_first else {**look, **tint})
    effect = {"description": {"identifier": f"cpc:{name}", "basic_render_parameters": {
        "material": material, "texture": f"textures/cpc/{texture}"}}}
    if events:
        effect["events"] = events
    dump(RP / "particles" / f"{name}.json",
         {"format_version": "1.10.0", "particle_effect": {**effect, "components": parts}})


def rows(name, **rate):
    particle(name, size=(0.03, 0.03), emitter_initialization={"creation_expression": "v.n = 0;"},
             emitter_shape_point={"offset": ["v.n = v.n + 1; return math.mod(v.n - 1, 50) * 0.08;",
                                             "math.floor((v.n - 1) / 50) * 0.08", 0]}, **rate)


def counts():
    for amount in (500, 1000, 2000):
        rows(f"instant_{amount}", emitter_rate_instant={"num_particles": amount})
    rows("steady_burst", emitter_rate_steady={"spawn_rate": 57600, "max_particles": 10000},
         emitter_lifetime_once={"active_time": 0.01})
    rows("steady_capped", emitter_rate_steady={"spawn_rate": 57600, "max_particles": 2000})


def expressions():
    moving = lambda first, third: {"relative_position": [f"v.a = {first}; return 0;", "v.a * 1.5",
                                                        f"v.a = {third}; return 0;"]}
    particle("order_forward", particle_motion_parametric=moving(1, 0))
    particle("order_reverse", MAGENTA, particle_motion_parametric=moving(0, 1))
    particle("order_none", YELLOW)
    shared = {"particle_initialization": {"per_render_expression": "v.t = 0.08;"}}
    tint = ["v.t = 0.35; return 0;", 1, 0, 1]
    particle("tint_after", tint, ("v.t", "v.t"), **shared)
    particle("tint_before", tint, ("v.t", "v.t"), tint_first=True, **shared)
    particle("tint_kept", tint, ("v.t ?? 0.08", "v.t ?? 0.08"))
    particle("unknown_add", ["1 + v.cpc_missing", 0, 0, 1])
    particle("unknown_multiply", [1, "1 - v.cpc_missing * 5", 0, 1])
    particle("unknown_control", [1, 0, 0, 1])
    particle("unknown_size", YELLOW, ("0.3 + v.cpc_missing", "0.3 + v.cpc_missing"))
    uv = lambda first, size=16: billboard([0.4, 0.4], uv=[first, 0], uv_size=[size, 16], width=64)
    particle("uv_moving", [1, 1, 1, 1], texture=STRIPES, look=uv("math.mod(math.floor(v.particle_age), 4) * 16"))
    particle("uv_still", [1, 1, 1, 1], texture=STRIPES, look=uv(0))
    particle("uv_growing", [1, 1, 1, 1], texture=STRIPES, look=uv(0, "v.particle_age > 4 ? 64 : 16"))


def values():
    particle("speed_direction", ["v.mv.direction_x", "v.mv.direction_y", "v.mv.direction_z", 1],
             ("v.mv.speed * 0.1", 0.3))
    particle("float_pair", YELLOW, ("v.wide", 0.1), particle_initial_spin={"rotation": "v.turn"})
    gray = "math.mod(v.particle_lifetime, 1000) / 255"
    particle("packed_large", [gray, gray, gray, 1], particle_lifetime_expression={"max_lifetime": "1200100000 + 159"})
    particle("packed_small", [gray, gray, gray, 1], particle_lifetime_expression={"max_lifetime": "100000 + 159"})
    particle("packed_control", ["159 / 255"] * 3 + [1])
    channel = lambda divisor: f"math.mod(math.floor(v.particle_lifetime / {divisor}), 1000) / 255"
    particle("packed_color", [channel(1000000), channel(1000), gray, 1],
             particle_lifetime_expression={"max_lifetime": "1200100000 + 159"})
    particle("packed_color_control", ["200 / 255", "100 / 255", "159 / 255", 1])


def lifetimes():
    long = {"max_lifetime": 9999999}
    particle("long_life", particle_lifetime_expression=long)
    particle("long_expired", MAGENTA,
             particle_lifetime_expression={**long, "expiration_expression": "v.particle_age > 1 / 24"})
    particle("long_expired_late", YELLOW,
             particle_lifetime_expression={**long, "expiration_expression": "v.particle_age > 6"})
    kill = dict(emitter_initialization={"creation_expression": "v.kill = 0;"},
                emitter_lifetime_once={"active_time": 12},
                particle_lifetime_expression={"max_lifetime": 60, "expiration_expression": "v.kill"})
    particle("kill_control", YELLOW, **kill)
    particle("kill_timeline", events={"stop": {"expression": "v.kill = 1;"}},
             emitter_lifetime_events={"timeline": {"6.0": "stop"}}, **kill)


def children():
    particle("child", ["1 - v.got", "v.got", 0, 1])
    for name, expression in (("literal", "v.got = 1;"), ("parent", "v.got = v.mark;")):
        particle(f"event_{name}", YELLOW, (0.1, 0.1), events={"born": {"particle_effect": {
            "effect": "cpc:child", "type": "emitter", "pre_effect_expression": expression}}},
            emitter_initialization={"creation_expression": "v.mark = 1;"},
            emitter_lifetime_events={"creation_event": "born"})


def travel():
    moving = dict(particle_initial_speed="v.speed", particle_motion_dynamic={},
                  emitter_shape_point={"direction": ["v.dir.x", "v.dir.y", "v.dir.z"]})
    particle("marker", MAGENTA, (0.12, 0.12))
    ended = {"ended": {"particle_effect": {"effect": "cpc:marker", "type": "emitter"}}}
    particle("travel", events=ended, particle_lifetime_events={"expiration_event": "ended"},
             particle_lifetime_expression={"max_lifetime": "v.distance / v.speed"}, **moving)
    for mode in ("direction_x", "direction_y", "direction_z", "lookat_direction"):
        particle(f"facing_{mode}", [1, 1, 1, 1], texture=ARROW, look=billboard([0.15, 0.6], mode, direction={
            "mode": "derive_from_velocity", "min_speed_threshold": 0.0001}), **{**moving, "particle_initial_speed": 0.001})


def planes():
    particle("scale_one", [1, 0, 0, 0.5], (1, 1), look=billboard([1, 1], "emitter_transform_xy"))
    for plane, color in (("xy", [1, 0, 0, 1]), ("xz", [0, 1, 0, 1]), ("yz", [0, 0, 1, 1])):
        axis = {"xy": 2, "xz": 1, "yz": 0}[plane]
        look = billboard([0.4, 0.4], f"emitter_transform_{plane}")
        particle(f"plane_{plane}", color, look=look)
        for material in ("particles_opaque", "particles_blend"):
            particle(f"plane_{plane}_{material[10:]}", color, look=look, material=material)
        for side, sign in (("near", -0.4), ("far", 0.4)):
            offset = [0, 0, 0]
            offset[axis] = sign
            particle(f"cube_{plane}_{side}", color, look=look, emitter_shape_point={"offset": offset})
    particle("tall", look=billboard([0.5, 32], "lookat_y"))
    particle("tall_center", MAGENTA, (0.3, 0.3))


def manifests():
    version = [1, 0, 0]
    resource = "b1c04f5e-6d1b-4a5e-9f38-2c7e90a1d401"
    header = lambda name, uuid: {"name": name, "description": "Staged particle scenes", "uuid": uuid,
                                 "version": version, "min_engine_version": [1, 26, 70]}
    dump(RP / "manifest.json", {"format_version": 2, "header": header("Client Particle Controls RP", resource),
                                "modules": [{"type": "resources", "uuid": "b1c04f5e-6d1b-4a5e-9f38-2c7e90a1d402",
                                             "version": version}]})
    dump(BP / "manifest.json", {"format_version": 2, "header": header(
        "Client Particle Controls BP", "b1c04f5e-6d1b-4a5e-9f38-2c7e90a1d403"),
        "modules": [{"type": "script", "language": "javascript", "entry": "scripts/main.js",
                     "uuid": "b1c04f5e-6d1b-4a5e-9f38-2c7e90a1d404", "version": version}],
        "dependencies": [{"module_name": "@minecraft/server", "version": "2.12.0"},
                         {"uuid": resource, "version": version}]})


if __name__ == "__main__":
    png(WHITE, 16, 16, lambda x, y: (255, 255, 255))
    png(STRIPES, 64, 16, lambda x, y: STRIPE_COLORS[x // 16])
    png(ARROW, 16, 16, lambda x, y: (255, 0, 0) if y < 4 else (255, 255, 255))
    for build in (counts, expressions, values, lifetimes, children, travel, planes, manifests):
        build()
