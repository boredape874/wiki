"""Generate the manifests and screens of the client screen controls. usage: generate.py [vanilla|slow|zero]"""
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parent
BP, RP = ROOT / "bp", ROOT / "rp"
VERSION = [1, 0, 0]
TRANSITIONS = {"vanilla": None, "slow": 3, "zero": 0}


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf8", newline="\n")


def at(control, x, y):
    return {**control, "anchor_from": "top_left", "anchor_to": "top_left", "offset": [x, y]}


def view(source, target, **extra):
    return {"binding_type": "view", "source_property_name": source, "target_property_name": target, **extra}


def collected(collection, name, override, **extra):
    return {"binding_name": name, "binding_name_override": override, "binding_type": "collection",
            "binding_collection_name": collection, **extra}


def image(size, color, layer=2, **extra):
    return {"type": "image", "texture": "textures/ui/White", "size": size, "color": color, "layer": layer, **extra}


def label(bindings=(), text="#text", size=(200, 10), **extra):
    return {"type": "label", "text": text, "localize": False, "shadow": True, "layer": 5, "size": list(size),
            "bindings": list(bindings), **extra}


def insert(*controls):
    return {"modifications": [{"array_name": "controls", "operation": "insert_back", "value": list(controls)}]}


TITLE = {"binding_name": "#hud_title_text_string", "binding_name_override": "#x"}
FORM = "form_buttons"


def hud():
    prefix = "(('%.' + #i + 's') * #x)"
    missing = f"(not ({prefix} = #x) and ({prefix} = {prefix} - '|'))"
    ratio = "(#value * .001)"
    value = [view("(#x - 'bar:')", "#digits"), view("(#digits - 0)", "#value")]
    track = lambda control, *bindings: at({**control, "bindings": [TITLE, *value, *bindings]}, 0, 0)
    bar = {"type": "panel", "size": [300, 8], "bindings": [TITLE, view("(not ((#x - 'bar:') = #x))", "#visible")],
           "controls": [
               {"back": image([300, 8], [0, 1, 0], layer=1)},
               {"middle": track(image([100, 8], [1, 0, 0]), view(ratio, "#size_binding_x"))},
               {"cap": track({**image([10, 8], [0, 0, 1]), "use_anchored_offset": True},
                             view(ratio, "#anchored_offset_value_x"))}]}
    return {"type": "panel", "size": ["100%", "100%"], "layer": 20, "controls": [
        {"parser": at(label([TITLE, view("(0 * (#x = 'a'))", "#i"), view(f"(#i + 1 * {missing})", "#i"),
                             view(f"(#x - {prefix})", "#tail"), view("('P ' + #i + ' tail ' + #tail)", "#text")],
                            property_bag={"#i": 0, "#tail": ""}), 200, 16)},
        {"bar": at(bar, 100, 60)}]}


def length_row(source):
    dots = {"type": "stack_panel", "orientation": "horizontal", "size": ["100%c", 10], "collection_name": "cst_dots",
            "factory": {"name": "cst_dots", "control_name": "cst.dot"}, "bindings": source}
    return {"type": "panel", "size": [150, 12], "controls": [
        {"name": at(label([collected(FORM, "#form_button_text", "#t"), view("('n ' + #t)", "#text")], size=(40, 10)), 0, 0)},
        {"dots": at(dots, 40, 0)}]}


def rows(control, width):
    return {"type": "stack_panel", "orientation": "vertical", "size": [width, "100%c"], "collection_name": FORM,
            "factory": {"name": "cst_" + control, "control_name": "cst." + control},
            "bindings": [{"binding_name": "#form_button_length", "binding_name_override": "#collection_length"}]}


def board(title, *controls):
    return {"type": "panel", "size": [320, 220], "layer": 50,
            "bindings": [{"binding_name": "#title_text"}, view(f"(#title_text = '{title}')", "#visible")],
            "controls": [{"back": image(["100%", "100%"], [0, 0, 0], layer=0)}, *controls]}


def toggle_board():
    state = lambda target: view("#toggle_state", target, source_control_name="cst_switch", binding_condition="always")
    toggle = {"$toggle_name": "cst_switch", "toggle_name": "cst_switch", "size": [60, 16], "layer": 5,
              "$toggle_binding_type": "none", "$toggle_property_bag": {"#toggle_state": False},
              **{key: "on" for key in ("checked_control", "checked_hover_control", "checked_locked_control",
                                       "checked_locked_hover_control")},
              **{key: "off" for key in ("unchecked_control", "unchecked_hover_control", "unchecked_locked_control",
                                        "unchecked_locked_hover_control")},
              "controls": [{"on": image(["100%", "100%"], [0, 1, 0])}, {"off": image(["100%", "100%"], [0.5, 0.5, 0.5])}]}
    chosen = lambda condition: {**image([10, 10], [1, 1, 0]), "bindings": [state("#checked")],
                                "property_bag": {"#checked": False}, "$moves|default": [],
                                "variables": [{"requires": condition, "$moves": ["@cst.swing_out"]}], "anims": "$moves"}
    swinging = {**image([10, 10], [1, 0, 1]), "anims": ["@cst.swing_out"]}
    lane = lambda control, y: at({"type": "panel", "size": [100, 10], "controls": [{"square": at(control, 0, 0)}]}, 10, y)
    return board("cst:toggle",
                 {"cst_switch@common.toggle": at(toggle, 10, 10)},
                 {"by_property": lane(chosen("#checked"), 50)},
                 {"by_equality": lane(chosen("(#checked = true)"), 70)},
                 {"by_constant": lane(chosen(True), 90)},
                 {"by_visible": lane({**swinging, "bindings": [state("#visible")]}, 110)},
                 {"reader": at(label([state("#s"), view("('state ' + #s)", "#text")]), 100, 10)})


