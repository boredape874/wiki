"""Generate the manifests, HUD boards, and textures of the client HUD controls."""
from pathlib import Path
import json
import struct
import zlib

ROOT = Path(__file__).resolve().parent
BP, RP = ROOT / "bp", ROOT / "rp"
VERSION = [1, 0, 0]


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf8", newline="\n")


def png(path, width, height, pixel):
    rows = b"".join(b"\0" + b"".join(bytes(pixel(x, y)) for x in range(width)) for y in range(height))
    chunk = lambda kind, data: struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b""))


def at(control, x, y):
    return {**control, "anchor_from": "top_left", "anchor_to": "top_left", "offset": [x, y]}


def view(source, target, **extra):
    return {"binding_type": "view", "source_property_name": source, "target_property_name": target, **extra}


def sibling(name, source, target):
    return view(source, target, source_control_name=name, resolve_sibling_scope=True)


def image(size, color=None, texture="textures/ui/White", layer=2, **extra):
    return {"type": "image", "texture": texture, "size": size, "layer": layer,
            **({"color": color} if color else {}), **extra}


def label(text="#text", bindings=None, **extra):
    return {"type": "label", "text": text, "localize": False, "shadow": True, "layer": 5, "size": [190, 10],
            **({"bindings": bindings} if bindings else {}), **extra}


VALUES = {"#t": True, "#f": False, "#five": 5, "#one": 1, "#two": 2, "#ten": 10}
EXPRESSIONS = {
    "P1": "(#t or #f and #f)", "P2": "(#t or (#f and #f))",
    "P3": "(not #five = #one)", "P4": "((not #five) = #one)", "P5": "(not (#five = #one))",
    "P6": "(#two + 3 * 4)", "P7": "(#ten - 3 - 2)", "P8": "(#ten / 2 * 5)",
    **{f"L{terms}": "(#one" + " + 1" * terms + ")" for terms in (20, 60, 200)},
}
TITLE = {"binding_name": "#hud_title_text_string", "binding_name_override": "#x"}


def expressions():
    rows = [(key, label(property_bag=VALUES, bindings=[view(f"('{key} ' + {source})", "#text")]))
            for key, source in EXPRESSIONS.items()]
    on = "(#x = 'on')"
    rows += [
        ("D0", label(bindings=[TITLE, view("('D0 ' + #x)", "#text")])),
        ("D1", label(bindings=[TITLE, {**view("('D1 ' + #x)", "#text"), "ignored": on}])),
        ("D2", label("$word", [TITLE], **{"$word|default": "D2 default",
                                          "variables": [{"requires": on, "$word": "D2 changed"}]})),
    ]
    field = "('%.100s' * #x)"
    rest = f"(#x - {field})"
    for key, source in (("S1", field), ("S2", f"('%.100s' * {rest})")):
        rows.append((key, label(bindings=[TITLE, view(f"(('{key}[' + ({source} - '\t')) + ']')", "#text")])))
    for key, condition in (("K1", "visibility_changed"), ("K2", "always_when_visible")):
        keeper = label(size=[90, 10], property_bag={"#keep": "none"}, bindings=[
            TITLE, {"binding_name": "#hud_title_text_string", "binding_name_override": "#keep",
                    "binding_condition": condition},
            view("(not ((#x - 'K:') = #x))", "#visible"), view("('in ' + #x)", "#text")])
        reader = label(size=[90, 10], bindings=[sibling("keeper", f"('{key} ' + #keep)", "#text")])
        rows.append((key, {"type": "panel", "size": [190, 10], "controls": [
            {"keeper": at(keeper, 100, 0)}, {"reader": at(reader, 0, 0)}]}))
    rows.append(("color", {"type": "panel", "size": [190, 10], "controls": [
        {"named": at(label("variable", color="$a_color_format", size=[90, 10]), 0, 0)},
        {"coded": at(label("§acode", size=[90, 10]), 60, 0)}]}))
    return [{name: at(control, 4, 24 + 10 * index)} for index, (name, control) in enumerate(rows)]


def frame(size, child, name="child"):
    return {"type": "panel", "size": size, "controls": [
        {"back": image(size, [0.3, 0.3, 0.3], layer=1)}, {name: child}]}


def anchored(source, target, value=None):
    extra = {} if value is None else {"use_anchored_offset": True, **bound("#anchored_offset_value_x", value)}
    return frame([100, 8], {**image([10, 8], [1, 0, 0]), "anchor_from": source, "anchor_to": target, **extra})


def bound(target, value):
    return {"property_bag": {"#v": value}, "bindings": [view("#v", target)]}


