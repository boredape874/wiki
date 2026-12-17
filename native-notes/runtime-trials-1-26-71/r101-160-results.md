# R101-R160 field results (Windows 1.26.71.1, 1920x1080, GUI 480x270 = scale 4, keyboard+mouse)

World: imported .mcworld per kit, flat creative, cheats on, noon fixed, mobs off.
Packet counts: client capture, direction in, SetTitle. Each setTitle call = 2 packets (times + title).

## R101 (3 reps each, identical every rep)
- A: 200 calls, 402 SetTitle packets, 5222 bytes. Bar width = x*0.048 px, steps of 1 px (not snapped to GUI units).
- B: 44 calls, 90 packets, 1166 bytes. Integer % label same as A by construction; bar lags A by up to 77 units of 0.01% = 3.7 px = 0.92 GUI unit (largest gap 2004->2092).
- C: 40 calls, 82 packets, 1062 bytes. % change delayed up to 4 ticks.
- status: pass (B keeps label and 120-cell bar, 78% fewer packets/bytes); sub-cell pixel lag is the residual.

## R107 (3 reps each, identical)
- A [10,11,10,12]: PLAIN shows late 10; GUARDED holds 11 then 12. pass.
- B [uw998,uw999,ux001,uw998,ux002]: both panels show old-generation 998 at step 4; GUARDED does not reject an older generation. Recovered at step 5. fail (as predicted).
- C [999,000,500,499,999]: GUARDED accepts 999->000 wrap, rejects 0->500 (delta exactly 500), accepts 0->499, rejects 499->999. PLAIN follows all.
- bytes: A 5 titles 206 B, B/C 6 titles 252 B.

## R102 (3 reps each, fast GDI capture ~190 grabs/s)
- A: bar jumps between 20/80/40/95/10 (98/382/193/452/51 px), one frame per step, no intermediate widths. 27 distinct frames per run.
- B: main bar identical to A; lower trail outline already at the new length in the same frame. No clip animation frames, no previous-color ghost. 27 distinct frames (same as A). fail (no interpolation), as predicted.
- C: server midpoints appear (240, 287, 320, 249 px). 67.5 and 52.5 show as 320 and 249 px = 67 and 52 (fraction truncated). 45-47 distinct frames.

## R116 (3 reps each)
- A (40 ticks) and B (3 ticks): panel only ever at two positions (client x 660 and 1140, 480 px = 120 GUI apart); no intermediate frame in any run. A 3+2 switches, B 34+33. No animation plays in either; reversal mid-animation cannot occur. fail for the animation hypothesis (native predicted the same).

## R118
- Original kit: the red dot never hides in A or B (only hides together with green at region edge). Pack defect: track1 #visible read #quantity that was not in its own bindings (native reading). status hold for the original kit.
- Fixed kit (track1 bindings = fields + view): red hides and shows every 20 ticks, 6 reappearances per run. On reappearance it is at the same x as green mid-cycle (e.g. 99, 80 px), so hiding does not restart its animation. A |dx| <= 1 px (4-5 frames of ~145 with 1 px), B dx = 0 always. 3 reps each. pass for both (no drift beyond 1 px); a shared parent removes the 1 px jitter.

## R119 (3 reps each)
- A: 10 titles (+off), 11 distinct frames, no blank frame. Label is centered so the text extent moves (56-139, 44-151, 32-163, 68-127 px).
- B: 74 titles (+off), every intermediate count drawn, no blank frame; 7x the titles of A.
- C: 0099/0100/1000/0009 with fixed 4-digit extent 40-155 px; no blank frame. pass. Zero-padded 4 digits as native predicted.

## R110 (3 reps each)
- A, B (fixed UV atlas), C (clipped panel): red/green/blue/yellow, 10 changes, 12 distinct frames per run, one frame per change. B and C pixel-identical to A inside the square (0 pixels differ > 30). No bleed, no wrong color. pass for B and C as display alternatives (not evidence of dynamic UV). Frame time not measured.

## R114 (3 reps each)
- A fixed width (e.g. "101"), B separator ("1/0/1"), C bit integer ("5"): LEDs decode 0..7 twice and 0..3 with no error in every run. 21 titles each; bytes A 522, B 562, C 482 (C 8% smaller than A). pass for all three; decoding cost not measured.

## R120 (3 reps each)
- A texture swap and B white image with color layers: background and "Tier n" text change color in the same frame, 10 changes, 12 distinct frames, A and B pixel-identical. 0 mismatched frames. pass for B as a replacement.

