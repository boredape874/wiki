"""Generate the manifests, server form screens, and block of the client form controls."""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent
BP, RP = ROOT / "bp", ROOT / "rp"
VERSION = [1, 0, 0]
BOARDS = ["exit", "slot", "enabled", "pick", "left", "both", "equal", "subtract", "filter", "custom"]


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf8", newline="\n")


def at(control, x, y):
    return {**control, "anchor_from": "top_left", "anchor_to": "top_left", "offset": [x, y]}


def view(source, target):
    return {"binding_type": "view", "source_property_name": source, "target_property_name": target}


def cell_binding(name, override):
    return {"binding_name": name, "binding_name_override": override, "binding_type": "collection",
            "binding_collection_name": "form_buttons"}


def label(text="#text", size=(120, 10), **extra):
    return {"type": "label", "text": text, "localize": False, "shadow": True, "layer": 5, "size": list(size), **extra}


DETAILS = {"binding_type": "collection_details", "binding_collection_name": "form_buttons"}
TEXT = cell_binding("#form_button_text", "#t")


def button(prefix, target="button.form_button_click", mappings=None, bindings=()):
    face = lambda color: {"type": "image", "texture": "textures/ui/White", "color": color, "size": ["100%", "100%"],
                          "controls": [{"name": label(bindings=[TEXT, view(f"('{prefix} ' + #t)", "#text")])}]}
    control = {"$pressed_button_name": target, "size": [130, 14], "layer": 3, "bindings": [DETAILS, *bindings],
               "controls": [{"default": face([0.2, 0.2, 0.2])}, {"hover": face([0.2, 0.4, 0.7])},
                            {"pressed": face([0.2, 0.7, 0.3])}]}
    if mappings:
        control["button_mappings"] = [
            {"from_button_id": source, "to_button_id": target, "mapping_type": kind} for source, kind in mappings]
    return control


def fixed(control, index):
    return {"type": "collection_panel", "collection_name": "form_buttons", "size": [130, 14],
            "controls": [{"cell" + control: {"collection_index": index}}]}


def stack(control):
    return {"type": "stack_panel", "orientation": "vertical", "size": [130, "100%c"], "collection_name": "form_buttons",
            "factory": {"name": "cfc_" + control, "control_name": "cfc." + control},
            "bindings": [{"binding_name": "#form_button_length", "binding_name_override": "#collection_length"}]}


def titled(expression):
    return [{"binding_name": "#title_text"}, view(expression, "#visible")]


def board(title, controls):
    back = {"type": "image", "texture": "textures/ui/Black", "size": ["100%", "100%"]}
    return {"type": "panel", "size": [320, 220], "layer": 50, "bindings": titled(f"(#title_text = '{title}')"),
            "controls": [{"back": back}, *controls]}


def picker(index):
    picked = label(size=[130, 10], bindings=[TEXT, view("('pick ' + #t)", "#text")])
    return {"type": "collection_panel", "collection_name": "form_buttons", "size": [130, 10],
            "controls": [{"cell": {**picked, **index}}]}


def custom_column(condition):
    return {"type": "stack_panel", "orientation": "vertical", "size": [150, "100%c"], "collection_name": "custom_form",
            "factory": {"name": "cfc_custom", "control_name": "cfc.custom_cell"}, "$shown": condition,
            "bindings": [{"binding_name": "#custom_form_length", "binding_name_override": "#collection_length"}]}


