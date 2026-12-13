# 넷이즈 가이드 대조: 클라이언트 리버싱 결과

`tasks-reverse.md`의 R-N01부터 R-N09까지를 국제판 Windows 클라이언트 `Minecraft.Windows.exe` 1.26.65에서 정적으로 읽은 결과다. 주소는 따로 적지 않으면 1.26.65의 것이고, 1.26.70.3에서도 본 것은 따로 적는다. 게임을 실행한 실측은 없다.

- 판정은 넷이즈 맞음, 위키 맞음, 국제판에 없음, 판단 불가 가운데 하나다. 위키에 아직 없는 내용이라 어느 쪽도 고르기 어려우면 넷이즈 주장이 국제판 코드와 맞는지로 판정한다.
- `추정`이라고 적은 것은 코드에서 끝까지 확인하지 못한 해석이다.
- 15자 이하의 짧은 문자열은 명령어 안의 상수로 나뉠 수 있다. 짧은 이름은 8바이트 상수로도 찾아 보고 없을 때만 없다고 적었다.

## 요약

| ID | 항목 | 판정 |
|---|---|---|
| R-N01 | `netease` 문자열, 넷이즈 확장 식별자 | 국제판에 없음 |
| R-N02 | `depthBiasOGL`, `slopeScaledDepthBiasOGL`, `vrGeometryShader` | 국제판에 없음 |
| R-N02 | `geometryShader`, 머티리얼 기본값, 목록 파일, `FANCY` | 넷이즈 맞음 |
| R-N02 | `+`, `-` 병합 순서 | 넷이즈 주장은 국제판과 다름 |
| R-N02 | `stencilRefOverride` 0의 뜻 | 판단 불가 |
| R-N03 | 렌더러 키 대부분 | 넷이즈 맞음 |
| R-N03 | `#item_mod_value`, `#item_mod_id`, `#item_micro_item_value`, `#player_uuid` | 국제판에 없음 |
| R-N04 | `is_modal` 기본값 | 위키 맞음(false) |
| R-N04 | `cache_screen` | 넷이즈 맞음(닫을 때 보관). 다시 쓰는 쪽은 판단 불가 |
| R-N04 | `close_on_player_hurt`, `load_screen_immediately`, `gamepad_cursor_deflection_mode`의 효과 | 판단 불가 |
| R-N05 | flip_book 필드 | 위키 맞음. `initial_frame`은 국제판에 없음 |
| R-N06 | `dropdown` 타입 | 넷이즈 맞음 |
| R-N06 | `layout`, `sixteen_nine_layout`, `mul_lines`, `anim_porecess_bar` 타입 | 국제판에 없음 |
| R-N07 | `이름:숫자` 텍스처 이름 | 넷이즈 맞음. 크래시 여부는 판단 불가 |
| R-N08 | `%%` | 넷이즈 맞음(위키 TXT-17과 같음) |
| R-N08 | 중국어가 있으면 unicode로 강제 | 위키 맞음(추정) |
| R-N09 | 개발 메뉴 이름, `MCRESERVER` | 국제판에 없음 |
| R-N09 | `MC_SERVER`, `Streaming Pool` | 넷이즈 맞음(문자열 있음) |

## R-N01 식별자 일괄 대조

판정: 넷이즈 확장은 국제판에 없음.

- `netease`는 1.26.65와 1.26.70.3 모두 ASCII와 UTF-16, 대소문자 구분 없이 0건이다.
- `identifiers.md`의 909개 가운데 264개는 두 버전 중 하나 이상에 글자가 있고, 609개는 둘 다 없고, 36개는 너무 짧아 가리지 못했다. 전체 목록은 `identifiers-client.md`에 있다.
- 특히 확인하라고 한 이름:

| 이름 | 1.26.65 | 1.26.70.3 |
|---|---|---|
| `use_colormap`, `preload_textures_list`, `flipbook_textures_items`, `optionalAlpha`, `query.is_connect`, `query.mod.`, `netease_model`, `NETEASE_SKINNING` | 없음 | 없음 |
| `water_fog_distance`, `water_surface_transparency` | 있음 | 있음 |
| `client_entity` | `minecraft:client_entity`, `minecraft:atomic_client_entity`와 정규식의 일부로만 있음 | 같음 |

- BDS에는 없지만 클라이언트에는 있는 이름에는 `SKY_COLOR`, `atlas_tile`, `blend_frames`, `ticks_per_frame`, `materials/common.json`, `models/mobs.json`, `ui/_ui_defs.json`, `grid_rescaling_type`, `clip_state_change_event`, `ignore_lighting`, `#armor_trim_pattern`, `#disable_head_follow_mouse`, `#force_dirty_animation`이 있다. 이들은 넷이즈 전용이 아니다.

