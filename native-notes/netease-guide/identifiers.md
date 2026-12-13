# 넷이즈 가이드 식별자 목록 (바이너리 대조용)

넷이즈 가이드(mcguide, 커밋 894160b)에서 뽑은 문자열이다. `BDS` 칸은 Linux BDS 1.26.70.3 `bedrock_server`의 `strings -n 4` 결과: `있음`(같은 줄로 존재), `부분`(다른 문자열 안에 포함), `없음`. BDS 바이너리에는 `netease` 문자열이 대소문자 무관 0건이다. 클라이언트 전용(UI, 렌더러, 머티리얼)은 서버 바이너리에 없는 것이 정상이므로 Windows 클라이언트에서 다시 본다.

## netease 접두·포함 식별자 (BDS 전부 없음)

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

## 그 밖의 식별자

| 식별자 | BDS |
|---|---|
| `"materialname": {"value": "..."}` | 없음 |
| `#StackGridItemsCount` | 없음 |
| `#animation_to_play` | 없음 |
| `#animation_to_play_when_done` | 없음 |
| `#armor_trim_pattern` | 없음 |
| `#banner_colors` | 없음 |
| `#banner_patterns` | 없음 |
| `#custom_rot_y` | 없음 |
| `#decorated_pot_sherds` | 없음 |
| `#disable_head_follow_mouse` | 없음 |
| `#fade_in_icon_time_seconds` | 없음 |
| `#force_dirty_animation` | 없음 |
| `#force_skin_update` | 없음 |
| `#gesture_delta_source` | 없음 |
| `#gesture_mouse_delta_x` | 없음 |
| `#gesture_mouse_delta_y` | 없음 |
| `#gif_path` | 없음 |
| `#item_lodestone_tracking_handle` | 없음 |
| `#item_micro_item_value` | 없음 |
| `#item_mod_extend_value` | 없음 |
| `#item_mod_id` | 없음 |
| `#item_mod_item_id` | 없음 |
| `#item_mod_value` | 없음 |
| `#look_at_cursor` | 없음 |
| `#pack_id` | 없음 |
| `#pause_gif` | 없음 |
| `#player_uuid` | 없음 |
| `#playername` | 없음 |
| `#qr_code_content` | 없음 |
| `#scroll_button_release` | 없음 |
| `#serialized_actor_pose` | 없음 |
| `#set_target_rotation` | 없음 |
| `#shield_base_color` | 없음 |
| `#shield_is_active` | 없음 |
| `#should_show_bundle_open_back` | 없음 |
| `#should_show_bundle_open_front` | 없음 |
| `#skin_idx` | 없음 |
| `#sound_to_play` | 없음 |
| `#uv_offset_x` | 없음 |
| `#x_padding` | 없음 |
| `#y_padding` | 없음 |
| `$enable_live_update` | 없음 |
| `$face_icon_bg_color` | 없음 |
| `$face_icon_size` | 없음 |
| `$highest_y` | 없음 |
| `$live_update_interval` | 없음 |
| `$rich_panel_bg` | 없음 |
| `$rich_panel_color` | 없음 |
| `$rich_panel_font_scale_factor` | 없음 |
| `$rich_panel_font_size` | 없음 |
| `$rich_panel_nineslice_size` | 없음 |
| `$slider_tts_text_value` | 없음 |
| `$use_default_face_icon` | 없음 |
| `%fpsBattle.click` | 없음 |
| `%모듈.메서드` | 없음 |
| `.db/presets.json` | 없음 |
| `.dt` | 없음 |
| `.geo.json` | 없음 |
| `.mcs` | 부분 |
| `.mcstructure` | 있음 |
| `.mdl` | 없음 |
| `.mep` | 없음 |
| `.obj/.fbx/.3ds/.ply/.stl` | 없음 |
| `/setblock` | 없음 |
| `0-自定义方块概述.md` | 없음 |
| `0-配置.md` | 없음 |
| `01-原版模型制作指南.md` | 없음 |
| `04-...` | 없음 |
| `04-骨骼模型的使用.md` | 없음 |
| `05-原版模型的使用.md` | 없음 |
| `1-JSON组件.md` | 없음 |
| `1-自定义基础物品.md` | 없음 |
| `1-自定义物品/1-自定义基础物品.md` | 없음 |
| `1.12.0` | 없음 |
| `10-微缩方块.md` | 없음 |
| `10-模型输出规范.md` | 없음 |
| `11-原版模型转换工具.md` | 없음 |
| `11-自定义附魔文档.md` | 없음 |
| `12-自定义物品分组.md` | 없음 |
| `13-自定义物品分页.md` | 없음 |
| `13-配置数据模板.md` | 없음 |
| `14-` | 부분 |
| `14-地图制作/*` | 없음 |
| `14-地图制作/8-素材库、结构与剪贴板.md` | 없음 |
| `15-` | 부분 |
| `15-资源管理/10-资源包.md` | 없음 |
| `15-资源管理/2-文件结构.md` | 없음 |
| `16-美术/50-贴图规范及九宫格使用.md` | 없음 |
| `16-美术/6-模型和动作/` | 없음 |
| `16-美术/9-特效/` | 없음 |
| `16-自定义成就系统.md` | 없음 |
| `18-性能优化/着色器优化.md` | 없음 |
| `18-性能优化/组件与接口使用优化.md` | 없음 |
| `19-手机电脑适配/1-PE模组适配PC.md` | 없음 |
| `2-...` | 없음 |
| `2-功能.md` | 없음 |
| `2-自定义方块/1-JSON组件.md` | 없음 |
| `20-` | 부분 |
| `20-物理玩法开发/1-物理的使用指南.md` | 없음 |
| `20-玩法开发/18-性能优化/` | 없음 |
| `21-...` | 없음 |
| `21-原版特效属性详细说明.md` | 없음 |
| `2~9` | 없음 |
| `3-...` | 없음 |
| `3-特殊方块/0-特殊方块概述.md` | 없음 |
| `3-特殊方块/10-自定义工作台.md` | 없음 |
| `3-特殊方块/11-自定义容器.md` | 없음 |
| `3-特殊方块/2-自定义传送门方块.md` | 없음 |
| `3-特殊方块/4-自定义红石方块.md` | 없음 |
| `3-特殊方块/5-自定义流体.md` | 없음 |
| `3-特殊方块/6-自定义重力方块.md` | 없음 |
| `3-特殊方块/7-自定义含水方块.md` | 없음 |
| `3-特殊方块/8-自定义交叉贴图方块.md` | 없음 |
| `3-自定义盔甲.md` | 없음 |
| `4-...` | 없음 |
| `4-材质实战.md` | 없음 |
| `4-自定义方块实体.md` | 없음 |
| `4.1-自定义方块实体外观.md` | 없음 |
| `5-自定义方块模型.md` | 없음 |
| `5-自定义蓄力物品.md` | 없음 |
| `5-自定义配方.md` | 없음 |
| `50-贴图规范及九宫格使用.md` | 없음 |
| `6-...` | 없음 |
| `6-模型规范指南.md` | 없음 |
| `6-自定义物品贴图使用序列帧动画.md` | 없음 |
| `6-自定义远程武器.md` | 없음 |
| `7-自定义状态效果.md` | 없음 |
| `70-中国版特效属性详细说明.md` | 없음 |
| `8-自定义盾牌.md` | 없음 |
| `8-自定义音乐.md` | 없음 |
| `80-` | 부분 |
| `9-demo解释.md` | 없음 |
| `9-自定义3D物品/2-自定义3D物品（二）.md` | 없음 |
| `9-自定义3D物品/3-自定义3D武器攻击效果（上）.md` | 없음 |
| `9-自定义3D物品/4-自定义3D武器攻击效果（下）.md` | 없음 |
| `9-自定义含雪方块.md` | 없음 |
| `9-自定义指令.md` | 없음 |
| `9-自定义鱼竿.md` | 없음 |
| `9-规范开发/5-多人联机适配规范.md` | 없음 |
| `9-规范开发/7-` | 없음 |
| `90-中国版序列帧配置文件解析.md` | 없음 |
| `:550` | 없음 |
| `:bow` | 부분 |
| `AddActorBlockGeometry` | 없음 |
| `AddBoxGeometry` | 없음 |
| `AddEntityServerEvent` | 없음 |
| `AddPlayerAnimation` | 없음 |
| `AddPlayerAnimationController` | 없음 |
| `Blending` | 부분 |
| `Block Debug` | 없음 |
| `BlockNeighborChangedServerEvent` | 없음 |
| `BlockRandomTickServerEvent` | 없음 |
| `BroadcastToAllClient` | 없음 |
| `CAMERA_POSITION` | 없음 |
| `CombineBlockPaletteToGeometry` | 없음 |
| `CreateMicroBlockResStr` | 없음 |
| `CreatePxActor` | 없음 |
| `CreateQueryVariable().Register("query.mod.xxx")` | 없음 |
| `CustomCommandTriggerServerEvent` | 없음 |
| `DisableRGBWrite` | 없음 |
| `Galaxy` | 없음 |
| `Geometry Editor` | 없음 |
| `Geometry.arm` | 없음 |
| `GetPlatform()==0` | 없음 |
| `HeavyBlockStartFallingServerEvent` | 없음 |
| `IsHighLevelMultiJointOfficialSkin` | 없음 |
| `IsHighLevelOfficialSkin` | 없음 |
| `IsMultiJointOfficialSkin` | 없음 |
| `IsOfficialSkin` | 없음 |
| `Level Debug` | 없음 |
| `MCRESERVER` | 없음 |
| `MC_SERVER` | 있음 |
| `Mob Debug` | 없음 |
| `ModBlockEntityTickClientEvent` | 없음 |
| `NotifyToClient` | 없음 |
| `OnScriptTickServer` | 없음 |
| `PLAYER_POSITION` | 없음 |
| `ParticleSystemCompClient.Pause` | 없음 |
| `Parts` | 부분 |
| `Presets` | 있음 |
| `PxEventMask` | 없음 |
| `Recipe for xx already exists` | 없음 |
| `RegisterUpdateFunc` | 없음 |
| `RichTextPanel` | 없음 |
| `SKY_COLOR` | 없음 |
| `ServerBlockEntityTickEvent` | 없음 |
| `SetActorBlockGeometryRotation` | 없음 |
| `SetAttr` | 없음 |
| `SetRigidBodyFlag(eKINEMATIC)` | 없음 |
| `Sound Editor` | 없음 |
| `StackGridItemsCount` | 없음 |
| `TEXTURE_2` | 없음 |
| `TIME_PARAMETERS` | 없음 |
| `Tick 事件优化.md` | 없음 |
| `USE_INSTANCE` | 없음 |
| `UpdatePlayerSkinClient` | 없음 |
| `WEATHER_PARAMETERS` | 없음 |
| `WORLD_PARAMETERS` | 없음 |
| `Weather Editor` | 없음 |
| `Wireframe` | 부분 |
| `["textures/ui/...", ...]` | 없음 |
| `[left, top, right, bottom]` | 없음 |
| `__type__` | 없음 |
| `activetime` | 없음 |
| `addition` | 있음 |
| `adjust_percentage` | 없음 |
| `aiCommand` | 없음 |
| `all` | 부분 |
| `allowed_biomes` | 없음 |
| `alpha` | 있음 |
| `anim_porecess_bar` | 없음 |
| `args1..args9` | 없음 |
| `args[].type/default` | 없음 |
| `arm_model` | 없음 |
| `armor_head` | 있음 |
| `atlas_tile` | 없음 |
| `auto_expand` | 없음 |
| `auto_sent_cloud` | 없음 |
| `banned_items.json` | 없음 |
| `base_block` | 있음 |
| `base_selection_wheel` | 없음 |
| `basic_model_render_parameters` | 없음 |
| `basic_render_parameters` | 있음 |
| `basics/file-formats.mdx` | 없음 |
| `basics/pack-structure.mdx` | 없음 |
| `behavior_pack/customAchievements/*.json` | 없음 |
| `behavior_packs/physx_setting.json` | 없음 |
| `bezier` | 부분 |
| `bezier_chain` | 부분 |
| `bindTexture` | 없음 |
| `blend` | 있음 |
| `blendDst: OneMinusSrcAlpha` | 없음 |
| `blendSrc: SourceAlpha` | 없음 |
| `blend_frames` | 없음 |
| `block` | 있음 |
| `block_icon` | 없음 |
| `block_light_absorption` | 부분 |
| `block_light_absorption=0` | 없음 |
| `block_light_emission` | 부분 |
| `block_state` | 있음 |
| `blocks.json` | 있음 |
| `blocks.mdx` | 없음 |
| `blocks.mdx:129` | 없음 |
| `blocks.mdx:324` | 없음 |
| `blocks.mdx:342` | 없음 |
| `blocks.mdx:384` | 없음 |
| `blocks.mdx:419` | 없음 |
| `blocks.mdx:447` | 없음 |
| `blocks.mdx:515` | 없음 |
| `blocks.mdx:542` | 없음 |
| `blocks.mdx:562` | 없음 |
| `blocks.mdx:571` | 없음 |
| `blocks.mdx:585` | 없음 |
| `blocks.mdx:601` | 없음 |
| `blocks.mdx:85` | 없음 |
| `body (0,24,0)` | 없음 |
| `break_on_push` | 없음 |
| `breaks_when_fallen_on_by_heavy` | 없음 |
| `brush` | 있음 |
| `bucket_name` | 없음 |
| `button.controller_select` | 없음 |
| `button.menu_autocomplete` | 없음 |
| `can_be_blocked` | 없음 |
| `can_built_over` | 없음 |
| `can_destroy` | 부분 |
| `can_float_boat` | 없음 |
| `can_pair` | 없음 |
| `can_place_on` | 있음 |
| `cancel_drop` | 없음 |
| `carrot_stick` | 있음 |
| `category` | 있음 |
| `category[].name/labelText/icon/sort_by_identifier` | 없음 |
| `catmull_rom` | 없음 |
| `center_pool_rotation` | 없음 |
| `chest_capacity` | 없음 |
| `clientApi` | 없음 |
| `client_entity` | 없음 |
| `client_tick` | 없음 |
| `clip_state_change_event` | 없음 |
| `collection_name` | 없음 |
| `collision_box` | 있음 |
| `color` | 있음 |
| `colorfade` | 없음 |
| `comboBoxPanel` | 없음 |
| `combo_box` | 없음 |
| `combox` | 없음 |
| `common_particle*` | 없음 |
| `common_selection_wheels` | 없음 |
| `connection` | 있음 |
| `constantforce` | 없음 |
| `container_size` | 없음 |
| `content/items.mdx` | 없음 |
| `content/items.mdx:199` | 없음 |
| `controller.render.sword_controller` | 없음 |
| `cooldown_time` | 있음 |
| `cooldown_type` | 있음 |
| `cosmetic_head` | 있음 |
| `cost` | 있음 |
| `crafting_table` | 있음 |
| `crafting_tags` | 있음 |
| `customAchievements` | 없음 |
| `customBooks` | 없음 |
| `custom_crop_block` | 없음 |
| `custom_description` | 있음 |
| `custom_heavy_block` | 없음 |
| `custom_item_type` | 없음 |
| `cylinder_enable` | 없음 |
| `cylinder_frac_num` | 없음 |
| `cylinder_height` | 없음 |
| `cylinder_radius_down` | 없음 |
| `cylinder_radius_up` | 없음 |
| `default` | 있음 |
| `defence_damage_source_list` | 없음 |
| `deferred` | 부분 |
| `delay` | 있음 |
| `depend_parent` | 없음 |
| `depth_enable:true` | 없음 |
| `depthtest` | 없음 |
| `description` | 있음 |
| `description.basic_model_render_parameters.model_identifier` | 없음 |
| `design/...` | 없음 |
| `destroy_special` | 없음 |
| `destroy_time` | 있음 |
| `destroyed_textures` | 없음 |
| `destructible_by_explosion` | 부분 |
| `destructible_by_explosion.explosion_resistance` | 없음 |
| `destructible_by_mining.seconds_to_destroy` | 없음 |
| `developer_mods` | 없음 |
| `digger` | 부분 |
| `direction` | 있음 |
| `disorder` | 없음 |
| `dm<id>` | 없음 |
| `docs/` | 부분 |
| `double_pressed` | 없음 |
| `down` | 있음 |
| `dropdown` | 있음 |
| `durability` | 있음 |
| `durability: [min,max]` | 없음 |
| `durationLeft` | 없음 |
| `dy_load` | 없음 |
| `dy_load_list` | 없음 |
| `effects` | 있음 |
| `effects[].name` | 없음 |
| `electron_count` | 없음 |
| `emissionrate` | 없음 |
| `emitterpath` | 없음 |
| `emitterscale` | 없음 |
| `emittersize` | 없음 |
| `emittertype` | 없음 |
| `enable` | 부분 |
| `enablecolor` | 없음 |
| `enabletexture` | 없음 |
| `end_pool` | 없음 |
| `entities-items-appendix.mdx` | 없음 |
| `entityPage` | 없음 |
| `entity_identifier` | 없음 |
| `event_name` | 있음 |
| `explosion_resistance` | 있음 |
| `extraClientApi` | 없음 |
| `extraServerApi` | 없음 |
| `faceCameraMode` | 없음 |
| `face_camera` | 없음 |
| `facemode` | 없음 |
| `facing_direction` | 있음 |
| `fade_distance` | 없음 |
| `fall_acceleration` | 없음 |
| `fall_damage_amount` | 없음 |
| `falling_block` | 있음 |
| `file-formats.mdx` | 없음 |
| `fill_block` | 있음 |
| `first_hold` | 없음 |
| `first_scale` | 없음 |
| `fixed_zoom_2x` | 없음 |
| `flipbook_texture` | 부분 |
| `flipbook_textures_items.json` | 없음 |
| `flowing_liquid` | 없음 |
| `flying_item_count` | 없음 |
| `flying_item_destination_position_x` | 없음 |
| `flying_item_destination_scale` | 없음 |
| `flying_item_id_aux` | 없음 |
| `flying_item_mod_extend_valueN` | 없음 |
| `flying_item_mod_valueN` | 없음 |
| `flying_item_origin_position_x` | 없음 |
| `flying_item_origin_scale` | 없음 |
| `flying_item_user_data` | 없음 |
| `foil` | 있음 |
| `force_break_tick` | 없음 |
| `format_version "0.0.1"` | 없음 |
| `fps` | 부분 |
| `frame_anim` | 없음 |
| `freedom_gesture` | 없음 |
| `frequency` | 있음 |
| `from_block_pool` | 없음 |
| `fuzzy_zoom_2x` | 없음 |
| `g_armor` | 있음 |
| `gen_key_biomes` | 없음 |
| `geometry.humanoid.armor.*` | 없음 |
| `geometry.humanoid.armor.{helmet,chestplate,leggings,boots}` | 없음 |
| `gl_FragColor.a` | 없음 |
| `goal_details.goal_type default_kill/default_get` | 없음 |
| `goal_number` | 없음 |
| `graphics_settings/post_process.json` | 없음 |
| `grid_rescaling_type` | 없음 |
| `groups[].group_name/icon/list` | 없음 |
| `guides/chest-and-inventory-menus.mdx` | 없음 |
| `guides/custom-items-3d.mdx` | 없음 |
| `hand_equipped` | 있음 |
| `hand_model_use_client_entity` | 없음 |
| `highlightPage` | 없음 |
| `highp` | 없음 |
| `hook_entity` | 없음 |
| `hopper.input/input_slot/output` | 없음 |
| `horizontal_range` | 있음 |
| `hover_text_color` | 있음 |
| `hurt_entity` | 부분 |
| `identifier` | 있음 |
| `ignore_fit_in_context` | 없음 |
| `ignore_lighting` | 없음 |
| `imagePage` | 없음 |
| `inactivetime` | 없음 |
| `incompatible` | 부분 |
| `increment` | 부분 |
| `independent` | 부분 |
| `inflate` | 부분 |
| `init_model` | 없음 |
| `init_rot_x` | 없음 |
| `init_rot_y` | 없음 |
| `init_rot_z` | 없음 |
| `initial_frame` | 없음 |
| `interval` | 있음 |
| `is_cloud` | 없음 |
| `is_consume_damage` | 없음 |
| `is_curse` | 없음 |
| `is_discoverable` | 없음 |
| `is_durability` | 없음 |
| `is_handle_button_move_event` | 없음 |
| `is_lootable` | 없음 |
| `is_new_nine_slice` | 없음 |
| `is_pickaxe` | 부분 |
| `is_shulker_box` | 없음 |
| `is_storage_bar` | 없음 |
| `is_swallow` | 없음 |
| `is_treasure_only` | 없음 |
| `isotropic` | 있음 |
| `item-components-*` | 없음 |
| `item-components-1.mdx` | 없음 |
| `itemGroup.name.*` | 없음 |
| `itemGroup.name.planks` | 있음 |
| `item_texture` | 없음 |
| `item_texture.json` | 없음 |
| `items.mdx` | 없음 |
| `items.mdx:128` | 없음 |
| `items.mdx:179` | 없음 |
| `items.mdx:199` | 없음 |
| `items.mdx:235` | 없음 |
| `items.mdx:242` | 없음 |
| `items.mdx:291` | 없음 |
| `items.mdx:315` | 없음 |
| `jacket/jacketDown, leftSleeve/leftSleeveDown, rightSleeve/rightSleeveDown, leftPants/leftPantsDown, rightPants/rightPantsDown` | 없음 |
| `joystick` | 없음 |
| `known-limits-and-history.mdx` | 없음 |
| `layer` | 있음 |
| `layout` | 있음 |
| `leftArmDown` | 없음 |
| `lerp_scale` | 없음 |
| `level` | 있음 |
| `light_dampening` | 있음 |
| `light_emission` | 있음 |
| `line_color` | 없음 |
| `line_max` | 없음 |
| `linear` | 있음 |
| `liquid` | 있음 |
| `liquid_color` | 없음 |
| `liquid_detection` | 있음 |
| `load_on_low_memory` | 없음 |
| `lock_in_inventory` | 있음 |
| `lock_in_slot` | 있음 |
| `loop` | 있음 |
| `lowp` | 부분 |
| `lowp/mediump/highp` | 없음 |
| `match_terrain` | 없음 |
| `material` | 있음 |
| `material.bin` | 없음 |
| `material: ["a","b"]` | 없음 |
| `material_cpu` | 없음 |
| `material_instances.render_method` | 없음 |
| `materials/common.json` | 없음 |
| `max(1,cost/2)` | 없음 |
| `max_damage` | 있음 |
| `max_delay` | 부분 |
| `max_depth` | 있음 |
| `max_distance` | 있음 |
| `max_fall_damage` | 없음 |
| `max_level` | 없음 |
| `max_stack_size` | 있음 |
| `maxnum` | 없음 |
| `mediump` | 없음 |
| `menu_category` | 있음 |
| `micro_block:` | 없음 |
| `micro_block:*` | 없음 |
| `micro_size` | 없음 |
| `min_delay` | 부분 |
| `min_distance` | 있음 |
| `min_height_remove_tick` | 없음 |
| `min_town_separation` | 없음 |
| `mindistance` | 없음 |
| `minecraft:behavior.python_custom` | 없음 |
| `minecraft:crafting_table` | 있음 |
| `minecraft:custom_effect` | 없음 |
| `minecraft:display_name` | 있음 |
| `minecraft:effect` | 부분 |
| `minecraft:food` | 있음 |
| `minecraft:friction` | 있음 |
| `minecraft:geometry` | 있음 |
| `minecraft:geometry.cross` | 있음 |
| `minecraft:icon` | 있음 |
| `minecraft:item_lock` | 있음 |
| `minecraft:keep_on_death` | 있음 |
| `minecraft:loot` | 있음 |
| `minecraft:map_color` | 있음 |
| `minecraft:max_damage` | 있음 |
| `minecraft:max_stack_size` | 있음 |
| `minecraft:particle_color` | 없음 |
| `minecraft:planks` | 있음 |
| `minecraft:stacked_by_data` | 있음 |
| `minecraft:use_animation` | 있음 |
| `minecraft:use_duration` | 있음 |
| `mini_map` | 없음 |
| `mini_map_bg` | 없음 |
| `mini_map_wrapper` | 없음 |
| `mob_effects` | 있음 |
| `mob_spawner` | 있음 |
| `mod_log` | 없음 |
| `model_item_texture` | 없음 |
| `model_textures` | 없음 |
| `modelname` | 없음 |
| `models/mobs.json` | 없음 |
| `modelsize` | 없음 |
| `molang_dict` | 없음 |
| `movable` | 부분 |
| `move_offset` | 없음 |
| `mul_lines` | 없음 |
| `mushroom_stick` | 없음 |
| `music_definitions.json` | 없음 |
| `mute` | 있음 |
| `nether` | 있음 |
| `neutron_count` | 없음 |
| `newAuxValue` | 없음 |
| `newItemName` | 없음 |
| `nine_slice_bottom` | 없음 |
| `nine_slice_buttom` | 없음 |
| `nine_slice_left` | 없음 |
| `nine_slice_right` | 없음 |
| `nine_slice_top` | 없음 |
| `nineslice` | 없음 |
| `node_ID` | 없음 |
| `ns:flowing_name` | 없음 |
| `ns:name` | 없음 |
| `numparticles` | 없음 |
| `onStepOn` | 있음 |
| `onStepOn/onStepOff/onEntityFallOn` | 없음 |
| `on_after_fall_on` | 없음 |
| `on_before_fall_on` | 없음 |
| `on_entity_inside` | 없음 |
| `on_step_off` | 부분 |
| `on_step_on` | 부분 |
| `on_use_action` | 있음 |
| `on_use_action: chorus_teleport` | 없음 |
| `on_use_range` | 있음 |
| `optionalAlpha` | 없음 |
| `overworld` | 있음 |
| `parent_setup` | 없음 |
| `particle_east_west` | 없음 |
| `particle_north_south` | 없음 |
| `particleeffect` | 없음 |
| `particlesize` | 부분 |
| `path` | 있음 |
| `permission_level` | 있음 |
| `physx_setting` | 없음 |
| `physx_setting.json` | 없음 |
| `piglin_loved` | 부분 |
| `piston_block_grabber` | 없음 |
| `place_pool` | 없음 |
| `placement_filter` | 있음 |
| `play_animation` | 없음 |
| `pngquant` | 없음 |
| `portal` | 있음 |
| `pos` | 부분 |
| `preload_textures_list` | 없음 |
| `prewarm` | 없음 |
| `primary_slots` | 없음 |
| `priority` | 있음 |
| `process_array[{name, enable, paras[{name,value,range}], pass_array[{render_target{width,height}, material, depth_enable, bindTexture[{texture}]}]}]` | 없음 |
| `proton_count` | 없음 |
| `query.get_neighborhood_is_biome` | 없음 |
| `query.is_connect` | 없음 |
| `query.is_connect(0..5)` | 없음 |
| `query.item_remaining_use_duration` | 있음 |
| `query.mod.` | 없음 |
| `query.mod.*` | 없음 |
| `query.mod.sword_attack_time` | 없음 |
| `random_offset` | 있음 |
| `random_with_weight` | 없음 |
| `recipes.mdx` | 없음 |
| `recipes.mdx:56` | 없음 |
| `recipes.mdx:67` | 없음 |
| `recipes.mdx:75` | 없음 |
| `recipes.mdx:89` | 없음 |
| `reference/*` | 없음 |
| `reference/recipes-reference-1.mdx` | 없음 |
| `register_to_create_menu` | 없음 |
| `relative` | 부분 |
| `remove_effects` | 있음 |
| `render_depth` | 없음 |
| `render_order` | 없음 |
| `rendering/attachables-and-items.mdx` | 없음 |
| `rendering/attachables-and-items.mdx:143` | 없음 |
| `rendering/block-rendering.mdx` | 없음 |
| `rendering/block-rendering.mdx:28` | 없음 |
| `rendering/known-limits-and-history.mdx` | 없음 |
| `rendering/models-and-geometry.mdx` | 없음 |
| `rendering/molang.mdx` | 없음 |
| `rendering/particles.mdx` | 없음 |
| `rendering/sounds.mdx` | 없음 |
| `rendering/textures-and-atlases.mdx` | 없음 |
| `reward[]` | 없음 |
| `rich_text` | 없음 |
| `rich_text.RichTextPanel` | 없음 |
| `root` | 있음 |
| `root, waist, body, head, hat, cape, leftArm/leftArmDown, rightArm/rightArmDown, bodyDown, leftLeg/leftLegDown, rightLeg/rightLegDown` | 없음 |
| `rot` | 부분 |
| `rot_speed` | 없음 |
| `rotate_angle` | 없음 |
| `rotate_mode` | 없음 |
| `rotate_pivot` | 없음 |
| `rotation` | 있음 |
| `rotationRange` | 없음 |
| `rotationSpeed` | 없음 |
| `rotationSpeedRange` | 없음 |
| `round_value` | 없음 |
| `saturation_modifier` | 있음 |
| `scale` | 있음 |
| `screen_name` | 없음 |
| `screen_scale` | 없음 |
| `scripting/commands.mdx` | 없음 |
| `seconds_to_destroy` | 있음 |
| `selection_box` | 있음 |
| `send_event` | 부분 |
| `send_python_event` | 없음 |
| `server/performance.mdx` | 없음 |
| `shield` | 있음 |
| `shooter` | 부분 |
| `shuffle` | 없음 |
| `sixteen_nine_layout` | 없음 |
| `size` | 있음 |
| `sizedelta` | 없음 |
| `skeleton_model_name` | 없음 |
| `slime` | 있음 |
| `smithing_transform` | 부분 |
| `snow_recover_able` | 없음 |
| `sound_definitions.json` | 부분 |
| `sounds/sound_definitions.json` | 있음 |
| `spawn_resources` | 없음 |
| `splitBonesGroup` | 없음 |
| `spread_delay` | 없음 |
| `spread_fire` | 있음 |
| `spread_range` | 없음 |
| `stack_grid` | 없음 |
| `step()` | 없음 |
| `storyline` | 없음 |
| `stream` | 있음 |
| `strength` | 있음 |
| `structure_name` | 있음 |
| `structures/<네임스페이스>` | 없음 |
| `tableRecipePage` | 없음 |
| `tag` | 부분 |
| `tags` | 있음 |
| `target_dimension` | 없음 |
| `template` | 있음 |
| `terrain_opaque/terrain_alpha/terrain_blend` | 없음 |
| `terrain_texture.json` | 있음 |
| `tex_repeat_num` | 없음 |
| `texmode` | 없음 |
| `textPage` | 없음 |
| `text_tts` | 없음 |
| `textile` | 없음 |
| `texts/zh_CN.lang` | 없음 |
| `texture` | 있음 |
| `textures` | 있음 |
| `textures/flipbook_textures*.json` | 없음 |
| `textures/picture/sfxs` | 없음 |
| `textures/preload_textures_list.json` | 없음 |
| `textures/ui/<name>_effect.png` | 없음 |
| `textures_descriptions` | 없음 |
| `texture{name, ani{name,fps,shuffle}}` | 없음 |
| `the end` | 있음 |
| `thickness` | 있음 |
| `tick` | 있음 |
| `tick_to_script` | 없음 |
| `ticks_per_frame` | 없음 |
| `timetolive` | 없음 |
| `to_block_pool` | 없음 |
| `town_spacing` | 없음 |
| `trail` | 부분 |
| `trigger_rate` | 없음 |
| `type` | 있음 |
| `ui/_ui_defs.json` | 없음 |
| `undefence_damage_source_list` | 없음 |
| `unlock` | 있음 |
| `up` | 부분 |
| `useSplitMeshes` | 없음 |
| `use_ao` | 없음 |
| `use_colormap` | 없음 |
| `use_duration` | 있음 |
| `use_live_animation` | 없음 |
| `useparticlecolor` | 없음 |
| `useparticlewidth` | 없음 |
| `uv` | 부분 |
| `vanilla_zoom_2x` | 없음 |
| `variable.item_use_normalized` | 없음 |
| `variable.{helmet,chest,leg,boot}_layer_visible` | 없음 |
| `velocity` | 있음 |
| `very_rare` | 없음 |
| `vibration_damper` | 부분 |
| `volume` | 있음 |
| `water_flow_source` | 없음 |
| `water_fog_distance` | 없음 |
| `water_only` | 없음 |
| `water_source` | 없음 |
| `water_splash` | 부분 |
| `water_surface_transparency` | 없음 |
| `web_preset` | 없음 |
| `widthfade` | 없음 |
| `wooden_tier` | 부분 |
| `work.mcscfg` | 없음 |
| `worldspace` | 없음 |
| `x_scope` | 없음 |
| `z_scope` | 없음 |
| `{"enable": true}` | 없음 |
| `{"minecraft:keep_on_death":{}}` | 없음 |
| `{value}` | 없음 |
| `{코드}` | 없음 |
| `代码优化.md` | 없음 |
| `代码进阶优化.md` | 없음 |
| `内存优化.md` | 없음 |
| `组件与接口使用优化.md` | 없음 |
| `覆盖模板数据` | 없음 |
| `配置文件优化.md` | 없음 |
