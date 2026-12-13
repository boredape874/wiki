# gen.py <outdir> : generates packs ne (content tests N01-N18,N20), n19 (custom block placer), chk (block checker)
import json, os, shutil, sys
OUT = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
def W(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    json.dump(obj, open(path, "w"), indent=1)
def manifest(root, name, n, gametest):
    deps = [{"module_name": "@minecraft/server", "version": "2.12.0"}]
    if gametest: deps.append({"module_name": "@minecraft/server-gametest", "version": "1.0.0-beta"})
    W(f"{root}/manifest.json", {"format_version": 2,
      "header": {"name": name, "description": name, "uuid": f"cccccccc-0000-4000-8000-00000000000{n}", "version": [1, 0, 0], "min_engine_version": [1, 26, 70]},
      "modules": [{"type": "data", "uuid": f"cccccccc-0000-4000-8000-00000000010{n}", "version": [1, 0, 0]},
                  {"type": "script", "language": "javascript", "uuid": f"cccccccc-0000-4000-8000-00000000001{n}", "version": [1, 0, 0], "entry": "scripts/main.js"}],
      "dependencies": deps})
A = f"{OUT}/ne"; B = f"{OUT}/n19"; C = f"{OUT}/chk"
for r in (A, B, C): shutil.rmtree(r, ignore_errors=True)
manifest(A, "ne", 1, True); manifest(B, "n19", 2, False); manifest(C, "chk", 3, False)

items, blocks, ents, recipes = [], [], [], []
def item(name, comps, fmt="1.26.70", desc_extra=None, ident=None):
    ident = ident or "ne:" + name
    d = {"identifier": ident, "menu_category": {"category": "items"}}
    if desc_extra: d.update(desc_extra)
    items.append(ident)
    W(f"{A}/items/{name}.json", {"format_version": fmt, "minecraft:item": {"description": d, "components": comps}})
def block(name, comps, fmt="1.26.70", perms=None, ident=None):
    ident = ident or "ne:" + name
    blocks.append(ident)
    b = {"description": {"identifier": ident}, "components": comps}
    if perms: b["permutations"] = perms
    W(f"{A}/blocks/{name}.json", {"format_version": fmt, "minecraft:block": b})
BASE = {"minecraft:health": {"value": 20, "max": 20}, "minecraft:collision_box": {"width": 0.6, "height": 1.8}, "minecraft:persistent": {}}
def ent(name, comps, fmt="1.26.70", ident=None):
    ident = ident or "ne:" + name
    ents.append(ident)
    W(f"{A}/entities/{name}.json", {"format_version": fmt, "minecraft:entity": {"description": {"identifier": ident, "is_spawnable": True, "is_summonable": True}, "components": comps}})
def recipe(name, body_key, body, fmt, ident=None):
    ident = ident or "ne:" + name
    recipes.append(ident)
    body = dict(body); body["description"] = {"identifier": ident}
    W(f"{A}/recipes/{name}.json", {"format_version": fmt, body_key: body})

# N01
FOOD = {"nutrition": 2, "saturation_modifier": 0.3, "can_always_eat": True}
USE = {"use_duration": 0.1}
item("n01_chorus", {"minecraft:max_stack_size": 16, "minecraft:use_modifiers": USE, "minecraft:food": {**FOOD, "on_use_action": "chorus_teleport", "on_use_range": [8, 8, 8]}})
item("n01_ctl", {"minecraft:max_stack_size": 16, "minecraft:use_modifiers": USE, "minecraft:food": dict(FOOD)})
item("n01_cooldown", {"minecraft:max_stack_size": 16, "minecraft:use_modifiers": USE, "minecraft:food": {**FOOD, "cooldown_type": "chorusfruit", "cooldown_time": 20}})
item("n01_cooldown_chorus", {"minecraft:max_stack_size": 16, "minecraft:use_modifiers": USE, "minecraft:food": {**FOOD, "on_use_action": "chorus_teleport", "on_use_range": [8, 8, 8], "cooldown_type": "chorusfruit", "cooldown_time": 20}})
item("n01_str_low", {"minecraft:max_stack_size": 16, "minecraft:use_modifiers": USE, "minecraft:food": {"nutrition": 2, "saturation_modifier": "low", "can_always_eat": True}})
# N02
item("n02_both", {"minecraft:stacked_by_data": True, "minecraft:max_damage": 10})
item("n02_stack_only", {"minecraft:stacked_by_data": True})
item("n02_dur_stack", {"minecraft:stacked_by_data": True, "minecraft:durability": {"max_durability": 10}})
item("n02_dur_only", {"minecraft:durability": {"max_durability": 10}})
item("n02_ctl", {"minecraft:max_stack_size": 64})
# N03
block("n03_max16", {"minecraft:max_stack_size": 16})
block("n03_ctl", {})
# N04
for fmt in ["1.12", "1.20.0", "1.20.10", "1.26.70"]:
    k = fmt.replace(".", "")
    ing = {"1.12": "minecraft:dirt", "1.20.0": "minecraft:sand", "1.20.10": "minecraft:gravel", "1.26.70": "minecraft:clay"}[fmt]
    recipe(f"n04_{k}", "minecraft:recipe_shaped", {"tags": ["crafting_table"], "pattern": ["AA"], "key": {"A": {"item": ing}}, "result": {"item": "minecraft:stick", "count": 3}}, fmt)
recipe("n04_2670_unlock", "minecraft:recipe_shaped", {"tags": ["crafting_table"], "pattern": ["AA"], "key": {"A": {"item": "minecraft:stone"}}, "result": {"item": "minecraft:stick", "count": 4}, "unlock": [{"item": "minecraft:stone"}]}, "1.26.70")
# N05
recipe("n05_dur", "minecraft:recipe_shaped", {"tags": ["crafting_table"], "pattern": ["AB"], "key": {"A": {"item": "minecraft:iron_pickaxe", "durability": [1, 100]}, "B": {"item": "minecraft:stick"}}, "result": {"item": "minecraft:diamond_pickaxe", "durability": 50}, "unlock": [{"item": "minecraft:stick"}]}, "1.26.70")
recipe("n05_ctl", "minecraft:recipe_shaped", {"tags": ["crafting_table"], "pattern": ["AB"], "key": {"A": {"item": "minecraft:iron_axe"}, "B": {"item": "minecraft:stick"}}, "result": {"item": "minecraft:diamond_axe"}, "unlock": [{"item": "minecraft:stick"}]}, "1.26.70")
# N06 two files same identifier
for s, res in [("a", "minecraft:apple"), ("b", "minecraft:carrot")]:
    recipe(f"n06_{s}", "minecraft:recipe_shaped", {"tags": ["crafting_table"], "pattern": ["A"], "key": {"A": {"item": "minecraft:emerald"}}, "result": {"item": res}, "unlock": [{"item": "minecraft:emerald"}]}, "1.26.70", ident="ne:n06_dup")
# N07
recipe("n07_count2", "minecraft:recipe_shapeless", {"tags": ["stonecutter"], "ingredients": [{"item": "minecraft:cobblestone", "count": 2}], "result": {"item": "minecraft:stone_brick_slab", "count": 1}, "priority": 0, "unlock": [{"item": "minecraft:cobblestone"}]}, "1.26.70")
recipe("n07_count1", "minecraft:recipe_shapeless", {"tags": ["stonecutter"], "ingredients": [{"item": "minecraft:cobblestone"}], "result": {"item": "minecraft:stone_slab4", "count": 1}, "priority": 0, "unlock": [{"item": "minecraft:cobblestone"}]}, "1.26.70")
recipe("n07_count2_112", "minecraft:recipe_shapeless", {"tags": ["stonecutter"], "ingredients": [{"item": "minecraft:andesite", "count": 2}], "result": {"item": "minecraft:stone_brick_stairs", "count": 1}, "priority": 0}, "1.12")
# N08
for nm, base, add, fmt in [("n08_diamond", "minecraft:iron_sword", "minecraft:diamond", "1.20.10"), ("n08_ctl", "minecraft:golden_sword", "minecraft:netherite_ingot", "1.20.10"), ("n08_diamond_2670", "minecraft:stone_sword", "minecraft:diamond", "1.26.70")]:
    recipe(nm, "minecraft:recipe_smithing_transform", {"tags": ["smithing_table"], "template": "minecraft:netherite_upgrade_smithing_template", "base": base, "addition": add, "result": "minecraft:diamond_sword"}, fmt)
# N09
item("n09_nons", {"minecraft:max_stack_size": 64}, ident="caomei")
# N10
recipe("n10_nothing", "minecraft:recipe_shaped", {"tags": ["crafting_table"], "pattern": ["A"], "key": {"A": {"item": "minecraft:glowstone_dust"}}, "result": {"item": "ne:nothing"}, "unlock": [{"item": "minecraft:glowstone_dust"}]}, "1.26.70")
# N11
ent("n11_lookat", {**BASE, "minecraft:lookat": {"search_radius": 10, "set_target": True, "look_cooldown": 5.0, "filters": {"test": "is_family", "subject": "other", "value": "player"}}})
ent("n11_peek", {**BASE, "minecraft:behavior.peek": {"priority": 1}})
ent("n11_ctl", {**BASE})
for v in ["1.12.0", "1.16.0", "1.20.0", "1.21.0", "1.21.50", "1.21.100", "1.26.0", "1.26.30", "1.26.60"]:
    k = v.replace(".", "")
    ent(f"n11_lookat_{k}", {**BASE, "minecraft:lookat": {"search_radius": 10, "set_target": True, "look_cooldown": 5.0, "filters": {"test": "is_family", "subject": "other", "value": "player"}}}, v)
    ent(f"n11_peek_{k}", {**BASE, "minecraft:behavior.peek": {"priority": 1}}, v)
# N12
block("n12_pv", {"minecraft:geometry": "minecraft:geometry.full_block", "minecraft:material_instances": {"*": {"texture": "stone"}}, "minecraft:part_visibility": {"conditions": {"bone_a": "true", "bone_b": "false"}}})
block("n12_pv_perm", {"minecraft:geometry": "minecraft:geometry.full_block", "minecraft:material_instances": {"*": {"texture": "stone"}}},
      perms=[{"condition": "true", "components": {"minecraft:part_visibility": {"conditions": {"bone_a": "true"}}}}])
block("n12_pv_nogeo", {"minecraft:part_visibility": {"conditions": {"bone_a": "true"}}})
# N13
W(f"{A}/features/n13_hellcave.json", {"format_version": "1.13.0", "minecraft:hell_cave_carver_feature": {"description": {"identifier": "ne:n13_hellcave"}, "fill_with": "minecraft:air", "width_modifier": 1.0, "skip_carve_chance": 0}})
W(f"{A}/features/n13_ctl.json", {"format_version": "1.13.0", "minecraft:single_block_feature": {"description": {"identifier": "ne:n13_ctl"}, "places_block": "minecraft:gold_block", "enforce_placement_rules": False, "enforce_survivability_rules": False}})
# N14
W(f"{A}/features/n14_sb.json", {"format_version": "1.13.0", "minecraft:single_block_feature": {"description": {"identifier": "ne:n14_sb"}, "places_block": "minecraft:gold_block", "enforce_placement_rules": False, "enforce_survivability_rules": False}})
def frule(name, dist):
    W(f"{A}/feature_rules/{name}.json", {"format_version": "1.13.0", "minecraft:feature_rules": {"description": {"identifier": "ne:" + name, "places_feature": "ne:n14_sb"},
      "conditions": {"placement_pass": "surface_pass", "minecraft:biome_filter": [{"test": "has_biome_tag", "operator": "==", "value": "overworld"}]}, "distribution": dist}})
U = {"distribution": "uniform", "extent": [0, 16]}
frule("n14_ctl", {"iterations": 1, "coordinate_eval_order": "xzy", "x": U, "z": U, "y": "q.heightmap(v.worldx, v.worldz)"})
frule("n14_originx", {"iterations": 1, "coordinate_eval_order": "xzy", "x": {"distribution": "uniform", "extent": ["variable.originx", "variable.originx + 16"]}, "z": U, "y": "q.heightmap(v.worldx, v.worldz)"})
frule("n14_worldx", {"iterations": 1, "coordinate_eval_order": "xzy", "x": U, "z": U, "y": "variable.worldx * 0 + q.heightmap(v.worldx, v.worldz)"})
frule("n14_get_height_at", {"iterations": 1, "coordinate_eval_order": "xzy", "x": U, "z": U, "y": "query.get_height_at(v.worldx, v.worldz)"})
frule("n14_is_biome", {"iterations": "query.is_biome('plains') ? 1 : 0", "coordinate_eval_order": "xzy", "x": U, "z": U, "y": "q.heightmap(v.worldx, v.worldz)"})
# N13 rules referencing the features (features seem to be registered only when referenced)
def frule2(name, feat):
    W(f"{A}/feature_rules/{name}.json", {"format_version": "1.13.0", "minecraft:feature_rules": {"description": {"identifier": "ne:" + name, "places_feature": feat},
      "conditions": {"placement_pass": "surface_pass", "minecraft:biome_filter": [{"test": "has_biome_tag", "operator": "==", "value": "overworld"}]},
      "distribution": {"iterations": 1, "coordinate_eval_order": "xzy", "x": U, "z": U, "y": "q.heightmap(v.worldx, v.worldz)"}}})
frule2("n13_rule_hell", "ne:n13_hellcave")
frule2("n13_rule_ctl", "ne:n13_ctl")
frule2("n13_rule_unknown", "ne:n13_does_not_exist")
# N15 / N16
PH = {"minecraft:physics": {"has_gravity": False}}
ent("n15_veh", {**BASE, **PH, "minecraft:rideable": {"seat_count": 2, "family_types": ["ne_rider"], "seats": [{"position": [0, 1, 0]}, {"position": [0, 1, 1]}]}})
ent("n15_veh_max", {**BASE, **PH, "minecraft:rideable": {"seat_count": 2, "max_rider_count": 2, "family_types": ["ne_rider"], "seats": [{"position": [0, 1, 0]}, {"position": [0, 1, 1]}]}})
ent("n15_veh_sc3", {**BASE, **PH, "minecraft:rideable": {"seat_count": 3, "family_types": ["ne_rider"], "seats": [{"position": [0, 1, 0]}, {"position": [0, 1, 1]}, {"position": [0, 1, 2]}]}})
for v in ["1.16.0", "1.20.0"]:
    ent("n15_veh_max_" + v.replace(".", ""), {**BASE, **PH, "minecraft:rideable": {"seat_count": 2, "max_rider_count": 2, "family_types": ["ne_rider"], "seats": [{"position": [0, 1, 0]}, {"position": [0, 1, 1]}]}}, v)
ent("n15_rider", {**BASE, "minecraft:type_family": {"family": ["ne_rider"]}})
ent("n16_veh", {**BASE, **PH, "minecraft:rideable": {"seat_count": 2, "family_types": ["ne_rider"], "seats": [
    {"min_rider_count": 0, "max_rider_count": 1, "position": [0, 1, 0]},
    {"min_rider_count": 2, "max_rider_count": 2, "position": [0, 1, 1]},
    {"min_rider_count": 2, "max_rider_count": 2, "position": [0, 1, -1]}]}})
# N20
item("n20_customtips", {"minecraft:max_stack_size": 64, "netease:customtips": {"value": "hello"}})
item("n20_fuel", {"minecraft:max_stack_size": 64, "netease:fuel": {"duration": 10}})
item("n20_ctl", {"minecraft:max_stack_size": 64})
item("n20_cit", {"minecraft:max_stack_size": 1}, desc_extra={"custom_item_type": "weapon"})
block("n20_render_layer", {"netease:render_layer": {"value": "alpha"}})
block("n20_aabb", {"netease:aabb": {"collision": {"min": [0, 0, 0], "max": [1, 1, 1]}, "clip": {"min": [0, 0, 0], "max": [1, 1, 1]}}})
ent("n20_cet", {**BASE, "netease:custom_entity_type": {"value": "projectile"}})

# structure for gametest
os.makedirs(f"{A}/structures/a", exist_ok=True)
shutil.copy(f"{HERE}/src/empty.mcstructure", f"{A}/structures/a/empty.mcstructure")
os.makedirs(f"{A}/scripts", exist_ok=True)
open(f"{A}/scripts/ids.js", "w").write("export const IDS=%s;\n" % json.dumps({"items": items, "blocks": blocks, "ents": ents, "recipes": recipes}))
shutil.copy(f"{HERE}/src/main.js", f"{A}/scripts/main.js")

# N19 packs
W(f"{B}/blocks/persist.json", {"format_version": "1.26.70", "minecraft:block": {"description": {"identifier": "ne:persist"}, "components": {}}})
os.makedirs(f"{B}/scripts", exist_ok=True); os.makedirs(f"{C}/scripts", exist_ok=True)
shutil.copy(f"{HERE}/src/n19_place.js", f"{B}/scripts/main.js")
shutil.copy(f"{HERE}/src/n19_chk.js", f"{C}/scripts/main.js")
print("items", len(items), "blocks", len(blocks), "ents", len(ents), "recipes", len(recipes))
