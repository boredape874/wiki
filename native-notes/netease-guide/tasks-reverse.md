# 넷이즈 가이드 대조: 리버싱 과제 (2026-12-13)

넷이즈 중국판 개발 가이드(https://mc.163.com/dev/guide.html, 원문 저장소 MCNeteaseDevs/netease-bedrock-wiki 커밋 894160b의 `mcguide/`)에서 위키와 다르거나 위키에 없는 항목 중, 국제판 클라이언트 바이너리로 가릴 것만 모았다. 대조 보고서는 project-files `compare/netease-vs-wiki.md`.

## 공통
- 대상: 국제판 Windows 클라이언트 **1.26.65** `Minecraft.Windows.exe`(가능하면 1.26.70.3도 함께 적는다). 구버전 동작은 확인하지 않는다.
- 결과: mcbe-dev/wiki 저장소 브랜치 `research/netease-guide-compare`의 `native-notes/netease-guide/results-reverse.md`에 커밋·푸시(작성자 debe3721@gmail.com, 공동작성자 표기 없음). 같은 브랜치에 다른 스레드도 푸시하므로 푸시 전에 `git pull --rebase`. 다른 저장소에는 올리지 않는다.
- 항목마다: ID, 판정(넷이즈 맞음 / 위키 맞음 / 국제판에 없음 / 판단 불가), 근거(문자열, 함수 이름, 주소는 여기 native-notes에만), 결론 한 줄.
- 클라우드에서 이미 끝낸 것(다시 하지 않음): Linux BDS 1.26.70.3 바이너리에 `netease` 문자열 0건, 서버 쪽 컴포넌트 수용 실측 N01~N20(`bds-1-26-70/RESULTS.md`).

## R-N01 넷이즈 식별자 일괄 대조 (클라이언트)
`identifiers.md`의 목록을 클라이언트 exe에서 찾는다. 특히 BDS에 없던 클라이언트 쪽 후보: `use_colormap`, `preload_textures_list`, `flipbook_textures_items`, `water_surface_transparency`, `water_fog_distance`, `optionalAlpha`, `query.is_connect`, `query.mod.`, `netease_model`, `client_entity`(blocks.json 키), `NETEASE_SKINNING`. 결론: 국제판에 있는 것 / 없는 것 두 목록.

## R-N02 머티리얼 필드 (위키 `docs/rendering/materials-and-shaders.mdx`)
넷이즈 `16-美术/7-材质与着色器/3-材质配置说明.md` 주장:
- `depthBiasOGL`, `slopeScaledDepthBiasOGL` 필드, 오프셋 = slopeScaledDepthBias*m + depthBias*r.
- `vrGeometryShader`, `geometryShader` 셰이더 경로 필드.
- 기본값: `textureFilter` Point, `msaaSupport` NonMSAA, `primitiveMode` TriangleList.
- `stencilRefOverride` 0이면 버퍼 현재값을 기준값으로 씀.
- 같은 이름 머티리얼 병합: 덮어쓰기 전부 → `+`(추가) 전부 → `-`(삭제) 전부 순, `+/-`는 `defines`, `states`, `samplerStates`만.
- `materials/common.json`, `fancy.json`, `sad.json` 목록 파일과 `FANCY` define.
국제판(RenderDragon) 팩 머티리얼 파서가 이 키들을 읽는지, 병합 순서가 맞는지.

## R-N03 JSON UI 렌더러 property_bag 키 (위키 `docs/json-ui/renderers/*.mdx`)
넷이즈 `18-界面与交互/80-PropertyBag.md`의 키가 국제판 렌더러에서 읽히는지. 렌더러별:
- `inventory_item_renderer`: `#fade_in_icon_time_seconds`, `#item_lodestone_tracking_handle`, `#banner_patterns`, `#banner_colors`, `#shield_base_color`, `#shield_is_active`, `#decorated_pot_sherds`, `#serialized_actor_pose` (그리고 넷이즈 확장 추정 `#item_mod_value`, `#item_mod_id`, `#item_micro_item_value`)
- `flying_item_renderer`: `flying_item_count`, `flying_item_id_auxN`, `flying_item_origin_position_xN/yN`, `flying_item_origin_scaleN`, `flying_item_destination_position_xN/yN`, `flying_item_destination_scaleN`
- `panorama_renderer`: `#texture`, `#texture_file_system`, `#uv_offset_x`, `#gesture_mouse_delta_x`, `#scroll_button_release`
- `animated_gif_renderer`: `#gif_path`, `#pause_gif`
- `qr_code_renderer` `#qr_code_content`, `bohr_model_renderer` `electron_count`/`proton_count`/`neutron_count`/`init_model`, `enchanting_book_renderer` `#open`, `name_tag_renderer` `#playername`/`#x_padding`/`#y_padding`, `live_player_renderer` `#look_at_cursor`
- `progress_bar_renderer`: `is_storage_bar`, `is_durability`, `drop_shadow`, `round_value`, `#touch_progress_bar_visible`
- `paper_doll_renderer`: `#skin_rotation`, `#custom_rot_y`, `#set_target_rotation`, `#gesture_delta_source`, `#pack_id`, `#skin_idx`, `#player_uuid`, `#force_skin_update`, `#animation_to_play`, `#animation_to_play_when_done`, `#sound_to_play`
- `actor_portrait_renderer`: `actor_id`, `scale_x/y/z`, `rotate_x/y/z`, `translate_x/y/z`, `use_live_animation`, `rotate_mode`, `skin` (위키 `design/hidden-elements/actor-portrait-renderer.mdx`와 대조)

## R-N04 screen 속성 (위키 HOST-54, `docs/json-ui/screen-hosts-and-data.mdx`)
넷이즈 `18-界面与交互/30-UI说明文档.md`: `is_modal` 기본 **true**(위키는 false), `cache_screen`(컨트롤 캐시), `close_on_player_hurt`(피해 시 닫힘), `load_screen_immediately`(기본은 몇 프레임 지연), `gamepad_cursor_deflection_mode`(패드로 selection_wheel 칸 선택에 필요). 기본값과 소비 코드가 있는지.

## R-N05 애니메이션 flip_book 필드 (위키 ANI-09)
넷이즈 `19-控件属性动画.md`: `anim_type: flip_book`에 `initial_frame`, `frame_count`, `fps`, `reversible`. 위키는 `initial_uv`, `frame_step`, `looping`. 파서가 읽는 키 이름 전체.

## R-N06 컨트롤 타입과 UIControlFactory 오류 문구 (위키 `docs/json-ui/controls-and-layout.mdx`, DBG 규칙)
넷이즈 `13-模组SDK编程/9-Mod开发BUG解决方案.md`의 타입 목록에 있는 `dropdown`, `layout`, `sixteen_nine_layout`, `mul_lines`, `anim_porecess_bar`가 국제판 타입 이름표에 있는지. 오류 문구 `Type not specified (or @-base not found) for control`, `Type (X) not recognized for control`, `Control name could not be resolved`가 국제판 문자열과 같은지.

## R-N07 텍스처 키 `이름:숫자` (위키 `docs/rendering/textures-and-atlases.mdx`)
넷이즈 `50-常见问题答疑/60-...打包错误信息汇整.md` 40번: JSON 키가 `xx:123` 꼴이면 아틀라스 인덱스로 해석되고, 숫자가 Int32를 넘으면 크래시. 텍스처 이름 파싱에서 `:` 뒤 숫자를 인덱스로 읽는 코드가 있는지.

## R-N08 텍스트 `%` 처리와 CJK 폰트 강제 (위키 TXT 규칙)
라벨 텍스트의 `%`가 서식 문자로 해석되어 `%%`로 이스케이프해야 하는지, 중국어가 들어가면 `font_type`이 unicode로 강제되는지.

## R-N09 낮은 우선순위
- 개발 메뉴 이름(`Weather Editor`, `Geometry Editor`, `Mob Debug`, `Block Debug`, `Level Debug`)이 국제판 릴리스 exe에 있는지.
- 스레드 이름 `MC_SERVER`, `MCRESERVER`, `Streaming Pool`(Tracy 연동 문서 `30-测试/5-性能监测与调试工具.md`).