def clipped(value, source="#v"):
    return frame([80, 5], {**image([80, 5], texture="textures/blocks/emerald_block"), "clip_direction": "left",
                           "property_bag": {"#v": value}, "bindings": [view(source, "#clip_ratio")]})


def graphics():
    cells = [
        ("offset_right", anchored("top_right", "top_right", 0.1)), ("offset_left", anchored("top_left", "top_left", 0.1)),
        ("offset_mixed", anchored("top_right", "top_left", 0.1)), ("offset_mixed_plain", anchored("top_right", "top_left")),
        ("offset_bag", frame([100, 8], {**image([10, 8], [1, 0, 0]), "anchor_from": "top_left", "anchor_to": "top_left",
            "use_anchored_offset": True, "property_bag": {"#anchored_offset_value_x": 0.1}})),
        ("clip_below", clipped(-0.5)), ("clip_zero", clipped(0.0)), ("clip_half", clipped(0.5)),
        ("clip_one", clipped(1.0)), ("clip_above", clipped(1.5)),
        ("clip_margin_0", clipped(0.0, "(#v * .69 + .05)")), ("clip_margin_1", clipped(1.0, "(#v * .69 + .05)")),
    ]
    placed = [{name: at(control, 200, 24 + 11 * index)} for index, (name, control) in enumerate(cells)]
    sized = lambda bag: {**image([10, "100% - 4px"], [0, 0.4, 1]), **bag}
    placed += [
        {"size_plain": at(frame([60, 20], sized({})), 200, 160)},
        {"size_bound": at(frame([60, 20], sized(bound("#size_binding_x", 0.5))), 264, 160)},
    ]
    sliced = image([48, 48], texture="textures/cjh/slices", nineslice_size=[2, 4, 6, 8], base_size=[16, 16])
    placed += [
        {"slices": at(sliced, 320, 24)},
        {"slices_clipped": at({**sliced, "clip_direction": "left", "property_bag": {"#v": 0.5},
                               "bindings": [view("#v", "#clip_ratio")]}, 376, 24)},
    ]
    item = {"type": "custom", "renderer": "inventory_item_renderer", "size": [16, 16], "layer": 6}
    placed += [
        {"item_text": at({**item, "property_bag": {"#s": "x65536"},
                          "bindings": [view("((#s - 'x') * 1)", "#item_id_aux")]}, 320, 80)},
        {"item_number": at({**item, "property_bag": {"#item_id_aux": 65536}}, 340, 80)},
        {"texture_direct": at({**image([16, 16], texture="('textures/blocks/' + #tex)"),
                               "property_bag": {"#tex": "gold_block"}}, 360, 80)},
        {"texture_bound": at({**image([16, 16], texture="#texture"), "property_bag": {"#tex": "gold_block"},
                              "bindings": [view("('textures/blocks/' + #tex)", "#texture")]}, 380, 80)},
    ]
    placed += [
        {"bounce": at(frame([100, 8], at(image([10, 8], [1, 1, 0], anims=["@cjh.bounce_out"]), 0, 0)), 320, 104)},
        {"fader": at(image([10, 8], [0, 1, 0], alpha="@cjh.fade"), 320, 116)},
        {"fader_value": at(label(size=[120, 10], bindings=[sibling("fader", "('Z ' + #alpha)", "#text")]), 336, 116)},
        {"clipper": at({**image([80, 5], texture="textures/blocks/emerald_block"), "clip_direction": "left",
                        "clip_ratio": "@cjh.clip"}, 320, 130)},
        {"clipper_value": at(label(size=[120, 10], bindings=[sibling("clipper", "('Y ' + #clip_ratio)", "#text")]), 320, 138)},
        {"follower": at({**image([80, 5], texture="textures/blocks/gold_block"), "clip_direction": "left",
                         "bindings": [sibling("clipper", "#clip_ratio", "#clip_ratio")]}, 320, 150)},
        {"made": at({"type": "stack_panel", "size": [120, 8], "collection_name": "cjh_made",
                     "factory": {"name": "cjh_factory", "control_name": "cjh.made_item"},
                     "bindings": [TITLE, view("((not (#x = 'empty')) * 1)", "#collection_length")]}, 320, 162)},
        {"players": at({"type": "stack_panel", "orientation": "vertical", "size": [100, "100%c"],
                        "collection_name": "scoreboard_players",
                        "factory": {"name": "player_list_factory", "control_name": "cjh.player"},
                        "bindings": [{"binding_name": "#scoreboard_sidebar_size",
                                      "binding_name_override": "#collection_length"}]}, 200, 184)},
        {"player_count": at(label(size=[100, 10], bindings=[
            {"binding_name": "#scoreboard_sidebar_size", "binding_name_override": "#n"},
            view("('N ' + #n)", "#text")]), 320, 176)},
    ]
    return placed