## R125 (mode label top-left shows the raw title; content log GUI turned off)
- F1 hide/show, pause menu open/close, death screen + respawn: marker kept in A and B, 3 reps each.
- Dimension change (tp to nether and back): A marker gone after the change and never returns (3/3). B marker gone, back within 40 ticks after each change (3/3).
- Leave world and rejoin: marker absent after rejoin in A and B before any new command (1 rep each); the BP session ends on leave.
- pass for B on in-session recovery; title state does not survive dimension change; no auto resume after rejoin.

## R103 (3 reps x targets 4328, 1, 10000; selection read from ModalFormResponse packets)
- A single slider 0..9990 + 10 toggles: one form, server to client ModalFormRequest 160443 bytes, response 67-72 bytes. Track is client y 220..900 (680 px); value = round((y-220)*9990/680), 14.69 values per px, 681 reachable values (19-point sweep confirmed: 221->15, 514->4319, 899->9975, 900->9990). Mouse wheel and arrow keys do not move it. 4328 reached with R=4319 + toggle 8 (3/3). 10000: drag to the thumb's visual bottom (y 899) gave R=9975 and row 9985 (1 mis-selection); dragging past the track end gives 9990 (3/3). Derived from the sampled mapping: 3190 of 10000 ids have no reachable R in [id-10, id-1] at 1080p GUI scale 4 (first is id 11..15).
- B 100 x 100 sliders then a 10-button form: 43,27 -> row 0 = Item 04328 (3/3), 0,0 -> 00001, 99,99 -> one-button form with 10000 (3/3). Two round trips: requests 232 + 635 bytes, responses 16 + 6 bytes. Slider 7.71 px per value, every value reachable.
- C 10 x 100 x 10: 4,32,7 -> 4328, 0,0,0 -> 1, 9,99,9 -> 10000 (3/3). Requests 313 + 635 bytes, responses 18-19 + 6 bytes.
- 0 mis-selections in B and C; A loses exact reach for about 32% of ids with mouse drag. B and C cost 2 round trips and about 870-950 bytes instead of 160 KB.

## R104 (start 4320, third row)
- A: clicking the third row only turns its toggle green; no ModalFormResponse within 2 s and the form stays open (3/3). Send then gives 1 response [4320, toggle 2 true] = id 4323 (3/3).
- C: ActionForm "Rows 4320", clicking the third button closes the form at once with 1 response, selection 2 = id 4323 (3/3 with the cursor moved before the click).
- Input caveat (not a game finding): with the MCP feed mouse, a click sent without a move after a new form opened did not land where the last move put the cursor. ActionForm C: selection 0 instead of 2 (4/4). Fixed list-click B with the cursor parked on row 2 before the form opened: row 6 showed hover and toggle 6 (4327) was submitted (2 runs), one run gave no submit. The OS cursor was on the other monitor. All runs above move the cursor right before each click; the stationary-cursor case needs a real mouse to judge.

- B original list-click (row_toggle mappings [menu_select -> menu_select, menu_select -> submit_custom_form]): click toggles only, no response within 2 s, form stays open (5/5). Send then returns toggle 2 = 4323 in 4 runs; in the first run after world entry the click turned on toggle 0 (4321) instead (1/5, cause not known).
- B fixed (row_toggle mappings [menu_select -> submit_custom_form] only, per native reading): one click turns the row's toggle on and submits in the same press; 1 response [4320, toggle 2 true] = 4323, form closed (hud_screen) within 2 s (3/3). pass.

## R109 (3 reps each; Next pressed 10 times 500 ms apart, the 5th press followed by a second click 80 ms later = 11 clicks; BitBlt capture of the form)
- A ActionForm reopened per page: 10 ModalFormRequest + 10 ModalFormResponse every run (the extra click is lost). Each page change shows 176-250 ms with no form at all (sky at the title bar), 9 gaps per run, plus a fade of about 200 ms on each side; every form is visible about 420-480 ms. The double click only lengthens the 5th form (about 650 ms), no extra response.
- B one CustomForm (data-driven UI, Ore UI route /gameplay/data-driven) with an ObservableString label: 1 ClientBoundDataDrivenUIShowScreen, then ServerBoundDataStore per click (11, 10, 11) and ClientBoundDataStore (12, 11, 12). The panel is on screen in every captured frame (25-30 distinct frames, 0 without panel). Final label Page 11, 9, 10. Packets and the content log agree: onClick ServerBoundDataStore 11, 9, 10 (UpdateCount contiguous), each followed within 40 ms by the Page n text update, one script callback per packet, no rejection. The lost clicks never left the client (run 2 lost both clicks of the double and one later click). Clicks were injected with the MCP feed mouse, so a real-mouse run is needed before calling it a game behaviour.
- The MCP screenshot tool does not capture the data-driven UI layer; BitBlt does.