결론: 위 표에서 없음인 이름은 중국판 전용으로 적는다. `blocks.json`의 `client_entity` 키도 홀로 쓰인 문자열이 없으므로 국제판이 읽는 키로 적지 않는다.

## R-N02 머티리얼 필드

근거 함수: 파서 `0x144df2730`, 생성자 `0x144df1f40`, 셰이더 경로 `0x145a4fed0`과 `0x144df5f00`, `defines` `0x145a4f310`과 `0x145a52060`, 샘플러 목록 `0x144df5730`, 파일 로더 `0x1453f4210`, JSON 병합 `0x1403e1a30`.

### 필드

- 국제판에 없음: `depthBiasOGL`, `slopeScaledDepthBiasOGL`, `vrGeometryShader`. 1.26.70.3에도 없다.
- 넷이즈 맞음: `geometryShader`를 `vertexShader`, `fragmentShader`와 함께 읽는다.
- `depthBias`(`+0x178`)와 `slopeScaledDepthBias`(`+0x17c`)를 읽고, 생성자의 기본값은 둘 다 0이다. 부호를 뒤집은 값이 `+0x1a0` 쪽 상태에 들어간다. `오프셋 = slopeScaledDepthBias*m + depthBias*r` 식은 GPU 쪽 계산이라 파서에서 확인되지 않는다.

결론: 위키의 `depthBias`, `slopeScaledDepthBias` 기본값은 0으로 채울 수 있다.

### 기본값

판정: 넷이즈 맞음. 생성자가 넣는 값이다.

| 필드 | 기본값 |
|---|---|
| `textureFilter` | 0 (Point) |
| `textureWrap` | 0 (Repeat) |
| `msaaSupport` | 1 (NonMSAA) |
| `primitiveMode` | 2 (TriangleList) |
| `blendSrc`, `blendDst`, `alphaSrc`, `alphaDst` | SourceAlpha, OneMinusSrcAlpha, One, OneMinusSrcAlpha |
| `depthFunc` | 3 (Less) |
| `stencilRef` | 0 |
| `stencilReadMask`, `stencilWriteMask` | 0xffffffff |
| `stencilRefOverride` | false |

`msaaSupport`는 전역 설정(`*(0x1528c21f0)+0xc`)이 1이면 파일 값과 상관없이 1로 덮인다.

### stencilRefOverride

판정: 판단 불가. 파서는 불리언으로 읽어 `+0x19e`에 넣고, `stencilRef`가 있으면 기준값 두 칸(`+0x19c`, `+0x19d`)을 채우면서 이 값을 1로 바꾼다. 0일 때 렌더러가 버퍼의 현재값을 쓰는지는 소비 코드를 읽지 못했다.

### 병합 순서

판정: 넷이즈 주장(덮어쓰기 전부, 추가 전부, 삭제 전부)은 국제판과 다르다.

1. 로더는 같은 경로의 머티리얼 파일을 팩마다 읽어 JSON 단계에서 먼저 하나로 합친다. 객체는 재귀로 합치고 같은 키는 나중에 합친 값이 이긴다. 키는 `:` 앞부분만 비교하므로 `entity_alphatest`와 `entity_alphatest:entity`는 같은 항목이고, 나중 키 이름이 남는다.
2. 배열은 합집합이 아니다. 나중 배열을 그대로 쓰고, 먼저 있던 배열이 더 길 때만 남는 뒷자리를 덧붙인다. 그래서 두 팩이 같은 머티리얼에 `+defines`를 적으면 같은 자리의 앞 팩 값은 사라진다.
3. 합친 JSON에 `defines`, `+defines`, `-defines`를 한 번만 적용한다. 머티리얼 본문에서는 `defines`가 있으면 `+defines`, `-defines`를 읽지 않고, 없으면 `+`, `-` 순서로 적용한다.
4. `samplerStates`는 그대로의 키가 있으면 그것을, 없으면 `+samplerStates`를 읽는다. `-samplerStates`를 읽는 코드는 없다.
5. 파일 `version`의 주 번호가 0인 옛 형식은 `defines`를 읽고, 없을 때 `+defines`만 읽는다.

팩을 합치는 차례는 리소스 목록의 끝에서 앞으로 간다. 끝이 우선순위가 낮은 팩이라는 것은 추정이다.

