# Entity mask probes, Windows 1.26.71.1

Generators for the packs behind `native-notes/render-masks/findings.md`. Python 3.10+, NumPy and Pillow. Every generator writes `OUT/bp` and `OUT/rp`; with `LEVEL_DAT WORLD TITLE` it also writes an importable world made from that level.dat.

| File | Pack |
| --- | --- |
| `states.py OUT` | order, stencil bits, faces and ops, depthFunc, particles |
| `order.py OUT` | order across entities, stencil write mask, stencil lifetime |
| `clip.py OUT GEOMETRY ANIMATIONS TEXTURE` | eight clipping methods on one model |
| `bake.py RP_IN RP_OUT NAME CLIP=CLOCK,...` | converts a resource pack to the mask pass plus `depthFunc: Equal` |
| `portal.py BAKED_RP OUT` | test entities around a baked pack |
| `sample.py ADDON_DIR` | writes `addons/entity-clip-plane` |

`clip.py` and `portal.py` were measured with a model that is not in this repository. Use a disposable flat creative world. `/function clear` removes the probe entities.
