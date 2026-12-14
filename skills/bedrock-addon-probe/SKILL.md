---
name: bedrock-addon-probe
description: Build and validate a clean-room Minecraft Bedrock behavior/resource pack or reproduce a JSON UI, Script API, or renderer behavior in a disposable test world.
---

# Bedrock add-on probe

1. Pick one observable and a negative or positive control. Record game edition/build, API module versions, experiments, and the renderer or GUI scale if relevant. Match the official schema and baseline sample version. Do not infer stable support from Preview.
2. Work in the authorized add-on directory or a separate worktree. Make minimal original assets; do not install tooling, change another world, or publish results without scope for that action.
3. Build using the repository's normal pack entry point. Verify both pack IDs, their dependency edge, and actual activation in the named single-player test world. Treat manifest or Content Log errors as a failed setup, not a behavioral result.
4. For a JSON UI comparison, use the same RP order, host fixture, viewport, and input in the tester and game. Compare visibility, rectangles, and interaction results. For static binary claims, record build/hash and bounded evidence separately; a disassembly observation is not an in-game measurement.
5. Measure controls first, run the treatment, and repeat when the result is timing-sensitive. Log input, outcome, conditions, and limitations. Keep `verified`, `contradicted`, and `unmeasured` distinct. Refuse to infer rendering from a successful API call alone.
6. Report tests, exact files, and remaining blockers. Confirm before removing the disposable world or installed packs. Do not change user skills or global configuration automatically.
