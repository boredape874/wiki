# re10 probes

Round 10 probe packs. One behavior pack (`bp-main`) and one resource pack (`rp-main`) cover six items, V-01 to V-06. The script prints every result as an in-game message with a `[V-0n]` prefix and to the content log with a `RE10` prefix. Each test is started with `/scriptevent`.

Assumed minimum: game 1.26.60 (`min_engine_version` 1.26.60, `@minecraft/server` 2.4.0, no experiments). `bp-main/entities/player.json` is the vanilla 1.26.60.5 player (bedrock-samples tag `v1.26.60.5`, format 1.26.30) with three additions; on 1.26.70 it lacks only the 1.26.70 sulfur cube knockback entry.

## Install

1. Open `re10-probes_v1.0.0.mcaddon` so both packs are imported.
2. Create a new test world: Creative, cheats on. V-02 clears your inventory, and V-01 replaces the player entity, so do not use a world you care about.
3. Activate `re10 bp main` (behavior) and `re10 rp main` (resource) on the world. Accept the prompt that the world needs the resource pack.
4. Settings > Creator: turn on Content Log GUI (errors and warnings). Record any content log line that names `re10`, `dialogue`, `cubemap`, `client_biome` or `camera_preset`.
5. Enter the world. The content log shows `RE10 loaded` when the script starts.

The resource pack declares `"capabilities": ["pbr"]`, so Vibrant Visuals stays selectable while it is active.

## What the packs contain

| Item | Files |
| --- | --- |
| V-01 | `bp-main/dialogue/re10.json` (scene `re10_probe`), `bp-main/entities/player.json` (vanilla player + `"minecraft:npc": {}` + component group `re10:npc_block` with a `minecraft:interact` whose `on_interact` has only a `filters` test `other` is `player`, no event) |
| V-02 | script only |
| V-03 | script only |
| V-04 | `bp-main/cameras/presets/re10_free_tilt.json` (`inherit_from: minecraft:free`, `rot_x: 30`) |
| V-05 | `rp-main/textures/environment/overworld_cubemap/cubemap_0.png` to `cubemap_5.png`. Each face has its own colour, a large digit, the words TOP, BOTTOM, LEFT, RIGHT in image space, and a black triangle in the image's top-left corner |
| V-06 | `rp-main/cubemaps/re10_a.json` (`re10:cube_a`), `rp-main/cubemaps/re10_b.json` (`re10:cube_b`), `rp-main/biomes/plains.client_biome.json` (vanilla + `cubemap_identifier: re10:cube_a`), `rp-main/biomes/desert.client_biome.json` (vanilla + `cubemap_identifier: re10:cube_b`) |

V-06 settings in the two cubemap files:

| Field | `re10:cube_a` (plains) | `re10:cube_b` (desert) |
| --- | --- | --- |
| `ambient_light_illuminance` | `{"0.0": 100, "0.5": 0.1}` | `{"0.0": 0.1, "0.5": 100}` (keys swapped) |
| `sky_light_contribution` | 0 | 1 |
| `directional_light_contribution` | 1 | 0 |
| `affected_by_atmospheric_scattering` | true | false |
| `affected_by_volumetric_scattering` | true | false |

## Measurement script

### V-01 NPC dialogue with the player as NPC

Needs a second player (LAN or split screen) for steps 3 to 5. Without one, fill only rows a and d and write n/a for the rest.

1. Run `/scriptevent re10:v01`. Record the `hasComponent` value and the `/dialogue open` result line.
2. Record whether a dialogue window opens, the NPC name shown ("Probe NPC"), whose portrait is shown, and whether the text has two lines. The message `[V-01] on_open_commands ran (source=...)` should appear. Press "Run button" and record `button_commands ran`; close the window and record `on_close_commands ran`. Note the `source=` value.
3. Second player, in Survival and not an operator if possible: right-click (or tap) the first player. Record what opens (dialogue window, NPC editor, nothing) and whether the `on_open_commands` line appears.
4. Run `/scriptevent re10:v01block on`, then repeat step 3. Record what opens.
5. Run `/scriptevent re10:v01block off` and repeat step 3 once more to confirm it opens again.
6. With the block on, repeat step 1 and record whether `/dialogue open` still works.