def scroll_board():
    content = {"type": "stack_panel", "orientation": "vertical", "size": ["100%", "100%c"], "controls": [
        {f"row{index}": label(text=f"row {index}", size=("100%", 10))} for index in range(60)]}
    bar = {"type": "panel", "size": [5, "100%"], "clips_children": True, "controls": [
        {"scroll_box@common.scroll_box": {"layer": 5}}, {"track@common.scrollbar_track": {"layer": 2}}]}
    parts = [{"bar_and_track": bar},
             {"background_and_viewport@common.scroll_background_and_viewport": {}}]
    left = {"controls": [{"stack_panel": {"type": "stack_panel", "orientation": "horizontal", "size": ["100%", "100%"],
                                          "controls": parts}}]}
    base = {"controls": [{"scroll_view@cst.left_view": {"allow_scroll_even_when_content_fits": True}}]}
    return {
        "left_view@common.scroll_view_control": left,
        "left_base@common.scrolling_panel_base": base,
        "left_panel@common.scrolling_panel": {"controls": [
            {"scroll_mouse@cst.left_base": {"size": "$scrolling_pane_size", "offset": "$scrolling_pane_offset"}}]},
        "lines": content,
        "scroll_board": board("cst:scroll",
                              {"reordered@cst.left_panel": at({"$scrolling_content": "cst.lines", "size": [130, 180]}, 10, 10)},
                              {"vanilla@common.scrolling_panel": at({"$scrolling_content": "cst.lines", "size": [130, 180]}, 170, 10)}),
    }


def screens(transition):
    swing = lambda start, end, following: {"anim_type": "offset", "easing": "linear", "duration": 1,
                                           "from": start, "to": end, "next": following}
    number = "#form_button_text"
    dump(RP / "ui" / "cst.json", {
        "namespace": "cst",
        "swing_out": swing([0, 0], [80, 0], "@cst.swing_back"), "swing_back": swing([80, 0], [0, 0], "@cst.swing_out"),
        "hud": hud(),
        "dot": {"type": "panel", "size": [12, 10], "controls": [{"dot": image([10, 8], [1, 1, 0])}]},
        "direct": length_row([collected(FORM, f"({number} - 0)", "#collection_length")]),
        "passed": length_row([collected(FORM, number, "#t"), view("(#t - 0)", "#collection_length")]),
        "length_board": board("cst:length", {"direct": at(rows("direct", 150), 5, 10)},
                              {"passed": at(rows("passed", 150), 160, 10)}),
        "toggle_board": toggle_board(),
        **scroll_board(),
    })
    dump(RP / "ui" / "_ui_defs.json", {"ui_defs": ["ui/cst.json"]})
    notice = {**image(["100%", "100%sm"], [1, 0, 0], layer=1), "anchor_from": "top_left", "anchor_to": "top_left",
              "bindings": [view("(not ((('@' + #text) - '[!]') = ('@' + #text)))", "#visible")]}
    dump(RP / "ui" / "hud_screen.json", {
        "namespace": "hud",
        "root_panel": insert({"cst_hud@cst.hud": {}}),
        "chat_grid_item/chat_background": {"bindings": [view("((('@' + #text) - '@cst:') = ('@' + #text))", "#visible")],
                                           **insert({"cst_notice": notice})}})
    name = "('%.30s' * #h)"
    hover = [collected("$item_collection_name", "#hover_text", "#h")]
    dump(RP / "ui" / "ui_common.json", {
        "namespace": "common",
        "highlight_slot_panel/highlight": insert(
            {"cst_name": label([*hover, view(f"('N[' + {name} + ']')", "#text")], layer=40, offset=[40, -20])},
            {"cst_lore": label([*hover, view(f"(#h - {name})", "#rest"), view("('L[' + #rest + ']')", "#text")], layer=40, offset=[40, 10], size=(200, 30))})})
    dump(RP / "ui" / "pause_screen.json", {"namespace": "pause",
                                           "settings_button": {"$pressed_button_name": "button.menu_continue"}})
    hidden = {"bindings": [{"binding_name": "#title_text"}, view("((#title_text - 'cst:') = #title_text)", "#visible")]}
    speed = TRANSITIONS[transition]
    dump(RP / "ui" / "server_form.json", {
        "namespace": "server_form", "long_form": hidden,
        **({"third_party_server_screen": {"$transition_time_push": speed, "$transition_time_pop": speed}} if speed is not None else {}),
        "main_screen_content": insert(*[{f"cst_{kind}@cst.{kind}_board": {}} for kind in ("length", "toggle", "scroll")])})


def manifests():
    header = {"description": "Chat, tooltip, scroll, transition, and title controls", "version": VERSION,
              "min_engine_version": [1, 26, 70]}
    ids = ["5d0a7c3e-92b4-4e18-8f6d-1b7c9a2e4f0%d" % index for index in range(1, 5)]
    dump(BP / "manifest.json", {"format_version": 2,
        "header": {"name": "Client screen controls BP", "uuid": ids[0], **header},
        "modules": [{"type": "script", "language": "javascript", "uuid": ids[1], "entry": "scripts/main.js",
                     "version": VERSION}],
        "dependencies": [{"module_name": "@minecraft/server", "version": "2.12.0"},
                         {"module_name": "@minecraft/server-ui", "version": "2.4.0"},
                         {"uuid": ids[2], "version": VERSION}]})
    dump(RP / "manifest.json", {"format_version": 2,
        "header": {"name": "Client screen controls RP", "uuid": ids[2], **header},
        "modules": [{"type": "resources", "uuid": ids[3], "version": VERSION}]})


screens(sys.argv[1] if len(sys.argv) > 1 else "vanilla")
manifests()
