"""Aggregate Bedrock definitions in a ZIP containing packs. No extraction or script execution."""
import argparse
from collections import Counter
import hashlib
import io
import json
from pathlib import Path
import re
import zipfile


# Keep quoted strings intact, including escaped quotes and comment-like literals.
STRING = r'"(?:[^"\\]|\\.)*"'
COMMENTS = re.compile(STRING + r"|//[^\r\n]*|/\*[\s\S]*?\*/")
TRAILING = re.compile(STRING + r"|,(?=\s*[}\]])")


def parse_document(data):
    text = data.decode("utf-8-sig")
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        text = COMMENTS.sub(lambda m: " " if m[0].startswith("/") else m[0], text)
        return json.loads(TRAILING.sub(lambda m: "" if m[0] == "," else m[0], text))


def objects(value):
    if isinstance(value, dict):
        yield value
        for child in value.values():
            yield from objects(child)
    elif isinstance(value, list):
        for child in value:
            yield from objects(child)


def compare_bindings(folders, lists):
    """Compare literal binding_name values with trimmed, deduplicated raw lists."""
    inventories = [{line.strip() for line in path.read_text(encoding="utf-8-sig").splitlines()
                    if line.strip().startswith("#")} for path in lists]
    locations = {}
    files = 0
    for folder in folders:
        for path in folder.glob("*.json"):
            files += 1
            for obj in objects(parse_document(path.read_bytes())):
                name = obj.get("binding_name")
                if isinstance(name, str) and name.startswith("#"):
                    locations.setdefault(name, set()).add(path.name)
    union = set.union(*inventories)
    return dict(files=files, literal_names=len(locations), list_sizes=list(map(len, inventories)),
                shared_by_lists=len(set.intersection(*inventories)), found_in_lists=len(locations.keys() & union),
                missing={k: sorted(v) for k, v in locations.items() if k not in union})


def analyze(path):
    totals, metrics, failures = Counter(), Counter(), Counter()
    seen = set()
    with zipfile.ZipFile(path) as outer:
        for info in outer.infolist():
            if Path(info.filename).suffix.lower() not in (".mcaddon", ".mcpack", ".mcworld"):
                continue
            if info.file_size > 256 * 1024**2:
                failures["oversized_pack"] += 1
                continue
            buf = io.BytesIO(outer.read(info))
            if not zipfile.is_zipfile(buf):
                failures["non_zip"] += 1
                continue
            totals["archives"] += 1
            with zipfile.ZipFile(buf) as pack:
                for member in pack.infolist():
                    if not member.filename.lower().endswith(".json"):
                        continue
                    if member.file_size > 8 * 1024**2 or member.flag_bits & 1:
                        failures["large_or_encrypted"] += 1
                        continue
                    data = pack.read(member)
                    digest = hashlib.sha256(data).digest()
                    if digest in seen:
                        continue
                    seen.add(digest)
                    try:
                        doc = parse_document(data)
                    except (ValueError, RecursionError):
                        failures["unparsed"] += 1
                        continue
                    if not isinstance(doc, dict):
                        continue
                    for kind in ("entity", "client_entity", "item", "block", "attachable", "particle_effect"):
                        obj = doc.get("particle_effect" if kind == "particle_effect" else "minecraft:" + kind)
                        if not isinstance(obj, dict):
                            continue
                        totals[kind] += 1
                        desc = obj.get("description") or {}
                        components = obj.get("components") or {}
                        keys = {k.removeprefix("minecraft:") for k in components}
                        if kind == "entity":
                            props = desc.get("properties") or {}
                            sync = {k for k, v in props.items() if isinstance(v, dict) and v.get("client_sync") is True}
                            events = list(objects(obj.get("events")))
                            writes = {k for event in events if isinstance(event.get("set_property"), dict)
                                      for k in event["set_property"]}
                            for key, value in {"properties": props, "synced": sync, "event_write": writes,
                                               "writes_synced_key": sync & writes,
                                               "groups_and_events": obj.get("component_groups") and events}.items():
                                if value:
                                    metrics[kind + "/" + key] += 1
                        if kind in ("client_entity", "attachable"):
                            for key in ("animations", "scripts", "render_controllers", "particle_effects", "sound_effects"):
                                if desc.get(key):
                                    metrics[kind + "/" + key] += 1
                        if kind == "block" and obj.get("permutations"):
                            metrics["block/permutations"] += 1
                            overrides = {k for perm in obj["permutations"] if isinstance(perm, dict)
                                         for k in (perm.get("components") or {})}
                            for key in ("geometry", "material_instances", "collision_box", "selection_box"):
                                if "minecraft:" + key in overrides:
                                    metrics["permutations/" + key] += 1
                        for key in ("collision_box", "selection_box", "block_placer", "entity_placer", "icon",
                                    "particle_lifetime_expression", "particle_appearance_billboard",
                                    "emitter_rate_instant", "emitter_rate_steady", "emitter_local_space"):
                            if key in keys:
                                metrics[kind + "/" + key] += 1
    return dict(totals=totals, metrics=metrics, skipped=failures, unique_json=len(seen))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("archive", type=Path, nargs="?")
    mode.add_argument("--ui", type=Path, nargs="+", help="UI folders (direct JSON children only)")
    parser.add_argument("--lists", type=Path, nargs="+", help="Raw binding lists for --ui")
    args = parser.parse_args()
    if bool(args.ui) != bool(args.lists):
        parser.error("--ui and --lists must be supplied together")
    if args.ui and not all(folder.is_dir() for folder in args.ui):
        parser.error("every --ui path must be a directory")
    result = compare_bindings(args.ui, args.lists) if args.ui else analyze(args.archive)
    print(json.dumps(result, sort_keys=True, indent=2))