### V-02 `hasitem` rules

1. Run `/scriptevent re10:v02`. It clears your inventory, then gives emerald x3 (hotbar 0), potion data 5 (hotbar 2), diamond x2 (inventory 4), selects the empty hotbar 8, and runs 24 selector cases, two hopper minecart cases and two `/clear` value lines.
2. Each line reads `got X want Y` with PASS or FAIL. T = matched, F = no match, E = command error (the error text follows in brackets). `!T` means the claim holds if the result is anything but a match. VALUE lines have no expectation; record the value.
3. Record the summary line and copy every FAIL and VALUE line (the full list is also in the content log).

### V-03 written book via `minecraft:book`

1. Run `/scriptevent re10:v03`.
2. Record each line: component present, `setContents`, `signBook`, the ASCII 16/17 title control, the "스크립트" title, the longest accepted Hangul title, the 15-Hangul claim line, the page length lines and the 50/51 page lines. For any `throw`, copy the reason (for example `ExceedsTitleLength`).
3. Open "Probe Book" from your inventory. Record whether `§c` red, `§9` blue and `§l` bold render, whether `\n` breaks lines and whether the blank line on page 2 shows. If a Hangul-titled book was given, record whether its title and Hangul page render.

### V-04 `/controlscheme` with camera presets

1. Run `/scriptevent re10:v04`. It takes about 3 seconds and prints one line per preset: `LPRS CR PR CRS PRS` = `locked_player_relative_strafe`, `camera_relative`, `player_relative`, `camera_relative_strafe`, `player_relative_strafe`. `o` accepted, `x` command error, `x0` successCount 0, `?XX` accepted but the player reads back XX. `clear->XX` is the scheme read back after `/controlscheme @s clear`.
2. Copy all seven lines into the table.
3. Hands-on, for each accepted combination you want to feel: `/scriptevent re10:v04set <preset> <scheme>`, for example `/scriptevent re10:v04set minecraft:free camera_relative`. The action bar then shows `rx ry scheme`. Record: does the mouse or swipe turn the view, does a cursor appear (`*_strafe` on PC), which way WASD or the joystick moves the player, does `rx` stay at 0, can you break or place a block above or below head height, and on mobile whether a second joystick appears. Finish with `/scriptevent re10:v04set clear`.

### V-05 sky cubemap face order

1. Video settings: Vibrant Visuals off (Fancy), clouds off, render distance 8 or less. `/time set noon`.
2. Run `/scriptevent re10:v05`. The camera moves 800 blocks up and holds six views for 5 seconds each: NORTH, EAST, SOUTH, WEST, UP, DOWN. The title names the direction and which way the screen top points. For each view record the face digit, the label nearest the screen top, and whether the words read normally or mirrored.
3. Run `/scriptevent re10:v05 low` (same tour at eye height) and confirm the four horizontal faces match step 2.
4. Turn clouds on and run the tour once more: record whether clouds draw in front of the cubemap. Note whether fog at the horizon hides the cubemap or the cubemap covers it.
5. `/time set midnight`, run the tour: record whether the sky is as bright as at noon. Repeat steps 2 and 5 with Fast graphics if you want both modes.
6. Switch Vibrant Visuals on and run the tour once: record whether the same faces appear.

### V-06 Vibrant Visuals `cubemap_settings` via client biome

