import json
import shutil
import struct
from pathlib import Path

ROOT = Path(__file__).parent
PACK_ID = "7c1e5b90-3a4d-4f62-9b08-2d6f8e1a5c%02d"
VERSION = [1, 0, 0]
LAYOUTS = {
    "loose": (["loose"], False),
    "archive": (["archive"], True),
    "both": (["loose", "archive"], True),
    "both_plain": (["loose", "archive"], False),
}


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf8", newline="\n")


def hud(pack, row, source):
    label = {"type": "label", "text": f"{pack}: {source}", "localize": False, "layer": 50,
             "size": ["default", "default"], "anchor_from": "top_left", "anchor_to": "top_left",
             "offset": [60, 90 + row * 12]}
    return {"namespace": "hud", "root_panel": {"modifications": [
        {"array_name": "controls", "operation": "insert_back", "value": [{f"cpl_{pack}": label}]}]}}


def brarchive(files):
    entries, body = b"", b""
    for name, value in files.items():
        data = json.dumps(value, separators=(",", ":")).encode()
        entries += struct.pack("<B247sII", len(name), name.encode(), len(body), len(data))
        body += data
    return struct.pack("<QII", 0x267052A0B125277D, len(files), 1) + entries + body


def manifest(index, name, module, optimized=False, **extra):
    header = {"name": name, "description": "Pack layout control", "uuid": PACK_ID % index, "version": VERSION,
              "min_engine_version": [1, 26, 70]}
    if optimized:
        header["pack_optimization_version"] = "0.1.0"
    return {"format_version": 2, "header": header,
            "modules": [{"uuid": PACK_ID % (index + 1), "version": VERSION, **module}], **extra}


def main():
    for folder in ("resource_packs", "behavior_packs", "behavior_pack"):
        shutil.rmtree(ROOT / folder, ignore_errors=True)
    for row, (pack, (sources, optimized)) in enumerate(LAYOUTS.items()):
        root = ROOT / "resource_packs" / f"cpl_{pack}"
        dump(root / "manifest.json", manifest(10 + row * 2, f"Layout {pack}", {"type": "resources"}, optimized))
        if "loose" in sources:
            dump(root / "ui" / "hud_screen.json", hud(pack, row, "loose"))
        if "archive" in sources:
            (root / "__brarchive").mkdir(parents=True)
            (root / "__brarchive" / "ui.brarchive").write_bytes(brarchive({"hud_screen.json": hud(pack, row, "archive")}))
    for index, folder in enumerate(("behavior_packs", "behavior_pack")):
        root = ROOT / folder / f"cpl_{folder}"
        dump(root / "manifest.json", manifest(
            30 + index * 2, f"Layout {folder}", {"type": "script", "language": "javascript", "entry": "scripts/main.js"},
            dependencies=[{"module_name": "@minecraft/server", "version": "2.12.0"}]))
        (root / "scripts").mkdir()
        (root / "scripts" / "main.js").write_text(
            'import { system, world } from "@minecraft/server";\n\n'
            f'system.runInterval(() => world.sendMessage("pack from {folder}"), 100);\n', encoding="utf8", newline="\n")


main()
