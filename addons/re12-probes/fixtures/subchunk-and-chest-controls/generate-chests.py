"""Create ordinary chest comparison structures for a dedicated world."""
from pathlib import Path
from runpy import run_path
import sys

source = Path(__file__).resolve().parent.parent / "structure-data-controls" / "generate-structures.py"
helpers = run_path(str(source))
dest = Path(sys.argv[1]) / "structures" / "scc"
dest.mkdir(parents=True)
for name in ("stone", "farmland", "lit_furnace"):
    for use_block in (False, True):
        identifier = "minecraft:" + name
        item = {"Name": (8, identifier), "Count": (1, 1), "Damage": (2, 0), "Slot": (1, 0)}
        if use_block:
            item["Block"] = (10, {"name": (8, identifier), "states": (10, {}), "version": (3, 18168865)})
        data = helpers["structure"](chest=[item])
        with (dest / (name + ("_block" if use_block else "_name") + ".mcstructure")).open("xb") as output:
            output.write(b"\x0a\0\0" + helpers["value"](10, data))