결론: `+/-`가 `defines`, `states`, `samplerStates`에만 붙는다는 설명은 `-samplerStates`를 빼면 맞다. 팩끼리의 순서는 위 1, 2로 적는다.

### 목록 파일과 FANCY

판정: 넷이즈 맞음. `materials/common.json`을 늘 읽고, 플래그에 따라 `materials/fancy.json`이나 `materials/sad.json`을 이어 읽는다(`0x14088a500`, `0x1408c1d90`). 로딩 막대용 로더 `0x1409045d0`은 `common.json`만 쓴다. 목록의 항목은 `path`, `defines`, `+defines`, `-defines`를 읽고, 셋을 이 순서대로 모두 적용한다. `tag`를 적으면 `key "%s" is no longer supported, please remove` 문구를 낸다. `FANCY`는 정의 이름표를 보는 `0x14bb6a340`에 있다.

## R-N03 렌더러 키

판정: 아래 표의 키는 넷이즈 맞음. 렌더러 이름과 클래스의 짝은 생성 함수 `0x141c6c8e0`이 이름을 비교한 뒤 만드는 객체의 가상 함수표로 맞췄다. `paper_doll_renderer`와 `inventory_item_renderer`는 이름 분기와 읽는 함수의 키로 짝지었다.

| 렌더러 | 읽는 함수 (1.26.65) | 같은 키를 읽는 함수 (1.26.70.3) | 읽는 키 |
|---|---|---|---|
| `inventory_item_renderer` | `0x145752e60`, `0x145755e00` | `0x14a523230` | `#fade_in_icon_time_seconds`, `#item_lodestone_tracking_handle`, `#banner_patterns`, `#banner_colors`, `#shield_base_color`, `#shield_is_active`, `#decorated_pot_sherds`, `#serialized_actor_pose`, `#armor_trim_material` |
| `flying_item_renderer` | `0x144c90bd0` | `0x14e637bb0` | `flying_item_count`와, 뒤에 0부터 세는 번호가 붙는 `flying_item_id_aux`, `flying_item_origin_position_x`, `flying_item_origin_position_y`, `flying_item_origin_scale`, `flying_item_destination_position_x`, `flying_item_destination_position_y`, `flying_item_destination_scale`. `flying_item_user_data`도 있다 |
| `panorama_renderer` | `0x14575bf80` | `0x14a52b6a0` | `#texture`, `#texture_file_system`, `#uv_offset_x`, `#gesture_mouse_delta_x`, `#scroll_button_release`, `#can_scroll_left`, `#can_scroll_right` |
| `animated_gif_renderer` | `0x144c71d60` | `0x145e7d2a0` | `#gif_path`, `#pause_gif` |
| `qr_code_renderer` | `0x141579070` | `0x14a539810` | `#qr_code_content`. 생성할 때 `background_color`, `foreground_color`를 읽는다 |
| `bohr_model_renderer` | `0x144c76da0` | `0x145e82200` | `proton_count`, `neutron_count`, `electron_count`, `init_model` |
| `enchanting_book_renderer` | `0x144c8d270` | `0x14e634350` | `#open` |
| `name_tag_renderer` | `0x14575b2c0` | `0x14a52a980` | `#playername`, `#x_padding`, `#y_padding` |
| `live_player_renderer` | `0x145759040`에서 부르는 `0x14575af20` | `0x14a52a580` | `#look_at_cursor` |
| `progress_bar_renderer` | `0x145767360` | `0x14a538bb0` | `is_storage_bar`, `is_durability`, `drop_shadow`, `round_value`, `#touch_progress_bar_visible`, `#progress_bar_visible`, `#progress_bar_current_amount`, `#progress_bar_total_amount` |
| `paper_doll_renderer` | `0x145763270`, `0x14575f0d0` | `0x14a533eb0`, `0x14a52fd40` | `#skin_rotation`, `#set_target_rotation`, `#pack_id`, `#skin_idx`, `#skin_name`, `#animation_to_play`, `#animation_to_play_when_done`, `#sound_to_play`, `#disable_head_follow_mouse`, `#force_dirty_animation`, `#custom_rot_y`, `#gesture_delta_source`, `#gesture_mouse_delta_x` |
| `actor_portrait_renderer` | `0x144c6f330` | `0x145e7a8c0` | `actor_id`, `scale_x/y/z`, `rotate_x/y/z`, `translate_x/y/z`, `use_live_animation`, `rotate_mode`(값 `auto`), `skin` |

예외:

- 국제판에 없음: `#item_mod_value`, `#item_mod_id`, `#item_micro_item_value`. 두 버전 모두 없다.
- 국제판에 없음: `#player_uuid`. 두 버전 모두 문자열도 상수도 없다. 컨트롤 속성 `use_uuid`는 있다(`0x14575e640`). 위키 `docs/design/hidden-elements/actor-portrait-renderer.mdx`는 이 키를 `paper_doll_renderer`의 키로 두 곳에 적고 있어 고쳐야 한다.
- `#force_skin_update`는 1.26.65의 `0x145763270`이 읽지만 1.26.70.3에는 문자열이 없다.
- `skin` 안의 `variant`, `mark_variant`도 `0x144c6f330`이 읽는다. 위키의 실측과 맞는다.

결론: 위키 렌더러 문서에 위 키를 코드 근거로 적을 수 있다. 키마다의 화면 효과는 여기서 확인하지 않았다.

## R-N04 screen 속성

근거: 속성을 읽는 곳은 `0x141c6c8e0`, 값은 화면 정의 객체의 `+0x18`, `+0x19`, `+0x1a` 비트다. 화면 쪽에서 이 객체를 얻는 함수는 `0x144cbf6f0`이고 부르는 곳은 52곳이다.

| 속성 | 기본값 | 비트 | 쓰는 코드 |
|---|---|---|---|
| `is_modal` | false (`0x141c74451`) | `+0x18` 0x20 | 값을 돌려주는 가상 함수 `0x144cd2560` |
| `close_on_player_hurt` | false | `+0x19` 0x08 | 값을 돌려주는 가상 함수 `0x144ccdf70` |
| `cache_screen` | false | `+0x19` 0x20 | `0x144cd3190` |
| `gamepad_cursor` | false | `+0x19` 0x40 | 여러 입력 처리 함수가 `+0x19`의 0x40을 검사 |
| `gamepad_cursor_deflection_mode` | false | `+0x19` 0x80 | `0x144cc6380` |
| `load_screen_immediately` | false | `+0x1a` 0x01 | 찾지 못함 |

- `is_modal`: 위키 맞음. 키가 없으면 false다. 넷이즈의 true는 국제판에 맞지 않는다. 1.26.70.3의 false는 위키 HOST-54(NB-408)에 있다.
- `cache_screen`: 넷이즈 맞음. `0x144cd3190`은 값이 false면 컨트롤 트리를 없애는 쪽으로 넘기고, true면 트리를 `0x14056f870`으로 넘겨 화면 이름을 키로 하는 맵에 넣는다. 같은 맵에 넣는 다른 호출은 `0x14058cfe0`이다. 맵에서 다시 꺼내는 코드는 찾지 못해 다시 여는 시간이 줄어드는지는 판단 불가다.
- `close_on_player_hurt`: 판단 불가. 값을 읽는 코드는 화면 가상 함수표의 `+0xa8` 칸 하나뿐이고, 그 칸을 부르는 곳을 특정하지 못했다.
- `load_screen_immediately`: 판단 불가. 저장만 확인했고 읽는 코드를 찾지 못했다. 몇 프레임 늦게 연다는 설명도 확인하지 못했다.
- `gamepad_cursor_deflection_mode`: 값을 읽는 `0x144cc6380`은 세 곳(`0x144c81d94`, `0x144cb1f30`, `0x144ccdaf4`)에서 불린다. `selection_wheel`에 꼭 필요한지는 판단 불가다.

## R-N05 flip_book 필드

판정: 위키 맞음. `initial_frame`은 국제판에 없음(두 버전 모두).

flip_book 파서(`0x141c627f0`의 3번 갈래)가 읽는 키와 기본값은 다음과 같다.

| 키 | 기본값 |
|---|---|
| `fps` | 0 |
| `frame_count` | 1 |
| `frame_step` | 1.0 |
| `reversible` | false |
| `looping` | true |
| `orientation` | 확인하지 않음 |

`initial_uv`는 `0x141c5ea13`에서 따로 읽는다. 모든 애니메이션에 공통인 키(`0x141c5ced0`)는 `duration`, `next`, `destroy_at_end`, `wait_until_rendered_to_play`, `play_event`, `end_event`, `reset_event`, `easing`, `resettable`이다.

결론: ANI-09의 이름이 맞다. 넷이즈의 `frame_count`, `fps`, `reversible`도 국제판에 있다.

## R-N06 컨트롤 타입과 오류 문구

근거: 타입 이름표 `0x1400ef620`.