1. Video settings: Vibrant Visuals on. Clouds on.
2. Go to a plains biome (`/locate biome plains`, then `/tp`). Stand in the open.
3. Run `/scriptevent re10:v06`. Record the biome line (`cubemap from this pack`), then for each of noon, sunset, midnight and sunrise (5 seconds each) record sky brightness (bright / dim / dark), colour (orange at sunset?), whether a horizon band is visible, and whether your hand and the clouds change brightness with the sky.
4. Repeat in a desert biome (`re10:cube_b`).
5. Repeat in a control biome with no file in this pack, for example forest.
6. Record any content log error about `cubemap` or `client_biome`.

If the claim holds: plains is bright at noon and dark at midnight with an orange sunset and a horizon; desert is the reverse (dark at noon, bright at midnight, because its keys are swapped), not orange at sunset and without a horizon; the control biome looks vanilla; hand and cloud brightness do not follow the cubemap illuminance.

## Results

Fill in one copy per device. Leave a cell empty if not measured.

Device / OS: PC (RTX 3070) / Windows 11 Home  Game version: 1.26.70.3  Graphics mode: per row (`graphics_mode` 0 = Fast, 1 = Fancy, 2 = Vibrant Visuals)  Date: 2026-12-14

Screenshots are in [results/](./results/). The game language was Korean and the window was 1920x1080. Both packs were copied into the development pack folders and attached to a new world, because `.mcaddon` has no file association on this PC. Input was sent by an automation tool. On joining the world, chat showed "one or more resource packs or behavior packs failed to load", with no matching line in the content log; every probe still ran.

Rows marked "code" come from reading the 1.26.70.3 Windows client, which contains the built-in server logic. Details are in [native-notes/re10-probes-1-26-70.md](../../native-notes/re10-probes-1-26-70.md).

