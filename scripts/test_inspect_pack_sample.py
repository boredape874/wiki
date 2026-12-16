"""Run with python scripts/test_inspect_pack_sample.py."""
import io
import json
from pathlib import Path
import runpy
import tempfile
import unittest
import zipfile


survey = runpy.run_path(str(Path(__file__).with_name("inspect-pack-sample.py")))


def archive(files):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for filename, data in files.items():
            z.writestr(filename, data)
    return buf.getvalue()


class SampleTests(unittest.TestCase):
    def test_comments_and_punctuation_inside_strings(self):
        data = b'\xef\xbb\xbf{/* test */"x":"https://a/,}/*b*/",// comment\n"y":[1,],}'
        self.assertEqual(survey["parse_document"](data), {"x": "https://a/,}/*b*/", "y": [1]})

    def test_distinct_keys_and_cross_archive_duplicates(self):
        def entity(key):
            return json.dumps({"minecraft:entity": {
                "description": {"properties": {"a": {"client_sync": True}, "b": {"client_sync": False}}},
                "events": {"trigger": {"sequence": [{"set_property": {key: 1}}]}},
            }})

        block = json.dumps({"minecraft:block": {"permutations": [
            {"components": {"minecraft:geometry": "g"}} for _ in range(2)
        ]}})
        sample = archive({
            "a.mcaddon": archive({"a.json": entity("a"), "b.json": entity("b")}),
            "b.mcpack": archive({"copy.json": entity("a"), "block.json": block, "bad.json": "{"}),
            "skip.txt": "ignored",
        })
        result = survey["analyze"](io.BytesIO(sample))
        self.assertEqual(result["totals"]["entity"], 2)
        self.assertEqual(result["metrics"]["entity/writes_synced_key"], 1)
        self.assertEqual(result["metrics"]["permutations/geometry"], 1)
        self.assertEqual(result["skipped"], {"unparsed": 1})

    def test_literal_names_only(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "ui.json").write_text(json.dumps([
                {"binding_name": "#known", "binding_name_override": "#alias"},
                {"binding_name": "(#formula + 1)"}, {"binding_name": "#missing"},
            ]), encoding="utf-8")
            names = root / "names.txt"
            names.write_text(" #known\n#known\n", encoding="utf-8")
            result = survey["compare_bindings"]([root], [names])
            self.assertEqual(result["missing"], {"#missing": ["ui.json"]})
            self.assertEqual(result["found_in_lists"], 1)


if __name__ == "__main__":
    unittest.main()