## Frame time method (render, cost)
PresentMon 2.6.0 on Minecraft.Windows.exe for 10 s inside each 30 s run (vsync on, about 72-82 Hz). p50/p95 of MsBetweenPresents; MsCPUBusy and MsGPUTime track it closely. Window not focused, second monitor.

## R126 (3 reps each; 16-cell row 6 blocks ahead at eye level)
- A block body only: flat blue bar. B block + port entities and C entity only: connectors drawn; B and C shapes match (88 of 180000 px differ in the bar crop).
- MsBetweenPresents p95: A 28.3 / 34.1 / 21.6, B 34.7 / 28.2 / 22.4, C 31.1 / 26.3 / 24.3 ms (p50 12.2-14.9). The run-to-run spread (about 12 ms) is larger than any A/B/C difference: no measurable cost difference at 16 cells. Missing parts: none seen.

## R127 (3 reps each; same angle at 8, 24, 48 blocks, then 4 crossings between 23 and 25)
- A keeps every plate at all distances. B equals A at 8 and 23, and draws the plain bar without plates at 24, 25 and 48. Every crossing toggles detail cleanly in B (12/12 at 23 = detail, 12/12 at 25 = plain); A unchanged.
- p95: A 28.5 / 27.2 / 28.4, B 26.1 / 26.8 / 26.3 ms; p50 13.5 vs 13.1. B about 1.5 ms lower p95 in all 3 pairs, within the R126 run spread.

## R128 (3 reps each; 16 cells, row straddles the chunk boundary x = 0, yaw -40..40 in 10 degree steps from 16 blocks)
- A 16 entities (AddActor 16, 11.7 KB), B 4 entities (AddActor 4, 2.9 KB). Visible bar extent identical in A and B at all 9 yaws (3/3): no bundle vanished early at the view edge in this range.
- p95: A 27.1 / 25.2 / 24.2, B 24.8 / 25.9 / 27.6 ms: no measurable difference.

## R129 / R130 (3 reps each; 16 entities, a mask step every 10 ticks)
- Script writes (content log): 129A 3840, 129B 960; 130A 3840, 130B 1008.
- SetActorData sent: 129A 424-480 packets, 11.0-11.8 KB; 129B 488-512 packets, 9.0-9.2 KB. 130A 416-448 packets, 10.9-11.4 KB; 130B 484-496 packets, 9.2 KB. The packet count follows the entity-tick updates, not the number of writes; bytes drop by about 20% with B. 130A rewrites unchanged values and still costs more bytes than 130B.
- Display: 12 s capture each, 16 distinct shapes in A and B; 129A and 129B show the same 16 shapes, 130A and 130B the same 16 (130B one extra start frame). 0 decode errors.
- p95 22.8-28.1 ms except one outlier (129A r1: 91 frames, p50 108 ms, game throttled); no measurable difference.

## R111-R113, R115 cost packs (3 reps each; one world per pack, 400 titles per run, PresentMon 12 s, working set after)
p95 MsBetweenPresents per rep (p50 in brackets for the first rep):
- 111A shown 48.3 / 43.1 / 50.0 (18.1); 111B visible false 52.5 / 33.2 / 38.6 (18.4); 111C ignored 36.2 / 31.9 / 49.4 (15.0); 111D alpha 0 32.1 / 30.7 / 26.3 (14.7); 111E off screen 29.7 / 36.3 / 28.7 (14.5). 111A-E ran first in the batch with the highest and noisiest numbers; 111D/E lowest. Order effect not separated: hold for a ranking.
- 112 shared expression: 10 rows A 24.8 / 25.1 / 33.5, B 23.7 / 22.7 / 24.0; 100 rows A 25.3 / 24.2 / 22.4, B 23.7 / 23.7 / 23.5; 300 rows A 27.4 / 23.6 / 24.0, B 25.0 / 22.5 / 23.2. B equal or up to 1-2 ms lower; within spread. At 300 rows the list runs past the bottom of the screen (rows cut at GUI 4).
- 113 row reuse: A 22.3 / 22.7 / 23.5, B 22.9 / 23.8 / 23.0: no difference. Wrong-id check across page changes not done (hold).
- 115 density at GUI 4 only: A 25.6 / 21.4 / 23.8, B 23.2 / 22.8 / 23.0: no difference. Other GUI scales and aspect ratios not run (global option, hold).
- Working set 3.7-4.1 GB in every pack; no pack-specific memory change visible.