| Item | Check | Expected if claim holds | Result | Notes |
| --- | --- | --- | --- | --- |
| V-01 a | `/dialogue open @s @s re10_probe` opens window with player in NPC slot | opens, successCount 1 | successCount 1. Survival: the "Probe NPC" dialogue window opens. Creative: the NPC editor window opens instead | Survival window: title "Probe NPC", two text lines, "Run button", portrait is the player's own model. `hasComponent("minecraft:npc")` is false in both modes. `v01-survival-dialogue.png`, `v01-creative-npc-editor.png` |
| V-01 a2 | on_open / button / on_close commands ran, `source=` | all three lines appear | Survival: all three, `source=minecraft:player KimPresent`. Creative editor: none | "Run button" also closes the window, so `on_close` follows it at once |
| V-01 b | second player right-clicks first player | NPC dialogue window opens | n/a | no second client |
| V-01 c | same with `re10:v01block on` | nothing opens | n/a | no second client |
| V-01 d | `/dialogue open` with block on | still opens | still opens | Survival; on_open and on_close lines appear too |
| V-01 code | client binary: NPC checks, interact, `/dialogue open` | (record) | `/dialogue open` needs exactly one NPC that has the NPC component, a player within a horizontal distance limit, and a known scene. It does not check the entity type or `minecraft:interact` | matches rows a and d. Interacting with any entity that has the component, players included, opens the dialogue; an operator in Creative gets the editor. An interact entry without an event still counts as a valid interaction and is registered ahead of the NPC one, so row c (blocked) is likely, but the code that picks between them was not found |
| V-02 | summary line | all PASS | 24/24 PASS | |
| V-02 | FAIL lines (copy) | none | none | `data=0..5` and `data=!0` are syntax errors; `data=-1` parses and does not match |
| V-02 | VALUE: slot without location / air mainhand / `/clear` lines | (no expectation) | E / F / both successCount=1 | the slot error says that `location` is not specified |
| V-02 code | client binary: selector parser and filter | (record) | keys are `item`, `data`, `quantity`, `location`, `slot`. `quantity` and `slot` take `n`, `n..`, `..n`, `a..b` and `!`; `data` takes one integer. `quantity` defaults to `1..` and is compared with the sum over all matching slots | matches the 24 cases. Errors are `commands.hasitem.fail.` + `noItem`, `slotNoLocation`, `invalidData`, `invalidQuantity`, `invalidSlot`. Without `location` it counts inventory, hotbar, offhand, armor and the cursor item. Single-slot locations need `slot` to include 0. In the code an unknown location name acts like no location; not measured |
| V-03 | component on `written_book`, setContents, signBook | ok | all ok, `isSigned=true`, 2 pages | |
| V-03 | ASCII title 16 / 17 | ok / ExceedsTitleLength | ok / ExceedsTitleLength | the script as committed does not measure the limit rows: `sign()` and the page checks keep only the component, and every call throws "ItemStack being invalid". The limit rows come from an installed copy whose `fresh()` keeps each ItemStack in an array |
| V-03 | longest accepted Hangul title (chars, reason of first failure) | under 16 (claim) | 5 chars (15 UTF-8 bytes); 6 throws ExceedsTitleLength | "스크립트" (4) is accepted |
| V-03 | 15-Hangul title | throws | throws ExceedsTitleLength | |
| V-03 | pages: 256/257 ASCII, 85/86/256 Hangul, 50/51 pages | ok/throw, ?, ok/throw | ok/ExceedsMaxPageLength, ok/ExceedsMaxPageLength/ExceedsMaxPageLength, ok/ExceedsMaxPages | 85 Hangul are 255 UTF-8 bytes, 86 are 258 |
| V-03 | colours, bold, line breaks render in the book | render | all render, the blank line too | the Hangul title and page render. `v03-*.png` |
| V-03 code | client binary: limits in the component and in the book edit packet | (record) | title 16, page 256, both in UTF-8 bytes; 50 pages. Errors are `ExceedsTitleLength`, `ExceedsMaxPageLength`, `ExceedsMaxPages` | matches the rows above. A RawMessage page is measured by the length of its JSON text, keys included; not measured in game. The server handler for the book edit packet compares neither the title nor the page length; whether packet reading limits them was not checked |
| V-04 | `minecraft:first_person` line | only LPRS (o) (implied) | `LPRS=o CR=x0 PR=x0 CRS=x0 PRS=x0` | a refused scheme gives successCount 0, not a thrown error |
| V-04 | `minecraft:third_person` line | only LPRS (o) (implied) | `LPRS=o CR=x0 PR=x0 CRS=x0 PRS=x0` | |
| V-04 | `minecraft:third_person_front` line | only LPRS (o) (implied) | `LPRS=o CR=x0 PR=x0 CRS=x0 PRS=x0` | |
| V-04 | `minecraft:free` line | all five o | `LPRS=o CR=o PR=o CRS=o PRS=o` | |
| V-04 | `minecraft:follow_orbit` line | LPRS CR PR o; CRS PRS x | `LPRS=o CR=o PR=o CRS=x0 PRS=x0` | |
| V-04 | `minecraft:fixed_boom` line | all five o | `LPRS=o CR=o PR=o CRS=o PRS=o` | |
| V-04 | `re10:free_tilt` line (inherits free) | same as free | `LPRS=o CR=o PR=o CRS=o PRS=o` | |
| V-04 | `clear->` value | LPRS on every preset | LPRS on all seven | |
| V-04 | mouse/swipe turns view only in LPRS | yes | yes, in the sense of relative mouse turning | hands-on rows use `minecraft:free`. The camera stays still in every scheme. LPRS turns the player by mouse movement, CR and PR ignore the mouse, CRS and PRS turn the player to face the cursor |
| V-04 | cursor appears in `*_strafe` (PC); second joystick (mobile) | yes | PC: cursor shown in CRS and PRS, hidden in LPRS, CR and PR. Mobile: n/a | W and D with the camera facing south: CR and CRS move south and west (camera axes); CR also turns the player that way. LPRS and PRS move along the player's own axes. PR: W walks forward, D only turns the player |
| V-04 | rx fixed at 0 outside LPRS | yes | CRS and PRS: 0 at once. CR and PR: the old rx (20) stays until the first movement key, then 0 | at rx 0 a left click breaks only the block at eye height, not the ones above or below it, and a right click places only at eye height (placing checked in CRS) |
| V-04 code | client binary: allowed schemes per preset, `clear` | (record) | the allowed lists are fixed in code and equal the measured ones; a custom preset takes the list of the first built-in preset it inherits from. `clear` sets the preset's default scheme | the default is LPRS for the six built-in presets. A custom preset whose `control_scheme` is allowed uses that as its default, so `clear` would give it instead; not measured. On a preset change, a scheme set by command stays if the new preset allows it |
| V-05 | NORTH / EAST / SOUTH / WEST digit | 0 / 1 / 2 / 3 | 0 / 1 / 2 / 3 | same in the `low` tour. Fancy, clouds off |
| V-05 | UP / DOWN digit | 4 / 5 | 4 / 5 | |
| V-05 | label at screen top per view, mirrored text? | TOP on side faces, not mirrored (seen from inside) | side faces upright, UP has TOP at the screen top (south), DOWN upright with north up. Nothing mirrored | the cube is not centred on the camera: at pitch 0 the screen centre is near BOTTOM and TOP is out of view, and face 4 looks smaller than face 5 |
| V-05 | clouds drawn over cubemap | yes | yes | Fancy at y 202 (`v05-fancy-noon-clouds-low-*`), Fast and VV in the DOWN view |
| V-05 | cubemap covers horizon fog | yes | yes (Fancy) | distant terrain takes the fog colour, the sky right behind it is the plain cubemap. `v05-fancy-noon-ground-fog.png` |
| V-05 | noon vs midnight brightness (Fancy / Fast) | same | same / same | sampled face colours are identical, for example (200, 40, 40) on NORTH |
| V-05 | faces shown under VV | (record) | same faces, same orientation | colours are tone mapped |
| V-06 plains | noon / sunset / midnight / sunrise | bright / orange / dark / - | bright / pink-orange haze / dim / fairly bright | face lettering at y 100: (251,241,241) / (243,222,212) / (150,147,156) / (235,227,230). VV, clouds on, view to the west |
| V-06 plains | horizon visible | yes | yes, a haze band over the cubemap | band: light blue at noon, pink-orange at sunset, near black at midnight. `v06-y100-plains-*` |
| V-06 desert | noon / sunset / midnight / sunrise | dark / not orange / bright / - | a little dimmer / orange tint / brightest / orange tint | lettering: (233,209,186) / (242,206,169) / (250,221,189) / (244,207,167). Noon is dimmer than midnight but not dark. The tint is there at midnight and sunrise too, so it is not a sunset colour |
| V-06 desert | horizon visible | no | no | the face reaches the terrain. `v06-y100-desert-*` |
| V-06 control | looks vanilla | yes | no: the pack's cubemap also covers the sky in forest | forest has no haze band, dims at midnight and has no strong tint. `v06-y100-control-forest-*` |
| V-06 | hand and clouds brightness follow cubemap | no | no | desert hand: (210,121,73) at noon, (82,53,31) at midnight while the sky is brightest; clouds darken at midnight as well |
| V-06 | content log errors | none | none | complete log read after closing the game |

## Not covered

- V-01: dialogue fields beyond those listed, and the NPC editor limit claim.
- V-05: stretching of a non-square face image (replace one PNG with a 2:1 image by hand to test it).
- V-06: one image for all biomes and transparent clouds under VV are only observed, not isolated.

The [independent retained-stack probe](../re12-probes/fixtures/palette-book/scripts/main.js) reproduces the title and page boundaries on Windows BDS 1.26.65.1 and compares the stack with a barrel-slot readback. The original Windows 1.26.70.3 client observations above retain their original provenance. [BDS results](../re12-probes/results/bds-palette-book-1-26-65-1.json).
