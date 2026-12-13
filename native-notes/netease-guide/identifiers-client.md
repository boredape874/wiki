# 넷이즈 식별자의 클라이언트 존재 여부

`identifiers.md`의 식별자를 Windows 클라이언트 `Minecraft.Windows.exe` 1.26.65와 1.26.70.3에서 찾은 결과다. 표의 값은 다음과 같다.

- 문자열: 식별자 전체가 독립된 문자열로 있다.
- 낱말: 더 긴 문자열 안에 독립된 낱말로 있다.
- 부분: 더 긴 문자열의 일부로만 있다. 같은 기능이라는 뜻은 아니다.
- 즉시값: 문자열로는 없고, 코드가 상수로 나눠 담은 것으로 보이는 자리를 찾았다(추정, 앞 8바이트와 끝 4바이트만 맞춰 보았다).
- 짧음: 8자 미만이라 상수로 나뉘면 찾지 못한다. 없다고 볼 수 없다.
- 없음: 위 방법으로 찾지 못했다.

있다는 것은 글자가 있다는 뜻이고, 넷이즈 문서가 설명하는 뜻으로 쓰인다는 뜻은 아니다. 쓰임을 확인한 항목은 `results-reverse.md`에 있다.

## 클라이언트에 있는 것 (264개)

| 식별자 | BDS 1.26.70.3 | 1.26.65 | 1.26.70.3 |
|---|---|---|---|
| `#animation_to_play` | 없음 | 문자열 | 문자열 |
| `#animation_to_play_when_done` | 없음 | 문자열 | 문자열 |
| `#armor_trim_pattern` | 없음 | 문자열 | 문자열 |
| `#banner_colors` | 없음 | 문자열 | 문자열 |
| `#banner_patterns` | 없음 | 문자열 | 문자열 |
| `#custom_rot_y` | 없음 | 문자열 | 문자열 |
| `#decorated_pot_sherds` | 없음 | 문자열 | 문자열 |
| `#disable_head_follow_mouse` | 없음 | 문자열 | 문자열 |
| `#fade_in_icon_time_seconds` | 없음 | 문자열 | 문자열 |
| `#force_dirty_animation` | 없음 | 문자열 | 문자열 |
| `#force_skin_update` | 없음 | 문자열 | 없음 |
| `#gesture_delta_source` | 없음 | 문자열 | 문자열 |
| `#gesture_mouse_delta_x` | 없음 | 문자열 | 문자열 |
| `#gesture_mouse_delta_y` | 없음 | 문자열 | 문자열 |
| `#gif_path` | 없음 | 문자열 | 문자열 |
| `#item_lodestone_tracking_handle` | 없음 | 문자열 | 문자열 |
| `#look_at_cursor` | 없음 | 문자열 | 문자열 |
| `#pack_id` | 없음 | 문자열 | 문자열 |
| `#pause_gif` | 없음 | 문자열 | 문자열 |
| `#playername` | 없음 | 문자열 | 문자열 |
| `#qr_code_content` | 없음 | 문자열 | 문자열 |
| `#scroll_button_release` | 없음 | 문자열 | 문자열 |
| `#serialized_actor_pose` | 없음 | 문자열 | 문자열 |
| `#set_target_rotation` | 없음 | 문자열 | 문자열 |
| `#shield_base_color` | 없음 | 문자열 | 문자열 |
| `#shield_is_active` | 없음 | 문자열 | 문자열 |
| `#should_show_bundle_open_back` | 없음 | 문자열 | 문자열 |
| `#should_show_bundle_open_front` | 없음 | 문자열 | 문자열 |
| `#skin_idx` | 없음 | 문자열 | 문자열 |
| `#sound_to_play` | 없음 | 문자열 | 문자열 |
| `#uv_offset_x` | 없음 | 문자열 | 문자열 |
| `#x_padding` | 없음 | 문자열 | 문자열 |
| `#y_padding` | 없음 | 문자열 | 문자열 |
| `.dt` | 없음 | 문자열 | 문자열 |
| `.mcs` | 부분 | 부분 | 부분 |
| `.mcstructure` | 있음 | 문자열 | 문자열 |
| `14-` | 부분 | 문자열 | 부분 |
| `15-` | 부분 | 문자열 | 부분 |
| `20-` | 부분 | 부분 | 문자열 |
| `2~9` | 없음 | 문자열 | 문자열 |
| `80-` | 부분 | 부분 | 부분 |
| `:bow` | 부분 | 부분 | 부분 |
| `Blending` | 부분 | 부분 | 부분 |
| `MC_SERVER` | 있음 | 문자열 | 문자열 |
| `Parts` | 부분 | 부분 | 부분 |
| `Presets` | 있음 | 낱말 | 낱말 |
| `SKY_COLOR` | 없음 | 문자열 | 문자열 |
| `TEXTURE_2` | 없음 | 부분 | 부분 |
| `Wireframe` | 부분 | 낱말 | 낱말 |
| `addition` | 있음 | 낱말 | 낱말 |
| `all` | 부분 | 문자열 | 낱말 |
| `alpha` | 있음 | 낱말 | 낱말 |
| `armor_head` | 있음 | 낱말 | 낱말 |
| `atlas_tile` | 없음 | 문자열 | 문자열 |
| `base_block` | 있음 | 문자열 | 문자열 |
| `basic_render_parameters` | 있음 | 낱말 | 낱말 |
| `bezier` | 부분 | 낱말 | 문자열 |
| `bezier_chain` | 부분 | 부분 | 낱말 |
| `blend` | 있음 | 낱말 | 낱말 |
| `blend_frames` | 없음 | 문자열 | 문자열 |
| `block` | 있음 | 문자열 | 문자열 |
| `block_light_absorption` | 부분 | 낱말 | 낱말 |
| `block_light_emission` | 부분 | 낱말 | 낱말 |
| `block_state` | 있음 | 낱말 | 낱말 |
| `blocks.json` | 있음 | 문자열 | 문자열 |
| `brush` | 있음 | 낱말 | 낱말 |
| `button.controller_select` | 없음 | 문자열 | 문자열 |
| `button.menu_autocomplete` | 없음 | 문자열 | 문자열 |
| `can_destroy` | 부분 | 낱말 | 낱말 |
| `can_place_on` | 있음 | 낱말 | 낱말 |
| `carrot_stick` | 있음 | 낱말 | 낱말 |
| `category` | 있음 | 문자열 | 문자열 |
| `catmull_rom` | 없음 | 없음 | 문자열 |
| `client_entity` | 없음 | 낱말 | 낱말 |
| `clip_state_change_event` | 없음 | 문자열 | 문자열 |
| `collection_name` | 없음 | 낱말 | 낱말 |
| `collision_box` | 있음 | 낱말 | 낱말 |
| `color` | 있음 | 문자열 | 문자열 |
| `connection` | 있음 | 낱말 | 낱말 |
| `container_size` | 없음 | 낱말 | 낱말 |
| `cooldown_time` | 있음 | 낱말 | 낱말 |
| `cooldown_type` | 있음 | 문자열 | 문자열 |
| `cosmetic_head` | 있음 | 낱말 | 낱말 |
| `cost` | 있음 | 낱말 | 문자열 |
| `crafting_table` | 있음 | 낱말 | 낱말 |
| `crafting_tags` | 있음 | 문자열 | 문자열 |
| `custom_description` | 있음 | 문자열 | 문자열 |
| `default` | 있음 | 문자열 | 문자열 |
| `deferred` | 부분 | 낱말 | 낱말 |
| `delay` | 있음 | 낱말 | 낱말 |
| `description` | 있음 | 문자열 | 낱말 |
| `destroy_time` | 있음 | 낱말 | 낱말 |
| `destructible_by_explosion` | 부분 | 낱말 | 낱말 |
| `digger` | 부분 | 낱말 | 낱말 |
| `direction` | 있음 | 낱말 | 낱말 |
| `docs/` | 부분 | 부분 | 부분 |
| `double_pressed` | 없음 | 즉시값 | 즉시값 |
| `down` | 있음 | 문자열 | 문자열 |
| `dropdown` | 있음 | 낱말 | 낱말 |
| `durability` | 있음 | 낱말 | 낱말 |
| `effects` | 있음 | 낱말 | 낱말 |
| `electron_count` | 없음 | 문자열 | 문자열 |
| `enable` | 부분 | 낱말 | 낱말 |
| `event_name` | 있음 | 문자열 | 문자열 |
| `explosion_resistance` | 있음 | 낱말 | 낱말 |
| `face_camera` | 없음 | 부분 | 부분 |
| `facing_direction` | 있음 | 낱말 | 낱말 |
| `falling_block` | 있음 | 문자열 | 문자열 |
| `fill_block` | 있음 | 없음 | 문자열 |
| `flipbook_texture` | 부분 | 문자열 | 문자열 |
| `flying_item_count` | 없음 | 문자열 | 문자열 |
| `flying_item_destination_position_x` | 없음 | 문자열 | 문자열 |
| `flying_item_destination_scale` | 없음 | 문자열 | 문자열 |
| `flying_item_id_aux` | 없음 | 문자열 | 문자열 |
| `flying_item_origin_position_x` | 없음 | 문자열 | 문자열 |
| `flying_item_origin_scale` | 없음 | 문자열 | 문자열 |
| `flying_item_user_data` | 없음 | 문자열 | 문자열 |
| `foil` | 있음 | 문자열 | 문자열 |
| `fps` | 부분 | 문자열 | 문자열 |
| `frequency` | 있음 | 낱말 | 낱말 |
| `g_armor` | 있음 | 낱말 | 낱말 |
| `grid_rescaling_type` | 없음 | 문자열 | 문자열 |
| `hand_equipped` | 있음 | 문자열 | 문자열 |
| `highp` | 없음 | 낱말 | 낱말 |
| `horizontal_range` | 있음 | 문자열 | 문자열 |
| `hover_text_color` | 있음 | 문자열 | 문자열 |
| `hurt_entity` | 부분 | 부분 | 부분 |
| `identifier` | 있음 | 낱말 | 낱말 |
| `ignore_lighting` | 없음 | 문자열 | 문자열 |
| `incompatible` | 부분 | 낱말 | 낱말 |
| `increment` | 부분 | 낱말 | 낱말 |
| `independent` | 부분 | 낱말 | 낱말 |
| `inflate` | 부분 | 낱말 | 낱말 |
| `init_model` | 없음 | 문자열 | 문자열 |
| `interval` | 있음 | 문자열 | 낱말 |
| `is_durability` | 없음 | 문자열 | 문자열 |
| `is_pickaxe` | 부분 | 낱말 | 낱말 |
| `is_storage_bar` | 없음 | 문자열 | 문자열 |
| `isotropic` | 있음 | 낱말 | 낱말 |
| `itemGroup.name.planks` | 있음 | 문자열 | 문자열 |
| `item_texture` | 없음 | 낱말 | 낱말 |
| `item_texture.json` | 없음 | 부분 | 부분 |
| `joystick` | 없음 | 부분 | 부분 |
| `layer` | 있음 | 문자열 | 문자열 |
| `layout` | 있음 | 낱말 | 낱말 |
| `level` | 있음 | 낱말 | 낱말 |
| `light_dampening` | 있음 | 낱말 | 낱말 |
| `light_emission` | 있음 | 낱말 | 낱말 |
| `linear` | 있음 | 낱말 | 낱말 |
| `liquid` | 있음 | 낱말 | 낱말 |
| `liquid_detection` | 있음 | 낱말 | 낱말 |
| `lock_in_inventory` | 있음 | 문자열 | 문자열 |
| `lock_in_slot` | 있음 | 즉시값 | 즉시값 |
| `loop` | 있음 | 문자열 | 문자열 |
| `lowp` | 부분 | 낱말 | 낱말 |
| `material` | 있음 | 낱말 | 낱말 |
| `material.bin` | 없음 | 부분 | 부분 |
| `materials/common.json` | 없음 | 문자열 | 문자열 |
| `max_damage` | 있음 | 낱말 | 낱말 |
| `max_delay` | 부분 | 문자열 | 문자열 |
| `max_depth` | 있음 | 문자열 | 문자열 |
| `max_distance` | 있음 | 부분 | 부분 |
| `max_level` | 없음 | 부분 | 부분 |
| `max_stack_size` | 있음 | 문자열 | 문자열 |
| `mediump` | 없음 | 낱말 | 낱말 |
| `menu_category` | 있음 | 문자열 | 문자열 |
| `min_delay` | 부분 | 문자열 | 문자열 |
| `min_distance` | 있음 | 문자열 | 문자열 |
| `minecraft:crafting_table` | 있음 | 문자열 | 문자열 |
| `minecraft:display_name` | 있음 | 문자열 | 문자열 |
| `minecraft:effect` | 부분 | 부분 | 부분 |
| `minecraft:food` | 있음 | 문자열 | 문자열 |
| `minecraft:friction` | 있음 | 문자열 | 문자열 |
| `minecraft:geometry` | 있음 | 문자열 | 문자열 |
| `minecraft:geometry.cross` | 있음 | 문자열 | 문자열 |
| `minecraft:icon` | 있음 | 문자열 | 문자열 |
| `minecraft:item_lock` | 있음 | 문자열 | 문자열 |
| `minecraft:keep_on_death` | 있음 | 문자열 | 문자열 |
| `minecraft:loot` | 있음 | 문자열 | 문자열 |
| `minecraft:map_color` | 있음 | 문자열 | 문자열 |
| `minecraft:max_damage` | 있음 | 문자열 | 문자열 |
| `minecraft:max_stack_size` | 있음 | 문자열 | 문자열 |
| `minecraft:particle_color` | 없음 | 즉시값 | 없음 |
| `minecraft:planks` | 있음 | 문자열 | 문자열 |
| `minecraft:stacked_by_data` | 있음 | 문자열 | 문자열 |
| `minecraft:use_animation` | 있음 | 문자열 | 문자열 |
| `minecraft:use_duration` | 있음 | 문자열 | 문자열 |
| `mob_effects` | 있음 | 문자열 | 문자열 |
| `mob_spawner` | 있음 | 낱말 | 낱말 |
| `models/mobs.json` | 없음 | 문자열 | 문자열 |
| `movable` | 부분 | 낱말 | 낱말 |
| `music_definitions.json` | 없음 | 부분 | 부분 |
| `mute` | 있음 | 문자열 | 문자열 |
| `nether` | 있음 | 낱말 | 낱말 |
| `neutron_count` | 없음 | 문자열 | 문자열 |
| `nineslice` | 없음 | 부분 | 부분 |
| `onStepOn` | 있음 | 문자열 | 문자열 |
| `on_step_off` | 부분 | 낱말 | 낱말 |
| `on_step_on` | 부분 | 낱말 | 낱말 |
| `on_use_action` | 있음 | 문자열 | 문자열 |
| `on_use_range` | 있음 | 문자열 | 문자열 |
| `overworld` | 있음 | 낱말 | 낱말 |
| `parent_setup` | 없음 | 문자열 | 문자열 |
| `particleeffect` | 없음 | 즉시값 | 없음 |
| `particlesize` | 부분 | 낱말 | 낱말 |
| `path` | 있음 | 문자열 | 문자열 |
| `permission_level` | 있음 | 부분 | 부분 |
| `piglin_loved` | 부분 | 낱말 | 낱말 |
| `placement_filter` | 있음 | 낱말 | 낱말 |
| `portal` | 있음 | 낱말 | 낱말 |
| `pos` | 부분 | 문자열 | 문자열 |
| `priority` | 있음 | 문자열 | 문자열 |
| `proton_count` | 없음 | 문자열 | 문자열 |
| `query.item_remaining_use_duration` | 있음 | 문자열 | 문자열 |
| `random_offset` | 있음 | 낱말 | 낱말 |
| `relative` | 부분 | 낱말 | 낱말 |
| `remove_effects` | 있음 | 문자열 | 문자열 |
| `root` | 있음 | 문자열 | 문자열 |
| `rot` | 부분 | 낱말 | 문자열 |
| `rotate_mode` | 없음 | 문자열 | 문자열 |
| `rotation` | 있음 | 낱말 | 낱말 |
| `round_value` | 없음 | 문자열 | 문자열 |
| `saturation_modifier` | 있음 | 문자열 | 문자열 |
| `scale` | 있음 | 문자열 | 낱말 |
| `screen_name` | 없음 | 낱말 | 낱말 |
| `seconds_to_destroy` | 있음 | 문자열 | 문자열 |
| `selection_box` | 있음 | 낱말 | 낱말 |
| `send_event` | 부분 | 낱말 | 낱말 |
| `shield` | 있음 | 낱말 | 낱말 |
| `shooter` | 부분 | 낱말 | 낱말 |
| `shuffle` | 없음 | 부분 | 부분 |
| `size` | 있음 | 문자열 | 문자열 |
| `slime` | 있음 | 낱말 | 낱말 |
| `smithing_transform` | 부분 | 부분 | 부분 |
| `sound_definitions.json` | 부분 | 부분 | 부분 |
| `sounds/sound_definitions.json` | 있음 | 문자열 | 문자열 |
| `spread_fire` | 있음 | 문자열 | 문자열 |
| `stream` | 있음 | 문자열 | 낱말 |
| `strength` | 있음 | 낱말 | 낱말 |
| `structure_name` | 있음 | 즉시값 | 문자열 |
| `tag` | 부분 | 문자열 | 문자열 |
| `tags` | 있음 | 문자열 | 문자열 |
| `template` | 있음 | 문자열 | 문자열 |
| `terrain_texture.json` | 있음 | 부분 | 부분 |
| `text_tts` | 없음 | 낱말 | 낱말 |
| `texture` | 있음 | 문자열 | 문자열 |
| `textures` | 있음 | 문자열 | 문자열 |
| `the end` | 있음 | 부분 | 부분 |
| `thickness` | 있음 | 낱말 | 낱말 |
| `tick` | 있음 | 문자열 | 문자열 |
| `ticks_per_frame` | 없음 | 문자열 | 문자열 |
| `trail` | 부분 | 낱말 | 낱말 |
| `type` | 있음 | 문자열 | 문자열 |
| `ui/_ui_defs.json` | 없음 | 문자열 | 문자열 |
| `unlock` | 있음 | 낱말 | 낱말 |
| `use_duration` | 있음 | 문자열 | 문자열 |
| `use_live_animation` | 없음 | 문자열 | 문자열 |
| `velocity` | 있음 | 낱말 | 낱말 |
| `vibration_damper` | 부분 | 낱말 | 낱말 |
| `volume` | 있음 | 낱말 | 낱말 |
| `water_fog_distance` | 없음 | 문자열 | 문자열 |
| `water_splash` | 부분 | 부분 | 부분 |
| `water_surface_transparency` | 없음 | 문자열 | 문자열 |
| `wooden_tier` | 부분 | 낱말 | 낱말 |

