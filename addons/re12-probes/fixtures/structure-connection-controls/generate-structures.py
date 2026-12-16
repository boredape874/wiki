"""Generate small two-block structure palettes for the console test."""
from pathlib import Path
from runpy import run_path
import sys

source = Path(__file__).resolve().parent.parent / "structure-data-controls" / "generate-structures.py"
helpers = run_path(str(source))
dest = Path(sys.argv[1]) / "structures" / "scprobe"
dest.mkdir(parents=True)
for label, block, states in [
    ("fence", "oak_fence", {}),
    ("pane", "glass_pane", {}),
    ("wall_default", "cobblestone_wall", {}),
    ("wall_explicit", "cobblestone_wall", {"wall_connection_type_east": (8, "short")}),
]:
    root = helpers["structure"]()
    root["size"] = (9, (3, [2, 1, 1]))
    payload = root["structure"][1]
    payload["block_indices"] = (9, (9, [(3, [0, 0]), (3, [-1, -1])]))
    payload["palette"][1]["default"][1]["block_palette"] = (9, (10, [
        {"name": (8, "minecraft:" + block), "states": (10, states), "version": (3, 18168865)}
    ]))
    with (dest / (label + ".mcstructure")).open("xb") as output:
        output.write(b"\x0a\0\0" + helpers["value"](10, root))
