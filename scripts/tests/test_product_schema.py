"""Schema tests for products/product.schema.json.   Run:  python3 -m unittest discover -s scripts/tests"""
import copy
import json
import os
import sys
import unittest

sys.dont_write_bytecode = True
import jsonschema  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SCHEMA = json.load(open(os.path.join(ROOT, "products", "product.schema.json")))
V = jsonschema.Draft7Validator(SCHEMA)
BASE = json.load(open(os.path.join(ROOT, "products", "ulanzi-bc08", "product.json")))


def errors_with(graphic):
    cfg = copy.deepcopy(BASE)
    cfg["graphics"].append(graphic)
    return list(V.iter_errors(cfg))


class Schema(unittest.TestCase):
    def test_schema_is_valid_draft7(self):
        jsonschema.Draft7Validator.check_schema(SCHEMA)

    def test_existing_products_validate(self):
        for d in sorted(os.listdir(os.path.join(ROOT, "products"))):
            p = os.path.join(ROOT, "products", d, "product.json")
            if os.path.exists(p):
                self.assertEqual(list(V.iter_errors(json.load(open(p)))), [], d)

    # ---- badge ----
    def test_badge_text_with_icon(self):
        self.assertEqual(errors_with({"kind": "badge", "from": "start:open", "to": "end:open", "text": "COMPACT",
                                      "icon": {"name": "check"}, "rot": -3, "size": 46}), [])

    def test_badge_coloured_parts(self):
        self.assertEqual(errors_with({"kind": "badge", "from": "start:open", "to": "end:open",
                                      "parts": [{"text": "2×", "color": "$accent"}, " TYPE-C"]}), [])

    def test_badge_needs_text_or_parts(self):
        self.assertTrue(errors_with({"kind": "badge", "from": "start:open", "to": "end:open"}))

    def test_badge_rejects_text_and_parts_together(self):
        self.assertTrue(errors_with({"kind": "badge", "from": "start:open", "to": "end:open", "text": "A", "parts": ["B"]}))

    def test_badge_rejects_unknown_icon_and_props(self):
        self.assertTrue(errors_with({"kind": "badge", "from": "start:open", "to": "end:open", "text": "A", "icon": {"name": "star"}}))
        self.assertTrue(errors_with({"kind": "badge", "from": "start:open", "to": "end:open", "text": "A", "colour": "#FFFFFF"}))

    def test_all_named_icons_accepted(self):
        for name in ["check", "warn", "minus", "mic", "headphones", "plug"]:
            self.assertEqual(errors_with({"kind": "badge", "from": "start:open", "to": "end:open", "text": "A",
                                          "icon": {"name": name, "size": 40, "color": "$accent"}}), [], name)

    # ---- checklist header icon ----
    def test_checklist_header_icon_optional(self):
        row = [{"at": "start:open", "text": "x"}]
        self.assertEqual(errors_with({"kind": "checklist", "from": "start:open", "to": "end:open", "title": "T", "rows": row}), [])
        self.assertEqual(errors_with({"kind": "checklist", "from": "start:open", "to": "end:open", "title": "T", "rows": row,
                                      "icon": {"name": "headphones", "size": 34, "color": "$accent"}}), [])
        self.assertTrue(errors_with({"kind": "checklist", "from": "start:open", "to": "end:open", "title": "T", "rows": row,
                                     "icon": "headphones"}))


if __name__ == "__main__":
    unittest.main()