## R117 (3 reps each; first button pressed on every screen)
- A row index kept: first id per screen initial 4328, reverse 5673, even 8656, odd 8655, return 4328 (3/3). 3 of 5 screens show a different id.
- B id kept: 4328, 4328, 4328, odd 1 (4328 not in the odd list, falls back to row 0), return 4328 (3/3). Each screen is one ActionForm round trip (response 6 bytes). The result follows the server logic; the client keeps no scroll state between forms.

## R151 (3 reps each; form open, then forward held 1.5 s, hotbar key 4, Escape)
- A default form: movement vector 0 in every 4-tick sample, position unchanged, hotbar stays on slot 1, HUD hidden. One Escape closes the form (UserClosed).
- B overlay-pass (absorbs_input false, render_game_behind, is_showing_menu false): movement vector nonzero in 7 samples, player moves 3.0-6.7 blocks, hotbar key reaches the game (slot 4 after close). Crosshair visible, hotbar hidden while the form is up. The long_form size/anchor override is applied in size only (form sits left of center, not right_middle). Escape opens the pause menu on top of the form; a second Escape closes both (UserClosed).

## R152 (3 reps each; 3 presses on the form button)
- A: one response (selection 0), form closes, run ends (3/3).
- B / C (overlay-pass-repeat): the form button shows its hover state under the pointer but mouse clicks (feed mouse and the ui_click tool, which uses the same input) give no response in 9/9 presses per mode; the form stays open until Escape (UserClosed). Same result with should_steal_mouse true (test build, reverted). Reopen timing cannot be measured: hold until a real mouse or touch check, sent to native.

## R156 (3 reps per drag; drag in 12 steps, then submit)
- A parallel sliders: horizontal drag on X 960 -> 1200 gives [81,50]; on Y gives [50,81]. A diagonal drag moves only the slider pressed first. If the release point leaves that slider's 128 px row (X row y 232-360, Y row 360-488), the value goes back to its start: X drag ending at y 360 keeps 81, ending at y 400 or 440 gives [50,50]; Y drag ending at y 400 or 470 keeps 81, ending at 312 gives 50.
- B cross sliders: at the crossing the vertical Y slider is on top. From the center, a vertical drag to y 300 gives [50,4]; a horizontal or diagonal drag from the center gives [50,50] (Y grabbed, released outside its column). On the X arm away from the center, 800 -> 1250 gives [95,50]; a vertical drag on the X arm gives [50,50]. One pointer never changes both axes.

## R157 A (PC mouse only, 3 reps each; B not run)
- Mouse drag 160 px upward that starts on a row button closes the form with a selection (index 2 once, 0 twice): on PC the drag is taken as a button press, the list does not scroll first.
- Wheel 3 ticks over the list: the list stays at the top (capture), same as the R103 wheel result; the following click at Mark 2's row returned index 0 in 3/3 (feed-mouse selection artifact seen before, not trusted).
- Scroll vector is a touch question: hold for the mobile run, with B.
- Native check (test build, not kept): overlay-pass-repeat with is_showing_menu true. Clicks on the form button now return responses (selection 0, i 0 and i 1), movement vector stays 0 while held forward (139/139 samples): is_showing_menu alone switches between screen input (clicks) and game input (movement), as native read. After a click the form disappears within 106-312 ms of the capture start; the third click got no response while the form was drawn. Reopen latency not measured precisely: hold.
- Kit fix kept: server_form.json main_screen_content size 100% x 100%. With it the overlay-pass form sits at the right edge (right_middle, offset -10) as designed.

## R124 (3 reps each; east neighbour column x 1 z 0 sampled every 4 ticks; player break, player place, /setblock stone, /setblock air about 3 s apart)
- A own cache, TTL 36 ticks: every change appears only on a TTL refresh (age of the old cached value 36 at the flip, 11/11 flips).
- B shared cache with playerBreakBlock / playerPlaceBlock invalidation: player break shows up early (old value age 16, 20, 24 ticks), player place early (32 ticks in 3/3), /setblock changes on the TTL refresh (36, 6/6). Expected result: events only cover player edits; command edits still wait for the TTL.
- No exceptions or unloaded reads in either mode.

## R105 hold (needs real map item IDs from a filled map; not created in this run). R106 / R123 hold as before.

## R154 (3 reps each; forward, back, left, right held 1 s each)
- A: all four vectors reported, player moves 4.3-4.5 blocks on each axis.
- B Movement permission off: vectors still reported (all four in r3; 2-4 directions in r1/r2 where the session started late), x stays 0.50, z within 0.5-1.37 (residual drift at the start of r1 only). Movement comes back after the session (next A run moves normally). observed: vector kept while displacement is 0.

## R153 / R155 and the other pad rows: need the touch HUD buttons; hold for the mobile run.
