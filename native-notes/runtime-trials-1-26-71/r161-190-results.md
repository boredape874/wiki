# R161-R190 field results (Windows 1.26.71.1, 1920x1080, GUI scale 4, graphics_mode 2 = Vibrant Visuals, quality preset 2, upscaling off, bloom 1)

Method: one imported .mcworld per pack (flat, creative, flying at 0 100 0, noon, clear, sendcommandfeedback off), 3 reps per ID, full-res BitBlt capture 7 s after the command. Means of 13x13 px at the center of each patch. World chart: 8 colour patches (row 1) and 16 gray patches (row 2). HUD chart: same layout top left. wsat/hsat = mean over the 8 colour patches of (max channel - min channel). All 3 reps agree within 0.3 (wsat) and 1 level (gray).

Reference neutral (161A-166A, 185A, 21 captures): wsat 103.9-104.0, gray ramp mean 74, 71, 76, 85, 96, 107, 116, 125, 133, 138, 146, 151, 157, 163, 166, 170. HUD hsat 157.5, HUD gray 9..247 in steps of 17. In VV the world chart is already hazed relative to the HUD chart.

## R161 gray (saturation 0)
- World wsat 0.0 in 3/3 (every colour patch has R = G = B). Gray ramp 74..183 (slightly brighter top end than neutral 170).
- HUD hsat 157.5 and HUD gray unchanged. observed.

## R162 channel tint
- B gain green 1.6: green raised on every gray patch, proportional to brightness (+13 on the darkest patch, +38 on the brightest), wsat 110.2.
- C offset green +0.12: green +8 on the darkest patches, +2 on the brightest; wsat 103.0. Gain acts on highlights, offset on shadows. observed (matches the expectation).

## R163 contrast
- B contrast 2: ramp spread 59..199 (neutral 74..170), wsat 146.6, still 16 distinct gray levels.
- C contrast 4: ramp 42..249; patches 9-15 at 234-249 (5 patches within 2 levels of white), colour patches all near white (wsat 19.5). Saturation of both ends, not banding into new steps: not a posterize effect.

## R164 luminance ranges (pack fixed per native reading: shadowsMax 0.5, highlightsMin 2)
- B shadow (gain .4/.75/1.6): gray patches 0-3 turn blue (e.g. 56/63/92 vs 74/70/77), patches 5+ unchanged; transition at patch 4 (mean 96).
- C highlight (gain 1.6/.65/.35): patches 6+ turn red-orange (131/100/100 ... 196/142/130), patches 0-4 unchanged; transition at patch 5-6 (mean 107-116).
- D split: both, patch 4 stays near neutral (92/91/108). observed: brightness-based pseudo colour works.

## R165 tone mapping (generic in A)
- wsat: generic 103.9, hable 87.5, reinhard 88.9, aces 92.8. Gray ramp ends: generic 74-170, hable 70-179, reinhard 86-198, aces 63-217. ACES widest range, reinhard brightest blacks, hable least saturation.

## R166 gamma
- B 1.6: ramp 48-148 (darker), wsat 108.4. C 2.8: ramp 96-186 (lighter), wsat 97.6. Dark-end separation: B patches 0-3 = 48, 46, 50, 59; C = 96, 94, 99, 109.

## R185 HUD compositing
- 185A neutral and 185B gray: world wsat 104.0 -> 0.0, HUD hsat 157.5 -> 157.5 and HUD gray identical, 3/3. Colour grading changes the world only; the JSON UI HUD keeps its colours. observed (native prediction: UI drawn to a separate target after ColorPostProcessing).
- In all 14 graded packs the HUD chart is identical to neutral.