def slide(duration, start, end, **extra):
    return {"anim_type": "offset", "easing": "linear", "duration": duration, "from": start, "to": end, **extra}


def screens():
    ramp = lambda kind, following, start=0, end=1: {"anim_type": kind, "easing": "linear", "duration": 4,
                                                    "from": start, "to": end, "next": f"@cjh.{following}"}
    dump(RP / "ui" / "cjh.json", {
        "namespace": "cjh",
        "bounce_out": slide(1, [0, 0], [90, 0], next="@cjh.bounce_back"),
        "bounce_back": slide(1, [90, 0], [0, 0], next="@cjh.bounce_out"),
        "travel": slide(8, [0, 0], [110, 0]),
        "fade": ramp("alpha", "unfade"), "unfade": ramp("alpha", "fade", 1, 0),
        "clip": ramp("clip", "unclip"), "unclip": ramp("clip", "clip", 1, 0),
        "made_item": {"type": "panel", "size": [120, 8], "controls": [
            {"box": at(image([10, 8], [1, 0, 1], anims=["@cjh.travel"]), 0, 0)}]},
        "player": label("#name", [{"binding_name": "#player_name_sidebar", "binding_name_override": "#name",
                                   "binding_type": "collection", "binding_collection_name": "scoreboard_players"}],
                        size=[100, 4], font_scale_factor=0.5),
        "bar": {"type": "panel", "size": [120, 30], "offset": [0, -40], "layer": 60, "$copy": "$actionbar_text", "controls": [
            {"value": at(label(property_bag={"#v": "$actionbar_text"}, bindings=[view("('B1 ' + #v)", "#text")]), 0, 0)},
            {"requires": at(label("$word", **{"$word|default": "B2 default", "variables": [
                {"requires": "($copy = 'cjh:go')", "$word": "B2 matched"}]}), 0, 10)},
            {"box": at(image([10, 8], [0, 1, 1], anims=["@cjh.travel"]), 0, 20)}]},
        "board": {"type": "panel", "size": ["100%", "100%"], "layer": 20, "controls": [
            {"shade": image(["100%", "100%"], [0, 0, 0], layer=0, alpha=0.8)}, *expressions(), *graphics()]},
    })
    dump(RP / "ui" / "_ui_defs.json", {"ui_defs": ["ui/cjh.json"]})
    dump(RP / "ui" / "_global_variables.json", {"$a_color_format": [1, 0, 1]})
    change = lambda operation, **extra: {"modifications": [{"array_name": "controls", "operation": operation, **extra}]}
    dump(RP / "ui" / "hud_screen.json", {"namespace": "hud",
        "root_panel": {"modifications": [
            {"array_name": "controls", "operation": "remove", "control_name": "sidebar"},
            {"array_name": "controls", "operation": "insert_front", "value": [{"cjh_board@cjh.board": {}}]}]},
        "hud_actionbar_text": change("insert_back", value=[{"cjh_bar@cjh.bar": {}}]),
        "hud_actionbar_text/actionbar_message": {"$copy": "$actionbar_text", "visible": "(($copy - 'cjh:') = $copy)"}})


def slices(x, y):
    if x < 2:
        return 255, 0, 0, 255
    if x >= 10:
        return 0, 0, 255, 255
    if y < 4:
        return 0, 255, 0, 255
    return (255, 255, 0, 255) if y >= 8 else (255, 255, 255, 255)


def manifests():
    header = {"description": "HUD expressions, layout, animation, and scoreboard", "version": VERSION,
              "min_engine_version": [1, 26, 70]}
    ids = ["b1f0c6d2-5e3a-4f7b-9a64-2c8d7e1f3b0%d" % index for index in range(1, 6)]
    dump(BP / "manifest.json", {"format_version": 2,
        "header": {"name": "Client HUD controls BP", "uuid": ids[0], **header},
        "modules": [{"type": "script", "language": "javascript", "uuid": ids[1], "entry": "scripts/main.js",
                     "version": VERSION}],
        "dependencies": [{"module_name": "@minecraft/server", "version": "2.12.0"},
                         {"uuid": ids[2], "version": VERSION}]})
    dump(RP / "manifest.json", {"format_version": 2,
        "header": {"name": "Client HUD controls RP", "uuid": ids[2], **header},
        "modules": [{"type": "resources", "uuid": ids[3], "version": VERSION}]})


png(RP / "textures" / "cjh" / "slices.png", 16, 16, slices)
screens()
manifests()
