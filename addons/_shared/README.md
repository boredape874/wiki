# Shared Ore UI look

Every example addon draws its JSON UI with the same Ore UI palette and parts, taken from the community "Minecraft - Ore UI Style" Figma file.

- `ore-ui.mjs`: colors (`ORE`), button tones (`KIND`) and parts (`bevel`, `card`, `well`, `navRow`, `divider`, `heading`, pixel `icon`s). Every part is built from `textures/ui/White` images tinted with `color`, so no texture files are needed. Generators import it as `../../_shared/ore-ui.mjs`.
- `palette.json`: the same colors as hex, for docs and for addons whose UI JSON is written by hand. Regenerate it after changing `ore-ui.mjs`.

Sizes follow the Figma file at 1 GUI px = 4 Figma px: a raised button is a 1 px outline, a face, a 2 px bottom shadow, a 1 px top and left shine and a 1 px right and bottom edge.

This folder has no `bp`/`rp`, so the addon build skips it.