## Neutral scene batch (one world, 3 reps, capture 7 s after the command; animated IDs 2 s of frames)
- R169 bloom: luminance of a ring 1-4 blocks outside the emitter 79.0-81.2 with bloom_strength 0, 133.7-134.5 with 1 (3/3). Glow spreads outward from the bright square only. observed (light spill, bloom option only).
- R170A plain PNG: identical numbers to R169 (no difference between plain texture and the 169 emitter). 170B hdr pack not run yet.
- R171 front plate: chart contrast (stddev) 48.8 without plate, 32.8 with plate (3/3): uniform veil, no blur visible. FOV change part not done.
- R172 normal maps: A flat and B slope look the same at capture time; the moving band shows through the plate unshifted. No refraction seen (native: refraction unsupported).
- R173 roughness 0 / 128 / 255: no visible difference in the background behind the plate.
- R174 fog: B short fog (4-18 blocks) fades the near chart and hides the far chart; detail inside the near chart stays sharp (contrast loss, no blur).
- R175 frosted layers: chart stddev 1 layer 32.8, 2 layers 33.2-36.7, 4 layers 37.4-37.5. No spatial mixing visible.
- R176 noise: B static and C moving noise add a blocky pattern over the plate; the chart behind keeps its edges.
- R177A baseline HUD captured; B (manual effects) not run.
- R181A: world moving band and HUD chart side by side captured. R181B / R184C unsupported per native (no scene colour sampler for pack materials).
- R182A: reflective surface not in view at the scripted camera; hold (needs a manual aim, reflection quality Medium+).
- R183: B upscaling_percentage 50 makes the world chart edges much softer (edge mean 87 -> 8.6) while the HUD chart edge stays 21-27; gfx_upscaling 1 at 100 % shows no change (87). Plain lower resolution, no cell mosaic. HUD unaffected. observed.
- R184: A moving band and B fixed polygon overlay captured; B draws a fixed cell pattern on top of the scene, it does not follow scene colours.
- R190A cost, neutral VV scene, 60 s: 7939 frames, MsBetweenPresents p50 6.39 / p95 12.78 ms, GPU p50 6.42 / p95 12.79 ms. 190B gray not run yet.

## Gray and hdr packs
- R186 server form (A neutral, B gray, 3 reps each, before / open / after Escape): the form has no dim backdrop over the rest of the screen; HUD is hidden while it is open. In B the world turns gray but the form keeps its colours (green button, red / green / blue label text), same as R185. The panel body is dark and shows the world chart faintly through it. After closing, the scene returns to the pre-form capture. observed.
- R190B gray, 60 s: 8248 frames, p50 6.32 / p95 12.45 ms (A neutral 6.39 / 12.78). Colour grading profile has no measurable frame cost.
- R170B hdr pack: ring luminance 79.0-79.2 bloom off, 133.7-133.8 bloom on: identical to the plain PNG in 170A. No HDR-specific glow difference seen at this exposure.

## Not run / hold
- R167 / R168 biome-dependent grading (border pack): needs a walk across a biome border; not run yet.
- R172 FOV part of R171B, R177B manual effects, R178 portal, R179 nausea (needs a consenting operator), R180 underwater, R182 reflection aim, R187B settings screen, R188 form cycle with runtime switch, R189 two devices: hold.
- R181B / R184C: unsupported on the ordinary client (native).
- Settings restored after the run: graphics_mode back to 1, bloom 1, upscaling 100 %, gfx_upscaling 0.

## R183 follow-up: upscaling_mode at Resolution 50 and 100 (3 reps each, static capture 6 s after the command, then a 600 px look while capturing)
- Edge mean over the world chart, static: Resolution 50 upscaling_mode 0 (TAAU per native) 5.26-5.34, mode 1 (Bilinear) 8.09-8.11; Resolution 100 mode 0 14.10-14.14, mode 1 14.08-14.11.
- At Resolution 100 the two modes differ by mean 1.03 per pixel, below the rep-to-rep difference of the same mode (1.31): no measurable difference, consistent with the native reading that the upscaler is skipped at 100 %.
- At Resolution 50 mode 0 is softer than mode 1 when static. This does not match the expectation that TAAU is sharper when still; the mode-to-name mapping is from the native reading and was not checked on screen. Rotation ghosting not analysed yet (frames kept).