## 짧아서 가리지 못한 것 (36개)

- `%모듈.메서드`
- `.mdl`
- `.mep`
- `0-配置.md`
- `04-...`
- `1.12.0`
- `2-...`
- `2-功能.md`
- `21-...`
- `3-...`
- `4-...`
- `6-...`
- `:550`
- `Galaxy`
- `SetAttr`
- `combox`
- `dm<id>`
- `dy_load`
- `maxnum`
- `mod_log`
- `node_ID`
- `ns:name`
- `prewarm`
- `step()`
- `texmode`
- `textile`
- `up`
- `use_ao`
- `uv`
- `x_scope`
- `z_scope`
- `{value}`
- `{코드}`
- `代码优化.md`
- `内存优化.md`
- `覆盖模板数据`

## 두 클라이언트에 모두 없는 것 (609개)

- `base_block: netease_container`
- `collection_name: netease_container`
- `mc-netease-sdk`
- `mod_resource/models/netease_models.json`
- `models/netease_block/*.json`
- `models/netease_micro_block`
- `netease:`
- `netease:aabb`
- `netease:acacia_boat`
- `netease:allow_offhand`
- `netease:armor`
- `netease:ban_bandwidth_optimization`
- `netease:ban_vanilla_feature`
- `netease:ban_vanilla_mansion`
- `netease:ban_vanilla_mineshaft`
- `netease:ban_vanilla_monument`
- `netease:ban_vanilla_pillageroutpost`
- `netease:ban_vanilla_ruinedportal`
- `netease:ban_vanilla_ruins`
- `netease:ban_vanilla_shipwreck`
- `netease:ban_vanilla_stronghold`
- `netease:ban_vanilla_structure`
- `netease:ban_vanilla_temple`
- `netease:ban_vanilla_village`
- `netease:biome_source`
- `netease:block_animate_random_tick`
- `netease:block_chest`
- `netease:block_container`
- `netease:block_crafting_table`
- `netease:block_entity`
- `netease:block_geometry`
- `netease:block_properties`
- `netease:block_properties.properties`
- `netease:block_random_offset`
- `netease:bucket`
- `netease:can_built_over`
- `netease:centerPool`
- `netease:compostable`
- `netease:connection`
- `netease:cooldown`
- `netease:custom_entity_type`
- `netease:custom_tips`
- `netease:customtips`
- `netease:dimension_info`
- `netease:dimension_type`
- `netease:egg`
- `netease:enchant`
- `netease:enchant_material`
- `netease:face_directional`
- `netease:fall`
- `netease:fire_resistant`
- `netease:fishing_hook`
- `netease:frame_anim_in_scene`
- `netease:frame_animation`
- `netease:fuel`
- `netease:generator_flat`
- `netease:generator_legacy`
- `netease:generator_noise`
- `netease:house_t_center`
- `netease:initial_user_data`
- `netease:large_feature_pool`
- `netease:large_feature_rules`
- `netease:large_feature_test`
- `netease:liquid`
- `netease:listen_block_remove`
- `netease:may_place_on`
- `netease:micro_block`
- `netease:mob_spawner`
- `netease:neighborchanged_sendto_script`
- `netease:no_crop_face_block`
- `netease:no_spawn_end_dragon`
- `netease:on_after_fall_on`
- `netease:on_before_fall_on`
- `netease:on_entity_inside`
- `netease:on_stand_on`
- `netease:on_step_off`
- `netease:on_step_on`
- `netease:overworld_surface`
- `netease:particle_appearance_FBX`
- `netease:pathable`
- `netease:pick_up`
- `netease:portal`
- `netease:projectile`
- `netease:random_tick`
- `netease:redstone`
- `netease:redstone_property`
- `netease:render_layer`
- `netease:render_offsets`
- `netease:shield`
- `netease:show_in_hand`
- `netease:snow_recover_able`
- `netease:solid`
- `netease:spawn_biomes`
- `netease:squirrel`
- `netease:structure_feature`
- `netease:tier`
- `netease:transform`
- `netease:water_destory`
- `netease:water_flow_source`
- `netease:water_only`
- `netease:water_source`
- `netease:weapon`
- `netease:weapon/armor/shield/bucket/egg/fishing_hook/projectile/...`
- `netease_biomes`
- `netease_block`
- `netease_blocks`
- `netease_commands`
- `netease_commands/*.json`
- `netease_container`
- `netease_dimension`
- `netease_drawline_example`
- `netease_editor_root_panel`
- `netease_editor_template_image`
- `netease_editor_template_namespace`
- `netease_effects`
- `netease_effects/*.json`
- `netease_enchants`
- `netease_enchants/*.json`
- `netease_entity_alphablend_metallic`
- `netease_entity_alphablend_outline`
- `netease_entity_alphablend_unlit`
- `netease_entity_alphatest_metallic`
- `netease_entity_alphatest_outline`
- `netease_entity_alphatest_outline_base`
- `netease_entity_alphatest_unlit`
- `netease_entity_emissive_alpha_outline_base`
- `netease_entity_metallic`
- `netease_entity_outline`
- `netease_entity_unlit`
- `netease_feature_rules`
- `netease_features`
- `netease_frame_effects`
- `netease_group`
- `netease_group/*.json`
- `netease_items`
- `netease_items_beh`
- `netease_items_res`
- `netease_large_feature`
- `netease_large_feature_pools`
- `netease_large_feature_rules`
- `netease_micro_block`
- `netease_micro_blocks`
- `netease_mini_map`
- `netease_model`
- `netease_model: "<ns>:web_preset"`
- `netease_models.json`
- `netease_override_persona`
- `netease_paper_doll`
- `netease_paper_doll_renderer`
- `netease_particle_effects`
- `netease_recipes`
- `netease_require`
- `netease_require.json`
- `netease_tab`
- `netease_tab/*.json`
- `netease_to_button_id`
- `netease_tts_text_value`
- `netease_ui_container`
- `paper-doll-and-netease.mdx`
- `rendering/paper-doll-and-netease.mdx`
- `textures/netease/common/image/default`
- `"materialname": {"value": "..."}`
- `#StackGridItemsCount`
- `#item_micro_item_value`
- `#item_mod_extend_value`
- `#item_mod_id`
- `#item_mod_item_id`
- `#item_mod_value`
- `#player_uuid`
- `$enable_live_update`
- `$face_icon_bg_color`
- `$face_icon_size`
- `$highest_y`
- `$live_update_interval`
- `$rich_panel_bg`
- `$rich_panel_color`
- `$rich_panel_font_scale_factor`
- `$rich_panel_font_size`
- `$rich_panel_nineslice_size`
- `$slider_tts_text_value`
- `$use_default_face_icon`
- `%fpsBattle.click`
- `.db/presets.json`
- `.geo.json`
- `.obj/.fbx/.3ds/.ply/.stl`
- `/setblock`
- `0-自定义方块概述.md`
- `01-原版模型制作指南.md`
- `04-骨骼模型的使用.md`
- `05-原版模型的使用.md`
- `1-JSON组件.md`
- `1-自定义基础物品.md`
- `1-自定义物品/1-自定义基础物品.md`
- `10-微缩方块.md`
- `10-模型输出规范.md`
- `11-原版模型转换工具.md`
- `11-自定义附魔文档.md`
- `12-自定义物品分组.md`
- `13-自定义物品分页.md`
- `13-配置数据模板.md`
- `14-地图制作/*`
- `14-地图制作/8-素材库、结构与剪贴板.md`
- `15-资源管理/10-资源包.md`
- `15-资源管理/2-文件结构.md`
- `16-美术/50-贴图规范及九宫格使用.md`
- `16-美术/6-模型和动作/`
- `16-美术/9-特效/`
- `16-自定义成就系统.md`
- `18-性能优化/着色器优化.md`
- `18-性能优化/组件与接口使用优化.md`
- `19-手机电脑适配/1-PE模组适配PC.md`
- `2-自定义方块/1-JSON组件.md`
- `20-物理玩法开发/1-物理的使用指南.md`
- `20-玩法开发/18-性能优化/`
- `21-原版特效属性详细说明.md`
- `3-特殊方块/0-特殊方块概述.md`
- `3-特殊方块/10-自定义工作台.md`
- `3-特殊方块/11-自定义容器.md`
- `3-特殊方块/2-自定义传送门方块.md`
- `3-特殊方块/4-自定义红石方块.md`
- `3-特殊方块/5-自定义流体.md`
- `3-特殊方块/6-自定义重力方块.md`
- `3-特殊方块/7-自定义含水方块.md`
- `3-特殊方块/8-自定义交叉贴图方块.md`
- `3-自定义盔甲.md`
- `4-材质实战.md`
- `4-自定义方块实体.md`
- `4.1-自定义方块实体外观.md`
- `5-自定义方块模型.md`
- `5-自定义蓄力物品.md`
- `5-自定义配方.md`
- `50-贴图规范及九宫格使用.md`
- `6-模型规范指南.md`
- `6-自定义物品贴图使用序列帧动画.md`
- `6-自定义远程武器.md`
- `7-自定义状态效果.md`
- `70-中国版特效属性详细说明.md`
- `8-自定义盾牌.md`
- `8-自定义音乐.md`
- `9-demo解释.md`
- `9-自定义3D物品/2-自定义3D物品（二）.md`
- `9-自定义3D物品/3-自定义3D武器攻击效果（上）.md`
- `9-自定义3D物品/4-自定义3D武器攻击效果（下）.md`
- `9-自定义含雪方块.md`
- `9-自定义指令.md`
- `9-自定义鱼竿.md`
- `9-规范开发/5-多人联机适配规范.md`
- `9-规范开发/7-`
- `90-中国版序列帧配置文件解析.md`
- `AddActorBlockGeometry`
- `AddBoxGeometry`
- `AddEntityServerEvent`
- `AddPlayerAnimation`
- `AddPlayerAnimationController`
- `Block Debug`
- `BlockNeighborChangedServerEvent`
- `BlockRandomTickServerEvent`
- `BroadcastToAllClient`
- `CAMERA_POSITION`
- `CombineBlockPaletteToGeometry`
- `CreateMicroBlockResStr`
- `CreatePxActor`
- `CreateQueryVariable().Register("query.mod.xxx")`
- `CustomCommandTriggerServerEvent`
- `DisableRGBWrite`
- `Geometry Editor`
- `Geometry.arm`
- `GetPlatform()==0`
- `HeavyBlockStartFallingServerEvent`
- `IsHighLevelMultiJointOfficialSkin`
- `IsHighLevelOfficialSkin`
- `IsMultiJointOfficialSkin`
- `IsOfficialSkin`
- `Level Debug`
- `MCRESERVER`
- `Mob Debug`
- `ModBlockEntityTickClientEvent`
- `NotifyToClient`
- `OnScriptTickServer`
- `PLAYER_POSITION`
- `ParticleSystemCompClient.Pause`
- `PxEventMask`
- `Recipe for xx already exists`
- `RegisterUpdateFunc`
- `RichTextPanel`
- `ServerBlockEntityTickEvent`
- `SetActorBlockGeometryRotation`
- `SetRigidBodyFlag(eKINEMATIC)`
- `Sound Editor`
- `StackGridItemsCount`
- `TIME_PARAMETERS`
- `Tick 事件优化.md`
- `USE_INSTANCE`
- `UpdatePlayerSkinClient`
- `WEATHER_PARAMETERS`
- `WORLD_PARAMETERS`
- `Weather Editor`
- `["textures/ui/...", ...]`
- `[left, top, right, bottom]`
- `__type__`
- `activetime`
- `adjust_percentage`
- `aiCommand`
- `allowed_biomes`
- `anim_porecess_bar`
- `args1..args9`
- `args[].type/default`
- `arm_model`
- `auto_expand`
- `auto_sent_cloud`
- `banned_items.json`
- `base_selection_wheel`
- `basic_model_render_parameters`
- `basics/file-formats.mdx`
- `basics/pack-structure.mdx`
- `behavior_pack/customAchievements/*.json`
- `behavior_packs/physx_setting.json`
- `bindTexture`
- `blendDst: OneMinusSrcAlpha`
- `blendSrc: SourceAlpha`
- `block_icon`
- `block_light_absorption=0`
- `blocks.mdx`
- `blocks.mdx:129`
- `blocks.mdx:324`
- `blocks.mdx:342`
- `blocks.mdx:384`
- `blocks.mdx:419`
- `blocks.mdx:447`
- `blocks.mdx:515`
- `blocks.mdx:542`
- `blocks.mdx:562`
- `blocks.mdx:571`
- `blocks.mdx:585`
- `blocks.mdx:601`
- `blocks.mdx:85`
- `body (0,24,0)`
- `break_on_push`
- `breaks_when_fallen_on_by_heavy`
- `bucket_name`
- `can_be_blocked`
- `can_built_over`
- `can_float_boat`
- `can_pair`
- `cancel_drop`
- `category[].name/labelText/icon/sort_by_identifier`
- `center_pool_rotation`
- `chest_capacity`
- `clientApi`
- `client_tick`
- `colorfade`
- `comboBoxPanel`
- `combo_box`
- `common_particle*`
- `common_selection_wheels`
- `constantforce`
- `content/items.mdx`
- `content/items.mdx:199`
- `controller.render.sword_controller`
- `customAchievements`
- `customBooks`
- `custom_crop_block`
- `custom_heavy_block`
- `custom_item_type`
- `cylinder_enable`
- `cylinder_frac_num`
- `cylinder_height`
- `cylinder_radius_down`
- `cylinder_radius_up`
- `defence_damage_source_list`
- `depend_parent`
- `depth_enable:true`
- `depthtest`
- `description.basic_model_render_parameters.model_identifier`
- `design/...`
- `destroy_special`
- `destroyed_textures`
- `destructible_by_explosion.explosion_resistance`
- `destructible_by_mining.seconds_to_destroy`
- `developer_mods`
- `disorder`
- `durability: [min,max]`
- `durationLeft`
- `dy_load_list`
- `effects[].name`
- `emissionrate`
- `emitterpath`
- `emitterscale`
- `emittersize`
- `emittertype`
- `enablecolor`
- `enabletexture`
- `end_pool`
- `entities-items-appendix.mdx`
- `entityPage`
- `entity_identifier`
- `extraClientApi`
- `extraServerApi`
- `faceCameraMode`
- `facemode`
- `fade_distance`
- `fall_acceleration`
- `fall_damage_amount`
- `file-formats.mdx`
- `first_hold`
- `first_scale`
- `fixed_zoom_2x`
- `flipbook_textures_items.json`
- `flowing_liquid`
- `flying_item_mod_extend_valueN`
- `flying_item_mod_valueN`
- `force_break_tick`
- `format_version "0.0.1"`
- `frame_anim`
- `freedom_gesture`
- `from_block_pool`
- `fuzzy_zoom_2x`
- `gen_key_biomes`
- `geometry.humanoid.armor.*`
- `geometry.humanoid.armor.{helmet,chestplate,leggings,boots}`
- `gl_FragColor.a`
- `goal_details.goal_type default_kill/default_get`
- `goal_number`
- `graphics_settings/post_process.json`
- `groups[].group_name/icon/list`
- `guides/chest-and-inventory-menus.mdx`
- `guides/custom-items-3d.mdx`
- `hand_model_use_client_entity`
- `highlightPage`
- `hook_entity`
- `hopper.input/input_slot/output`
- `ignore_fit_in_context`
- `imagePage`
- `inactivetime`
- `init_rot_x`
- `init_rot_y`
- `init_rot_z`
- `initial_frame`
- `is_cloud`
- `is_consume_damage`
- `is_curse`
- `is_discoverable`
- `is_handle_button_move_event`
- `is_lootable`
- `is_new_nine_slice`
- `is_shulker_box`
- `is_swallow`
- `is_treasure_only`
- `item-components-*`
- `item-components-1.mdx`
- `itemGroup.name.*`
- `items.mdx`
- `items.mdx:128`
- `items.mdx:179`
- `items.mdx:199`
- `items.mdx:235`
- `items.mdx:242`
- `items.mdx:291`
- `items.mdx:315`
- `jacket/jacketDown, leftSleeve/leftSleeveDown, rightSleeve/rightSleeveDown, leftPants/leftPantsDown, rightPants/rightPantsDown`
- `known-limits-and-history.mdx`
- `leftArmDown`
- `lerp_scale`
- `line_color`
- `line_max`
- `liquid_color`
- `load_on_low_memory`
- `lowp/mediump/highp`
- `match_terrain`
- `material: ["a","b"]`
- `material_cpu`
- `material_instances.render_method`
- `max(1,cost/2)`
- `max_fall_damage`
- `micro_block:`
- `micro_block:*`
- `micro_size`
- `min_height_remove_tick`
- `min_town_separation`
- `mindistance`
- `minecraft:behavior.python_custom`
- `minecraft:custom_effect`
- `mini_map`
- `mini_map_bg`
- `mini_map_wrapper`
- `model_item_texture`
- `model_textures`
- `modelname`
- `modelsize`
- `molang_dict`
- `move_offset`
- `mul_lines`
- `mushroom_stick`
- `newAuxValue`
- `newItemName`
- `nine_slice_bottom`
- `nine_slice_buttom`
- `nine_slice_left`
- `nine_slice_right`
- `nine_slice_top`
- `ns:flowing_name`
- `numparticles`
- `onStepOn/onStepOff/onEntityFallOn`
- `on_after_fall_on`
- `on_before_fall_on`
- `on_entity_inside`
- `on_use_action: chorus_teleport`
- `optionalAlpha`
- `particle_east_west`
- `particle_north_south`
- `physx_setting`
- `physx_setting.json`
- `piston_block_grabber`
- `place_pool`
- `play_animation`
- `pngquant`
- `preload_textures_list`
- `primary_slots`
- `process_array[{name, enable, paras[{name,value,range}], pass_array[{render_target{width,height}, material, depth_enable, bindTexture[{texture}]}]}]`
- `query.get_neighborhood_is_biome`
- `query.is_connect`
- `query.is_connect(0..5)`
- `query.mod.`
- `query.mod.*`
- `query.mod.sword_attack_time`
- `random_with_weight`
- `recipes.mdx`
- `recipes.mdx:56`
- `recipes.mdx:67`
- `recipes.mdx:75`
- `recipes.mdx:89`
- `reference/*`
- `reference/recipes-reference-1.mdx`
- `register_to_create_menu`
- `render_depth`
- `render_order`
- `rendering/attachables-and-items.mdx`
- `rendering/attachables-and-items.mdx:143`
- `rendering/block-rendering.mdx`
- `rendering/block-rendering.mdx:28`
- `rendering/known-limits-and-history.mdx`
- `rendering/models-and-geometry.mdx`
- `rendering/molang.mdx`
- `rendering/particles.mdx`
- `rendering/sounds.mdx`
- `rendering/textures-and-atlases.mdx`
- `reward[]`
- `rich_text`
- `rich_text.RichTextPanel`
- `root, waist, body, head, hat, cape, leftArm/leftArmDown, rightArm/rightArmDown, bodyDown, leftLeg/leftLegDown, rightLeg/rightLegDown`
- `rot_speed`
- `rotate_angle`
- `rotate_pivot`
- `rotationRange`
- `rotationSpeed`
- `rotationSpeedRange`
- `screen_scale`
- `scripting/commands.mdx`
- `send_python_event`
- `server/performance.mdx`
- `sixteen_nine_layout`
- `sizedelta`
- `skeleton_model_name`
- `snow_recover_able`
- `spawn_resources`
- `splitBonesGroup`
- `spread_delay`
- `spread_range`
- `stack_grid`
- `storyline`
- `structures/<네임스페이스>`
- `tableRecipePage`
- `target_dimension`
- `terrain_opaque/terrain_alpha/terrain_blend`
- `tex_repeat_num`
- `textPage`
- `texts/zh_CN.lang`
- `textures/flipbook_textures*.json`
- `textures/picture/sfxs`
- `textures/preload_textures_list.json`
- `textures/ui/<name>_effect.png`
- `textures_descriptions`
- `texture{name, ani{name,fps,shuffle}}`
- `tick_to_script`
- `timetolive`
- `to_block_pool`
- `town_spacing`
- `trigger_rate`
- `undefence_damage_source_list`
- `useSplitMeshes`
- `use_colormap`
- `useparticlecolor`
- `useparticlewidth`
- `vanilla_zoom_2x`
- `variable.item_use_normalized`
- `variable.{helmet,chest,leg,boot}_layer_visible`
- `very_rare`
- `water_flow_source`
- `water_only`
- `water_source`
- `web_preset`
- `widthfade`
- `work.mcscfg`
- `worldspace`
- `{"enable": true}`
- `{"minecraft:keep_on_death":{}}`
- `代码进阶优化.md`
- `组件与接口使用优化.md`
- `配置文件优化.md`
