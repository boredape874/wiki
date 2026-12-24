# Entity mask probes, Windows 1.26.71.1

Generators for the packs behind `native-notes/render-masks/findings.md`. Python 3.10+, NumPy and Pillow. Every generator writes `OUT/bp` and `OUT/rp`; with `LEVEL_DAT WORLD TITLE` it also writes an importable world made from that level.dat.

| File | Pack |
| --- | --- |
| `states.py OUT` | order, stencil bits, faces and ops, depthFunc, particles |
| `order.py OUT` | order across entities, stencil write mask, stencil lifetime |
| `clip.py OUT GEOMETRY ANIMATIONS TEXTURE` | eight clipping methods on one model |
| `bake.py RP_IN RP_OUT NAME CLIP=CLOCK,...` | converts a resource pack to the mask pass plus `depthFunc: Equal` |
| `compact.py METHOD RP_IN RP_OUT NAME CLIP=CLOCK,...` | converts a resource pack with two time textures (`timemap`) or with keyframes only (`clamp`, `vanish`, `squash`) |
| `alternatives.py OUT LABEL=NAME@RP@SUMMON_TIME@DEATH_TIME,...` | live and frozen test entities for packs made by `compact.py` |
| `portal.py BAKED_RP OUT` | test entities around a baked pack |
| `sample.py ADDON_DIR` | writes `addons/entity-clip-plane` |

`clip.py`, `portal.py` and `alternatives.py` were measured with a model that is not in this repository. Use a disposable flat creative world. `/function clear` removes the probe entities.