- 넷이즈 맞음: `dropdown`은 타입이다.
- 국제판에 없음: `layout`, `sixteen_nine_layout`, `mul_lines`, `anim_porecess_bar`는 이름표에 없다. `layout`이라는 낱말은 다른 문자열에 있지만 타입 이름이 아니다. 나머지 셋은 exe 전체에 없다.
- 이름표에서 읽은 타입: `button`, `custom`, `dropdown`, `edit_box`, `factory`, `grid`, `image`, `input_panel`, `label`, `panel`, `screen`, `scrollbar_box`, `scroll_track`, `scroll_view`, `slider`, `slider_box`, `stack_panel`, `toggle`, `selection_wheel`, `image_cycler`, `label_cycler`, `tooltip_trigger`. 번호 2의 이름은 읽지 못했다(`collection_panel`로 추정).

오류 문구(두 버전 모두):

| 넷이즈 문구 | 국제판 문자열 |
|---|---|
| `Type not specified (or @-base not found) for control` | `Type not specified (or @-base not found) for control: %s` |
| `Type (X) not recognized for control` | `Type '%s' not recognized for control: %s` |
| `Control name could not be resolved` | 없음 |

## R-N07 텍스처 이름 `이름:숫자`

판정: 넷이즈 맞음. 크래시 여부는 판단 불가.

- 블록 텍스처를 찾는 `0x1468070d0`은 이름을 정규식 `^(\w+):([0-9]+)$`(`0x14f83d62d`)과 비교한다. 맞으면 `:` 앞을 텍스처 이름으로 다시 찾고, 뒤 숫자를 그 항목의 변형(`textures` 배열) 번호로 쓴다. 번호는 0부터 세고, 변형 수 이상이면 0번을 쓴다.
- 이름 전체를 `terrain_texture.json` 키로 먼저 찾지 않는다. 정규식이 먼저이므로 `xx:123` 꼴의 키는 그 이름으로 찾을 수 없고 `xx`를 찾는다.
- `xx`에 요소가 없으면 `Terrain texture <%s> doesn't have any elements. Using the missing texture.`를 남기고 `missing`을 쓴다.
- 숫자는 `strtol`로 읽는다. 32비트 정수를 넘으면 `stoi argument out of range` 예외를 던진다. 이 함수 안에서 예외를 잡는 코드는 확인하지 못했고, 실제로 게임이 꺼지는지는 실행해 봐야 한다.
- 같은 정규식을 쓰는 `0x146a3ad50`도 이름과 번호를 나눈다. 이 함수는 번호를 16비트로 저장한다.
- 1.26.70.3에도 같은 정규식이 `0x150ba8960`에 있고 `0x145f89770`, `0x14626ef40`이 쓴다.

결론: 위키 `docs/rendering/textures-and-atlases.mdx`에 "블록 텍스처 이름 `이름:번호`는 `textures` 배열의 번호를 고르는 문법이므로, 키 이름을 `글자:숫자` 꼴로 짓지 않는다"를 더할 수 있다. `\w`는 영문, 숫자, `_`만 맞으므로 `.`이나 `-`가 든 이름에는 적용되지 않는다.

실측 제안: `textures` 배열이 둘 이상인 항목을 블록 `material_instances`에서 `이름:1`로 부르기, 그리고 `이름:99999999999`를 넣었을 때 게임이 꺼지는지 보기.

## R-N08 `%`와 글꼴

- `%%`: 넷이즈 맞음. 위키 TXT-17이 같은 내용을 코드(NB-547)와 실측으로 담고 있다. 다만 국제판에서는 서식 문자가 아니라 현지화 토큰 처리 때문이고, `localize: false`면 `%`가 그대로 보인다.
- 중국어가 있으면 `font_type`이 unicode로 강제: 위키 맞음(추정). 위키 TXT-03의 1.26.70.3 실측에서 `smooth`는 한글도 자기 글꼴로 그렸고, `MinecraftTen`은 글꼴에 없는 글자가 있으면 글 전체가 기본 비트맵 글꼴로 바뀌었다. 글꼴에 글자가 있는지로 갈리는 동작이라 강제 전환과 다르다. 중국어 글자로 실측한 것은 없고, 글꼴을 고르는 코드는 이번에 읽지 않았다.

## R-N09 개발 메뉴와 스레드 이름

- 국제판에 없음: `Weather Editor`, `Geometry Editor`, `Mob Debug`, `Block Debug`, `Level Debug`, `MCRESERVER`. 두 버전 모두 없다.
- 넷이즈 맞음: `MC_SERVER`(`0x14f7cadac`, 함수 `0x1410489e0`은 상수로도 담는다)와 `Streaming Pool`(`0x14f5a1ea0`)은 두 버전 모두 있다. 스레드 이름으로 쓰이는지는 추정이다.