def screens():
    menu = [("button.menu_select", "pressed"), ("button.menu_ok", "focused")]
    dump(RP / "ui" / "cfc.json", {
        "namespace": "cfc",
        "left@common.button": button("L"),
        "right@common.button": button("R", bindings=[
            TEXT, view("(not ((#t - 'X') = #t))", "#visible")]),
        "equal@common.button": button("equal", bindings=[
            cell_binding("(#form_button_text = 'two')", "#visible")]),
        "subtract@common.button": button("subtract", bindings=[
            cell_binding("(not ((#form_button_text - 'X') = #form_button_text))", "#visible")]),
        "exit@common.button": button("exit", "button.menu_exit", menu),
        "slot@common.button": button("slot", mappings=[*menu, ("button.slot1", "global")]),
        "enabled@common.button": button("enabled", bindings=[TEXT, view("(#t = 'three X')", "#enabled")]),
        "disabled@common.button": button("disabled", bindings=[TEXT, view("(#t = 'never')", "#enabled")]),
        "exit_board": board("cfc:exit", [{"exit": at(fixed("@cfc.exit", 0), 10, 10)}]),
        "slot_board": board("cfc:slot", [{"slot": at(fixed("@cfc.slot", 2), 10, 10)}]),
        "enabled_board": board("cfc:enabled", [
            {"enabled": at(fixed("@cfc.enabled", 3), 10, 10)}, {"disabled": at(fixed("@cfc.disabled", 3), 160, 10)}]),
        "pick_board": board("cfc:pick", [
            {"pick_static": at(picker({"collection_index": 2}), 10, 10)},
            {"pick_property": at(picker({"$pick": "#pick", "property_bag": {"#pick": 2},
                                         "collection_index": "$pick"}), 160, 10)}]),
        "left_board": board("cfc:left", [{"left": at(stack("left"), 10, 10)}]),
        "both_board": board("cfc:both", [{"left": at(stack("left"), 10, 10)}, {"right": at(stack("right"), 160, 10)}]),
        "equal_board": board("cfc:equal", [
            {"two": at(fixed("@cfc.equal", 2), 10, 10)}, {"three": at(fixed("@cfc.equal", 3), 160, 10)}]),
        "subtract_board": board("cfc:subtract", [{"one": at(fixed("@cfc.subtract", 1), 10, 10)}]),
        "filtered@common.button": button("F", bindings=[TEXT,
            {**view("#item_name", "#query"), "source_control_name": "search_text"},
            view("((#query = '') or (not ((#t - #query) = #t)))", "#visible")]),
        "filter_board": board("cfc:filter", [
            {"search@common.text_edit_box": at({"$text_box_name": "#search", "$text_edit_text_control": "search_text", "max_length": 20, "size": [130, 16],
                "$text_edit_box_content_binding_type": "none"}, 10, 10)},
            {"cells": at(stack("filtered"), 10, 40)}]),
        "replaced": {"type": "panel", "size": ["100%", "100%"], "controls": [
            {"stock@server_form.custom_form": {}}, {"mark": at(label("replaced", layer=40), 4, 4)}]},
        "custom_cell": {"type": "panel", "size": [150, 24], "bindings": [
            {"binding_type": "collection_details", "binding_collection_name": "custom_form"}, view("$shown", "#visible")],
            "controls": [{"toggle@server_form.custom_toggle": {}}]},
        "custom_board": board("cfc:custom", [
            {"first": at(custom_column("(#collection_index < 2)"), 5, 5)},
            {"second": at(custom_column("(#collection_index > 1)"), 162, 5)},
            {"submit@common_buttons.light_text_button": at({"$pressed_button_name": "button.submit_custom_form",
                "$button_text": "submit", "size": [130, 20]}, 10, 190)}]),
    })
    dump(RP / "ui" / "_ui_defs.json", {"ui_defs": ["ui/cfc.json"]})
    hidden = {"bindings": titled("((#title_text - 'cfc:') = #title_text)")}
    dump(RP / "ui" / "server_form.json", {"namespace": "server_form", "long_form": hidden, "custom_form": hidden,
        "custom_input": {"$max_text_edit_length": 100000},
        "main_screen_content/server_form_factory": {"control_ids": {
            "long_form": "@server_form.long_form", "custom_form": "@cfc.replaced"}},
        "main_screen_content": {"modifications": [{"array_name": "controls", "operation": "insert_back", "value": [
            {f"cfc_{name}@cfc.{name}_board": {}} for name in BOARDS]}]}})


def packs():
    header = {"description": "Server form buttons, collections, and observables", "version": VERSION,
              "min_engine_version": [1, 26, 70]}
    ids = ["3c9e5a71-8d24-4b06-a7f3-91e0c4d6b82%d" % index for index in range(1, 6)]
    dump(BP / "manifest.json", {"format_version": 2,
        "header": {"name": "Client form controls BP", "uuid": ids[0], **header},
        "modules": [{"type": "data", "uuid": ids[1], "version": VERSION},
                    {"type": "script", "language": "javascript", "uuid": ids[2], "entry": "scripts/main.js",
                     "version": VERSION}],
        "dependencies": [{"module_name": "@minecraft/server", "version": "2.12.0"},
                         {"module_name": "@minecraft/server-ui", "version": "2.4.0"},
                         {"uuid": ids[3], "version": VERSION}]})
    dump(RP / "manifest.json", {"format_version": 2,
        "header": {"name": "Client form controls RP", "uuid": ids[3], **header},
        "modules": [{"type": "resources", "uuid": ids[4], "version": VERSION}]})
    dump(BP / "blocks" / "ask.json", {"format_version": "1.21.90", "minecraft:block": {
        "description": {"identifier": "cfc:ask"},
        "components": {"minecraft:geometry": "minecraft:geometry.full_block", "cfc:ask": {},
                       "minecraft:material_instances": {"*": {"texture": "gold_block"}}}}})


screens()
packs()
