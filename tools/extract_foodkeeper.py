"""Write the FoodKeeper rows Half Onion uses to packages/data/sources.

Usage: python3 -I tools/extract_foodkeeper.py path/to/foodkeeper.json

The input is the FoodKeeper workbook converted to JSON (FMA-Data-v128.xlsx).
Only the Product rows named in packages/data/sources/foodkeeper-map.json are
kept, unchanged, so the committed extract stays small and checkable against
the original. Shelf lives are derived from it at build time
(packages/data/src/foodkeeper.ts).
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCES = ROOT / "packages" / "data" / "sources"


def rows(sheet):
    out = []
    for raw in sheet["data"]:
        row = {}
        for cell in raw:
            row.update(cell)
        out.append(row)
    return out


def main(path):
    book = json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
    sheets = {s["name"]: s for s in book["sheets"]}
    version_rows = rows(sheets["Version"])
    version = max(version_rows, key=lambda r: r.get("Data_Version_Number") or 0)
    products = {r["ID"]: r for r in rows(sheets["Product"])}
    mapping = json.loads((SOURCES / "foodkeeper-map.json").read_text(encoding="utf-8"))
    wanted = {e["product"] for e in mapping["foods"].values()}
    wanted.add(mapping["leftovers"]["product"])
    missing = sorted(i for i in wanted if i not in products)
    if missing:
        sys.exit(f"products not in the input: {missing}")
    extract = {
        "source": "USDA Food Safety and Inspection Service, FoodKeeper data",
        "file": book.get("fileName"),
        "dataVersion": version.get("Data_Version_Number"),
        "modified": version.get("Modified_Date"),
        "licence": "Work of the United States Government, not subject to copyright in the US (17 U.S.C. 105). See packages/data/sources/README.md.",
        "products": [products[i] for i in sorted(wanted)],
    }
    out = SOURCES / "foodkeeper-extract.json"
    out.write_text(json.dumps(extract, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {len(extract['products'])} products to {out.relative_to(ROOT)}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