## R172 follow-up: slope normal tilted along Y (kit art.mjs, 3 reps at noon and at time 0)
- Plate luminance, upper band / lower band: noon A 145.4-145.6 / 134.0-134.2, B 145.5-145.7 / 134.0; time 0 A 99.8-100.1 / 87.1, B 99.8 / 87.1. Flat and tilted normals give the same values within 0.3.
- With the sun overhead or at the horizon the tilted half does not brighten: by the native test logic the normal map of the texture_set is not applied to this entity plate. R173 roughness (same plate) stays unexplained by placement alone. Metal MER and 45 degree plate variants not run.
- Metal check (test build, not kept): slope plate with MER [255,0,0] against the flat glass plate, 3 reps. Time 0: RGB upper / lower band A 90.2/97.7/107.3 and 77.5/83.0/100.4, B 90.2-90.3/97.8-97.9/107.2-107.3 and 77.5-77.9/83.0-83.1/100.1-100.4 (same). Noon: B differs from A by up to 8 levels, but A itself varies by the same amount between reps (moving band crosses the sample area). No metal response: the plate's texture_set as a whole appears unused, not only the normal layer.
- Edge profile across a dark/light step of the world chart (row y 640, x 953-964), 3 reps: Resolution 50 Bilinear (mode 1) 73 -> 121 -> 154 -> 163, a 2-3 px ramp with no overshoot past the light plateau (164); Resolution 50 TAAU (mode 0) 71 -> 83 -> 101 -> 131 -> 155 -> 163, a 4-5 px ramp; Resolution 100 a 1 px step. By the native criterion the Bilinear path shows no sharpening overshoot (RCAS off or too weak to see). TAAU frame-by-frame settling after a camera stop not measured.
- Lamp at night (time 18000, bloom 0, unchanged pack, 3 reps): lamp centre RGB 68.1/73.1/88.3, black frame 12.8/11.0/12.1. The centre looks moonlit blue-gray like an unlit white surface and does not glow: the MER emissive channel (255) of the alpha-test lamp is not applied either.
- MERS format check (test build, not kept): slope plate texture_set format_version 1.21.30 with metalness_emissive_roughness_subsurface [255,0,0,0] at time 0, 3 reps: B 90.2/97.7-97.8/107.3 and 77.5-77.6/83.0/100.4, same as glass A (r2, r3; A r1 taken before the time change settled). The newer format does not change the result.
- Vanilla set check (test build, not kept; vanilla creeper files taken from the installed archive by the native side): same 8x5 plate, A texture path textures/entity/creeper/creeper (vanilla set), B pack copy of creeper.png without a set, C pack copy with a copied set (format 1.21.30, MERS .tga). Game-side screenshots, plate region mean RGB, 3 reps: time 0 A 69.0-69.1/109.5/83.9, B 69.0/109.5/83.8-83.9, C 69.0/109.5/83.7-83.9; time 18000 A = B = C = 42.9/67.9/52.2. No difference at all: even the vanilla set does not reach this custom vv: entity. Next step per native: move the plate to a vanilla minecraft: client entity override.
- Vanilla entity check (test build, not kept): pack file textures/entity/armor_stand.texture_set.json (format 1.21.30, color "armor_stand", MERS a pack PNG of [0,255,255,0]) with an unchanged minecraft:armor_stand, VV on, time 18000, bloom 0, 3 reps each. With the pack the armor stand renders with the magenta/black missing-texture pattern (mean RGB 31.9-32.0/20.0-20.1/38.2-38.4) and does not glow; without the pack it shows its normal wood texture (46.4-46.6/49.2-49.4/39.5-39.7). The pack texture_set does reach the vanilla entity (it replaces the vanilla set, and its color layer "armor_stand" is not resolved from the pack), while the same kind of set never changes the custom vv: plates. Conclusion for R172 / R173: PBR layers are not applied to the custom vv: entities in this kit.
